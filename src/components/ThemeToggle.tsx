"use client";

import React, { useEffect, useRef } from "react";

const DURATION = 400;

function getCircleClipPath(
  cx: number,
  cy: number,
  maxRadius: number,
  vw: number,
  vh: number
): [string, string] {
  const toX = (x: number) => `${(x / vw) * 100}%`;
  const toY = (y: number) => `${(y / vh) * 100}%`;
  const point = (x: number, y: number) => `${toX(x)} ${toY(y)}`;
  const toRadius = (r: number) =>
    `${(r / (Math.hypot(vw, vh) / Math.SQRT2)) * 100}%`;
  return [
    `circle(0% at ${point(cx, cy)})`,
    `circle(${toRadius(maxRadius)} at ${point(cx, cy)})`,
  ];
}

const ThemeToggle = ({ className = "" }: any) => {
  const btnRef = useRef<HTMLButtonElement>(null);
  const isTransitioning = useRef(false);
  const activeAnim = useRef<Animation | null>(null);

  useEffect(() => {
    const html = document.documentElement;
    btnRef.current?.setAttribute(
      "aria-pressed",
      String(html.classList.contains("dark"))
    );
    return () => {
      delete html.dataset.magicuiThemeVt;
      html.style.removeProperty("--magicui-theme-toggle-vt-duration");
      html.style.removeProperty("--magicui-theme-vt-clip-from");
      activeAnim.current?.cancel();
    };
  }, []);

  const handleToggle = () => {
    const html = document.documentElement;
    const btn = btnRef.current;
    if (!btn || isTransitioning.current) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = btn.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = Math.hypot(
      Math.max(cx, vw - cx),
      Math.max(cy, vh - cy)
    );

    const applyTheme = () => {
      const isDark = html.classList.toggle("dark");
      try {
        localStorage.setItem("theme", isDark ? "dark" : "light");
      } catch {
        /* storage unavailable (private mode) — keep session theme only */
      }
      btn.setAttribute("aria-pressed", String(isDark));
      html.classList.add("logo-shift");
      window.setTimeout(() => html.classList.remove("logo-shift"), 500);
    };

    const startViewTransition = (document as any).startViewTransition;
    if (typeof startViewTransition !== "function") {
      applyTheme();
      return;
    }

    const clipPath = getCircleClipPath(cx, cy, maxRadius, vw, vh);

    html.dataset.magicuiThemeVt = "active";
    html.style.setProperty(
      "--magicui-theme-toggle-vt-duration",
      `${DURATION}ms`
    );
    html.style.setProperty("--magicui-theme-vt-clip-from", clipPath[0]);

    const cleanup = () => {
      isTransitioning.current = false;
      delete html.dataset.magicuiThemeVt;
      html.style.removeProperty("--magicui-theme-toggle-vt-duration");
      html.style.removeProperty("--magicui-theme-vt-clip-from");
      activeAnim.current?.cancel();
      activeAnim.current = null;
    };

    isTransitioning.current = true;
    const transition = startViewTransition.call(document, () => {
      applyTheme();
    });

    if (typeof transition?.finished?.finally === "function") {
      transition.finished.finally(cleanup).catch(() => {});
    } else {
      cleanup();
    }

    const ready = transition?.ready;
    if (ready && typeof ready.then === "function") {
      ready
        .then(() => {
          activeAnim.current = document.documentElement.animate(
            { clipPath },
            {
              duration: DURATION,
              easing: "ease-in-out",
              fill: "forwards",
              pseudoElement: "::view-transition-new(root)",
            } as any
          );
        })
        .catch(() => {});
    }
  };

  return (
    <button
      ref={btnRef}
      type="button"
      className={`dark-toggle animated-theme-toggle ${className}`}
      aria-label="Toggle dark mode"
      aria-pressed="false"
      title="Toggle light / dark theme"
      onClick={handleToggle}
    >
      <svg
        className="icon-moon"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      </svg>
      <svg
        className="icon-sun"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="5" />
        <line x1="12" y1="1" x2="12" y2="3" />
        <line x1="12" y1="21" x2="12" y2="23" />
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
        <line x1="1" y1="12" x2="3" y2="12" />
        <line x1="21" y1="12" x2="23" y2="12" />
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
      </svg>
    </button>
  );
};

export default ThemeToggle;
