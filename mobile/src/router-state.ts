// Tiny client-side router used by the offline app. It keeps the same paths as
// the web app, so the existing pages and links work without changes.
export type Snapshot = { pathname: string; search: string };

let snapshot: Snapshot = {
  pathname: window.location.pathname,
  search: window.location.search,
};

const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSnapshot() {
  return snapshot;
}

export function navigate(to: string, replace = false) {
  const url = new URL(to, window.location.href);
  if (url.origin !== window.location.origin) {
    window.location.href = url.href;
    return;
  }
  const target = url.pathname + url.search + url.hash;
  if (replace) window.history.replaceState(null, "", target);
  else window.history.pushState(null, "", target);
  snapshot = { pathname: url.pathname, search: url.search };
  emit();
  window.scrollTo(0, 0);
}

window.addEventListener("popstate", () => {
  snapshot = { pathname: window.location.pathname, search: window.location.search };
  emit();
});

// Route patterns, shared by the router and useParams().
export const ROUTES: { pattern: string; segments: string[] }[] = [];

export function registerRoutes(patterns: string[]) {
  ROUTES.length = 0;
  for (const pattern of patterns) {
    ROUTES.push({ pattern, segments: pattern.split("/").filter(Boolean) });
  }
}

export function matchPattern(pathname: string, pattern: string): Record<string, string> | null {
  const want = pattern.split("/").filter(Boolean);
  const have = pathname.split("/").filter(Boolean);
  if (want.length !== have.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < want.length; i++) {
    if (want[i].startsWith(":")) params[want[i].slice(1)] = decodeURIComponent(have[i]);
    else if (want[i] !== have[i]) return null;
  }
  return params;
}

export function matchRoute(pathname: string) {
  // Most specific pattern first, so "/learn/salah/:key/lesson" wins.
  const ordered = [...ROUTES].sort((a, b) => b.segments.length - a.segments.length);
  for (const route of ordered) {
    const params = matchPattern(pathname, route.pattern);
    if (params) return { pattern: route.pattern, params };
  }
  return null;
}
