"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { MoreHorizontal } from "lucide-react";
import { blockUserAction, reportPrivateThreadAction } from "@/app/actions/social";
import { Bi } from "@/components/Bi";
import styles from "@/app/(app)/people/[id]/profile.module.css";

type View = "closed" | "menu" | "report" | "report-sent" | "block-confirm" | "blocked";

export function ProfileDotsMenu({
  userId,
  userName,
}: {
  userId: string;
  userName: string;
}) {
  const [view, setView] = useState<View>("closed");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Close on outside click
  useEffect(() => {
    if (view === "closed") return;
    function handleClick(e: MouseEvent) {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target as Node) &&
        !triggerRef.current?.contains(e.target as Node)
      ) {
        setView("closed");
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [view]);

  // Close on Escape
  useEffect(() => {
    if (view === "closed") return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setView("closed");
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [view]);

  function open() {
    setView((v) => (v === "closed" ? "menu" : "closed"));
    setError("");
  }

  function submitReport(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    start(async () => {
      const result = await reportPrivateThreadAction({
        targetUserId: userId,
        note: note.trim() || "Reported from profile page.",
      });
      if (result.ok) {
        setView("report-sent");
      } else {
        setError(result.error);
      }
    });
  }

  function confirmBlock() {
    setError("");
    start(async () => {
      const result = await blockUserAction(userId);
      if (result.ok) {
        setView("blocked");
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <div className={styles.dotsMenu}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.dotsTrigger}
        aria-label="Profile menu"
        aria-expanded={view !== "closed"}
        onClick={open}
      >
        <MoreHorizontal size={20} aria-hidden="true" />
      </button>

      {view !== "closed" && (
        <div ref={panelRef} className={styles.dotsPanel} role="dialog" aria-label="Profile options">

          {/* Main menu */}
          {view === "menu" && (
            <div className={styles.dotsOptions}>
              <button
                type="button"
                className={styles.dotsAction}
                onClick={() => { setNote(""); setError(""); setView("report"); }}
              >
                <Bi label={{ py: "Bàogào yònghu", en: `Report ${userName}` }} align="start" reportable={false} />
              </button>
              <button
                type="button"
                className={styles.dotsAction}
                onClick={() => { setError(""); setView("block-confirm"); }}
              >
                <Bi label={{ py: "Lāhēi yònghu", en: `Block ${userName}` }} align="start" reportable={false} />
              </button>
              <button
                type="button"
                className={styles.dotsAction}
                onClick={() => setView("closed")}
              >
                <Bi label={{ py: "Qǔxiāo", en: "Cancel" }} align="start" reportable={false} />
              </button>
            </div>
          )}

          {/* Report form */}
          {view === "report" && (
            <form onSubmit={submitReport} className={styles.dotsStack}>
              <label htmlFor="profile-report-note">
                <Bi label={{ py: "Shuōmíng wèntí (kě xuǎn)", en: "Describe the problem (optional)" }} align="start" reportable={false} />
              </label>
              <textarea
                id="profile-report-note"
                className={styles.dotsField}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={500}
                rows={3}
              />
              {error && <p role="alert" className={styles.dotsError}>{error}</p>}
              <div className={styles.dotsRow}>
                <button
                  type="button"
                  className={styles.dotsAction}
                  onClick={() => setView("menu")}
                >
                  <Bi label={{ py: "Qǔxiāo", en: "Cancel" }} align="start" reportable={false} />
                </button>
                <button
                  type="submit"
                  className={styles.dotsAction}
                  disabled={pending}
                >
                  <Bi label={pending ? { py: "Zhèngzài fāsòng", en: "Sending…" } : { py: "Fāsòng bàogào", en: "Send report" }} align="start" reportable={false} />
                </button>
              </div>
            </form>
          )}

          {/* Report sent */}
          {view === "report-sent" && (
            <div className={styles.dotsStack} role="status">
              <Bi label={{ py: "Bàogào yǐ fāsòng", en: "Report sent. Thank you." }} align="start" reportable={false} />
              <button
                type="button"
                className={styles.dotsAction}
                onClick={() => setView("closed")}
              >
                <Bi label={{ py: "Wánchéng", en: "Done" }} align="start" reportable={false} />
              </button>
            </div>
          )}

          {/* Block confirm */}
          {view === "block-confirm" && (
            <div className={styles.dotsStack}>
              <Bi
                label={{ py: `Lāhēi ${userName}?`, en: `Block ${userName}? They will not be able to contact you.` }}
                align="start"
                reportable={false}
              />
              {error && <p role="alert" className={styles.dotsError}>{error}</p>}
              <div className={styles.dotsRow}>
                <button
                  type="button"
                  className={styles.dotsAction}
                  onClick={() => setView("menu")}
                  disabled={pending}
                >
                  <Bi label={{ py: "Qǔxiāo", en: "Cancel" }} align="start" reportable={false} />
                </button>
                <button
                  type="button"
                  className={styles.dotsAction}
                  disabled={pending}
                  onClick={confirmBlock}
                >
                  <Bi label={pending ? { py: "Zhèngzài lāhēi", en: "Blocking…" } : { py: "Lāhēi", en: "Block" }} align="start" reportable={false} />
                </button>
              </div>
            </div>
          )}

          {/* Blocked confirmation */}
          {view === "blocked" && (
            <div className={styles.dotsStack} role="status">
              <Bi label={{ py: `${userName} yǐ lāhēi`, en: `${userName} is blocked.` }} align="start" reportable={false} />
              <button
                type="button"
                className={styles.dotsAction}
                onClick={() => setView("closed")}
              >
                <Bi label={{ py: "Wánchéng", en: "Done" }} align="start" reportable={false} />
              </button>
            </div>
          )}

        </div>
      )}
    </div>
  );
}
