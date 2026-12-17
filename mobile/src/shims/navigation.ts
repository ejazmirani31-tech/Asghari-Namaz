import { useSyncExternalStore } from "react";
import { getSnapshot, matchRoute, navigate, subscribe } from "../router-state";

// Offline replacements for the Next.js navigation hooks. They follow the
// Android back button because they read the browser history.
export function usePathname(): string {
  return useSyncExternalStore(subscribe, getSnapshot).pathname;
}

export function useSearchParams(): URLSearchParams {
  const search = useSyncExternalStore(subscribe, getSnapshot).search;
  return new URLSearchParams(search);
}

export function useParams<T extends Record<string, string> = Record<string, string>>(): T {
  const pathname = useSyncExternalStore(subscribe, getSnapshot).pathname;
  return (matchRoute(pathname)?.params ?? {}) as T;
}

export function useRouter() {
  return {
    push: (to: string) => navigate(to),
    replace: (to: string) => navigate(to, true),
    back: () => window.history.back(),
    forward: () => window.history.forward(),
    refresh: () => window.location.reload(),
    prefetch: () => {},
  };
}

export function redirect(to: string): never {
  navigate(to, true);
  throw new Error("redirect");
}

export function notFound(): never {
  navigate("/", true);
  throw new Error("not found");
}
