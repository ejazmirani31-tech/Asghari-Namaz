// Uploaded files live in IndexedDB and the API returns /api/files/<id> URLs.
// fetch() calls reach the offline API through the fetch shim, but <img> and
// <audio> load their URL directly, so in the Android WebView that request hits
// the bundled asset server and fails. This module resolves those URLs to local
// blob URLs for image and media elements.
import { idbGet } from "./idb";

const FILE_PREFIX = "/api/files/";
const blobById = new Map<string, string>();
const pending = new Map<string, Promise<string | null>>();
const removed = new Set<string>();

async function blobUrlFor(id: string): Promise<string | null> {
  const cached = blobById.get(id);
  if (cached) return cached;
  if (removed.has(id)) return null;
  const busy = pending.get(id);
  if (busy) return busy;
  const task = (async () => {
    try {
      const stored = await idbGet<{ name?: string; mime?: string; data?: ArrayBuffer }>("files", id);
      if (!stored || !stored.data) return null;
      const url = URL.createObjectURL(
        new Blob([stored.data], { type: stored.mime || "application/octet-stream" }),
      );
      // The file can be removed while it is loading.
      if (removed.has(id)) {
        URL.revokeObjectURL(url);
        return null;
      }
      blobById.set(id, url);
      return url;
    } catch {
      return null;
    } finally {
      pending.delete(id);
    }
  })();
  pending.set(id, task);
  return task;
}

function fileIdFrom(value: string): string | null {
  if (!value.startsWith(FILE_PREFIX)) return null;
  const id = value.slice(FILE_PREFIX.length).split(/[?#]/)[0];
  return /^[a-zA-Z0-9_-]+$/.test(id) ? id : null;
}

function patchSrcProperty(proto: object) {
  const desc = Object.getOwnPropertyDescriptor(proto, "src");
  if (!desc?.get || !desc.set) return;
  const originalSet = desc.set;
  Object.defineProperty(proto, "src", {
    configurable: true,
    enumerable: desc.enumerable,
    get: desc.get,
    set(this: HTMLElement, value: string) {
      const text = String(value ?? "");
      const id = fileIdFrom(text);
      if (!id) {
        originalSet.call(this, value);
        return;
      }
      const cached = blobById.get(id);
      if (cached) {
        originalSet.call(this, cached);
        return;
      }
      // Clear the old URL while the local file loads, so the WebView does not
      // send a request for /api/files/<id>.
      this.removeAttribute("src");
      void blobUrlFor(id).then((resolved) => {
        if (resolved) originalSet.call(this, resolved);
      });
    },
  });
}

function isMediaElement(el: Element): boolean {
  return (
    el instanceof HTMLImageElement ||
    el instanceof HTMLMediaElement ||
    el instanceof HTMLSourceElement
  );
}

// Drops the cached blob URL after the file is removed from local storage, so
// the app does not keep the removed picture in memory.
export function forgetOfflineFile(id: string) {
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) return;
  removed.add(id);
  const url = blobById.get(id);
  if (url) {
    URL.revokeObjectURL(url);
    blobById.delete(id);
  }
  pending.delete(id);
}

export function installOfflineFiles() {
  patchSrcProperty(HTMLImageElement.prototype);
  patchSrcProperty(HTMLMediaElement.prototype);

  const originalSetAttribute = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name: string, value: string) {
    if (name.toLowerCase() !== "src" || !isMediaElement(this)) {
      return originalSetAttribute.call(this, name, value);
    }
    const id = fileIdFrom(String(value ?? ""));
    if (!id) return originalSetAttribute.call(this, name, value);
    const cached = blobById.get(id);
    if (cached) return originalSetAttribute.call(this, name, cached);
    this.removeAttribute(name);
    void blobUrlFor(id).then((resolved) => {
      if (resolved) originalSetAttribute.call(this, name, resolved);
    });
  };
}
