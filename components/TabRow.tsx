"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Bi } from "@/components/Bi";
import type { Label } from "@/lib/ui-text";

export type Tab = {
  key: string;
  label: Label;
  /** A tab that opens another page or address. Without it the tab is a button, and onChoose is called. */
  href?: string;
  /** A red number, for example new invitations. */
  count?: number;
};

// The one row of tabs of the app: plain words with a thin line under the open one. No boxes.
// The row never wraps. When there are more tabs than fit, it moves sideways: with a finger, the mouse wheel, or by pulling
// it with the mouse. A soft fade at the edge shows that there is more. The styles are under "Tabs" in app/globals.css.
export function TabRow({ label, tabs, active, onChoose, panelId, children }: {
  /** What this row is, for a screen reader. */
  label: string;
  tabs: Tab[];
  active: string;
  onChoose?: (key: string) => void;
  /** The part of the page the buttons change. */
  panelId?: string;
  children?: ReactNode;
}) {
  const row = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);

  // Fades the edge where more tabs are hidden.
  const markEdges = useCallback(() => {
    const box = row.current;
    if (!box) return;
    box.toggleAttribute("data-more-left", box.scrollLeft > 4);
    box.toggleAttribute("data-more-right", box.scrollLeft + box.clientWidth < box.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const box = row.current;
    if (!box) return;
    // An up and down wheel moves the row sideways, but only while there is still something to show on that side.
    const wheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY) || box.scrollWidth <= box.clientWidth) return;
      const before = box.scrollLeft;
      box.scrollLeft += event.deltaY;
      if (box.scrollLeft !== before) event.preventDefault();
    };
    box.addEventListener("wheel", wheel, { passive: false });
    const size = new ResizeObserver(markEdges);
    size.observe(box);
    return () => { box.removeEventListener("wheel", wheel); size.disconnect(); };
  }, [markEdges]);

  // The open tab is always in view. Only the row moves, never the page.
  useEffect(() => {
    const box = row.current;
    const open = box?.querySelector<HTMLElement>("[data-open]");
    if (box && open) box.scrollLeft = open.offsetLeft - (box.clientWidth - open.offsetWidth) / 2;
    markEdges();
  }, [active, markEdges]);

  function pull(event: PointerEvent) {
    const box = row.current;
    if (!box || !drag.current) return;
    const way = event.clientX - drag.current.x;
    if (Math.abs(way) > 5) drag.current.moved = true;
    if (drag.current.moved) box.scrollLeft = drag.current.left - way;
  }

  function keys(event: KeyboardEvent, index: number) {
    const to = event.key === "ArrowRight" ? index + 1 : event.key === "ArrowLeft" ? index - 1 : event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : null;
    if (to === null || !onChoose) return;
    event.preventDefault();
    const next = tabs[(to + tabs.length) % tabs.length];
    onChoose(next.key);
    row.current?.querySelector<HTMLElement>(`[data-tab="${next.key}"]`)?.focus();
  }

  const links = tabs.every((tab) => tab.href);
  const inside = (tab: Tab) => (
    <>
      <Bi label={tab.label} reportable={false} />
      {tab.count ? <span className="tab-count">{tab.count}</span> : null}
    </>
  );

  const content = (
    <div
      ref={row}
      className="tabs"
      role={links ? undefined : "tablist"}
      aria-label={links ? undefined : label}
      onScroll={markEdges}
      onPointerDown={(event) => { if (event.pointerType === "mouse" && event.button === 0) drag.current = { x: event.clientX, left: event.currentTarget.scrollLeft, moved: false }; }}
      onPointerMove={pull}
      onPointerLeave={() => { drag.current = null; }}
      onDragStart={(event) => event.preventDefault()}
      // Pulling the row with the mouse must not open the tab under it.
      onClickCapture={(event) => { if (drag.current?.moved) { event.preventDefault(); event.stopPropagation(); } drag.current = null; }}
    >
      {tabs.map((tab, index) => {
        const open = tab.key === active;
        return tab.href ? (
          <Link key={tab.key} href={tab.href} className="tab" data-open={open ? "" : undefined} aria-current={open ? "page" : undefined}>{inside(tab)}</Link>
        ) : (
          <button key={tab.key} type="button" role="tab" id={panelId && `${panelId}-${tab.key}`} data-tab={tab.key} className="tab" data-open={open ? "" : undefined}
            aria-selected={open} aria-controls={panelId} tabIndex={open ? 0 : -1} onClick={() => onChoose?.(tab.key)} onKeyDown={(event) => keys(event, index)}>
            {inside(tab)}
          </button>
        );
      })}
      {children}
    </div>
  );
  return links ? <nav className="tabs-box" aria-label={label}>{content}</nav> : <div className="tabs-box">{content}</div>;
}
