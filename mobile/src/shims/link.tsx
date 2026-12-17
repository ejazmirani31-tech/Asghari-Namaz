import React from "react";
import { navigate } from "../router-state";

// Offline replacement for next/link. It renders a normal link and lets the
// in-app router change the page without a full reload.
export default function Link({
  href,
  children,
  onClick,
  replace,
  prefetch: _prefetch,
  scroll: _scroll,
  ...rest
}: any) {
  const target = typeof href === "string" ? href : href?.pathname ? String(href.pathname) : "/";
  return (
    <a
      href={target}
      {...rest}
      onClick={(event: React.MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (event.button !== 0) return;
        if (rest.target === "_blank" || rest.download) return;
        if (/^(https?:|mailto:|tel:)/.test(target)) return;
        event.preventDefault();
        navigate(target, Boolean(replace));
      }}
    >
      {children}
    </a>
  );
}
