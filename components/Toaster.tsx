"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Pair } from "@/components/pair";
import { TOAST_EVENT, type ToastMessage } from "@/lib/toast";

// Shows one short message at the top of the screen for five seconds. Used once, in app/layout.tsx.
export function Toaster() {
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    let timer = 0;
    function onToast(event: Event) {
      setToast((event as CustomEvent<ToastMessage>).detail);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setToast(null), 5000);
    }
    window.addEventListener(TOAST_EVENT, onToast);
    return () => {
      window.removeEventListener(TOAST_EVENT, onToast);
      window.clearTimeout(timer);
    };
  }, []);

  if (!toast) return null;
  return (
    <div role={toast.type === "error" ? "alert" : "status"} className={`app-toast app-toast--${toast.type}`}>
      {toast.type === "success" && <Check size={18} aria-hidden="true" />}
      <Pair py={toast.py} en={toast.en} reportable={false} />
    </div>
  );
}
