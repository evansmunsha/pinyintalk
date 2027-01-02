"use client";

import { useEffect, useId, useRef, type CSSProperties, type ReactNode, type SyntheticEvent } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Pair } from "@/components/pair";
import { useEscapeLayer } from "@/lib/useEscapeLayer";

// The one shared popup of the app. It is centred on a computer and rises from the bottom on a phone.
// Reports, confirms, replies, invitations and post menus all use it.
export function Dialog({
  title,
  onClose,
  children,
  busy = false,
  under,
  centered = false,
  mustAnswer = false,
  reportable = true,
}: {
  title: { py: string; en: string };
  onClose: () => void;
  children: ReactNode;
  /** While something is being sent, the popup cannot be closed by accident. */
  busy?: boolean;
  /** On a computer the popup hangs under this place, like a menu. On a phone it still rises from the bottom. */
  under?: { top: number; right: number };
  /** In the middle of the screen, also on a phone. The part with the class "thin-scroll" scrolls, and the rest stays. */
  centered?: boolean;
  /** No X, and a tap beside the popup does nothing: only the button inside goes on. Escape does the same as that button (onClose). */
  mustAnswer?: boolean;
  /** The small flag beside the title. False when the title is a name, and in the popup of the flag itself. */
  reportable?: boolean;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLElement>(null);
  const close = () => {
    if (!busy) onClose();
  };
  useEscapeLayer(true, close);

  // Move focus into the popup, stop the page behind from scrolling, and give focus back at the end.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // A button with "data-focus" gets the focus, so the Enter key works at once.
    (panelRef.current?.querySelector<HTMLElement>("[data-focus]") ?? panelRef.current)?.focus();
    return () => {
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
  }, []);

  // Keep the Tab key inside the popup.
  function keepFocusInside(event: React.KeyboardEvent) {
    event.stopPropagation();
    if (event.key !== "Tab" || !panelRef.current) return;
    const items = [...panelRef.current.querySelectorAll<HTMLElement>("a[href],button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),[tabindex='0']")];
    const first = items[0];
    const last = items.at(-1);
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  // React passes events from a popup to the button or form it was opened from.
  // Stopping them here means a tap in the popup never presses what is behind it.
  const stop = (event: SyntheticEvent) => event.stopPropagation();

  return createPortal(
    <div
      className={`app-dialog-overlay${under ? " app-dialog-overlay--under" : ""}${centered ? " app-dialog-overlay--centered" : ""}`}
      style={under ? ({ "--under-top": `${under.top}px`, "--under-right": `${under.right}px` } as CSSProperties) : undefined}
      role="presentation"
      onClick={(event) => {
        event.stopPropagation();
        if (event.target === event.currentTarget && !mustAnswer) close();
      }}
      onSubmit={stop}
      onChange={stop}
      onInvalid={stop}
      onKeyDown={keepFocusInside}
    >
      <section ref={panelRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="app-dialog">
        <div className="app-dialog-head">
          <h2 id={titleId}><Pair py={title.py} en={title.en} reportable={reportable} /></h2>
          {!mustAnswer && (
            <button type="button" className="app-icon-button" aria-label="Close" onClick={close}>
              <X size={20} aria-hidden="true" />
            </button>
          )}
        </div>
        {children}
      </section>
    </div>,
    document.body,
  );
}
