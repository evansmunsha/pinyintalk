"use client";

import Link from "next/link";
import Image from "next/image";
import { useLayoutEffect, useRef, useState, useTransition } from "react";
import { FileWarning, GraduationCap, ShieldAlert, UserRoundX } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { updateCommunityProfileAction } from "@/app/actions/community-roles";
import { setEnglishAfterAction } from "@/app/actions/settings";
import { togglePrivateChatSettingsAction } from "@/app/actions/social";
import { Bi } from "@/components/Bi";
import { PROFILE, T } from "@/lib/ui-text";

/* ── Types ──────────────────────────────────────────────────────── */

type Props = {
  userId: string;
  name: string;
  email: string;
  imageUrl: string | null;
  englishAfter: boolean;
  chatInvites: boolean;
  role: string;
  nativeSpeaker: boolean;
  isAdmin: boolean;
};

/* ── Theme helpers (same logic as ThemeToggle) ───────────────────── */

const STORAGE_KEY = "pinyin-talk-theme";

function systemTheme(): "light" | "dark" {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function applyTheme(t: "light" | "dark") {
  document.documentElement.dataset.theme = t;
}

/* ── Reusable me-switch button ───────────────────────────────────── */

function MeSwitch({
  label,
  checked,
  onChange,
  pending,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
  pending?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      className="me-switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      disabled={pending}
    >
      <span />
    </button>
  );
}

/* ── Main shell ──────────────────────────────────────────────────── */

export function MeShell({
  userId,
  name,
  email,
  imageUrl,
  englishAfter,
  chatInvites,
  role,
  nativeSpeaker,
  isAdmin,
}: Props) {
  /* Theme */
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useLayoutEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch { /* ignore */ }
    const next =
      saved === "light" || saved === "dark" ? saved : systemTheme();
    applyTheme(next);
    setTheme(next);
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    setTheme(next);
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* ignore */ }
  }

  /* English-after toggle */
  const [engAfter, setEngAfter] = useState(englishAfter);
  const [engPending, startEng] = useTransition();
  function toggleEngAfter() {
    const next = !engAfter;
    setEngAfter(next);
    startEng(async () => {
      const res = await setEnglishAfterAction(next);
      if (!res.ok) setEngAfter(!next);
    });
  }

  /* Private-chat invitations toggle */
  const [chatOn, setChatOn] = useState(chatInvites);
  const [chatPending, startChat] = useTransition();
  function toggleChat() {
    const next = !chatOn;
    setChatOn(next);
    startChat(async () => {
      const res = await togglePrivateChatSettingsAction(next);
      if (!res.ok) setChatOn(!next);
    });
  }

  /* Community profile form */
  const [selectedRole, setSelectedRole] = useState(
    role === "teacher" ? "advanced" : role
  );
  const [isNative, setIsNative] = useState(nativeSpeaker);
  const [profileMsg, setProfileMsg] = useState("");
  const [profilePending, startProfile] = useTransition();

  function saveProfile() {
    setProfileMsg("");
    startProfile(async () => {
      const res = await updateCommunityProfileAction({
        role: selectedRole,
        nativeSpeaker: isNative,
      });
      setProfileMsg(
        res.ok ? "Bǎocún le · Saved." : (res as { ok: false; error: string }).error
      );
    });
  }

  /* Profile image */
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploadMsg, setUploadMsg] = useState("");

  function chooseImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 2 * 1024 * 1024
    ) {
      setUploadMsg("Choose a JPG, PNG, or WebP image up to 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () =>
      setPreview(typeof reader.result === "string" ? reader.result : null);
    reader.readAsDataURL(file);
    uploadToServer(file);
  }

  async function uploadToServer(file: File) {
    setUploadMsg("Shàngchuán zhōng… · Uploading…");
    const form = new FormData();
    form.set("file", file);
    try {
      const res = await fetch("/api/profile/image", {
        method: "POST",
        body: form,
      });
      const data = (await res.json()) as { profileImageUrl?: string; error?: string };
      if (!res.ok || !data.profileImageUrl) {
        setUploadMsg(data.error ?? "Upload failed. Please try again.");
      } else {
        setUploadMsg("Shàngchuán chénggōng · Upload successful.");
      }
    } catch {
      setUploadMsg("Network error. Please try again.");
    }
  }

  /* ── Render ─────────────────────────────────────────────────────── */

  return (
    <section className="pt-me" aria-labelledby="me-title">
      {/* Page title */}
      <div className="me-title">
        <h1 id="me-title">
          <Bi label={T.me} align="start" />
        </h1>
      </div>

      <div className="me-cards">
        {/* ── Account card ─────────────────────────────────────── */}
        <section className="card" aria-label="Account">
          <span className="me-label">
            <Bi label={T.account} />
          </span>
          <div className="me-divider" />

          {/* View my profile */}
          <div className="me-action">
            <Link href={`/people/${encodeURIComponent(userId)}`} className="button primary" style={{ width: "100%" }}>
              <Bi label={{ py: "Kàn wǒ de zīliào", en: "View my profile" }} />
            </Link>
          </div>
          <div className="me-divider" />

          {/* Avatar + picture upload */}
          <div className="me-picture-row">
            <div className="me-avatar" aria-hidden="true">
              {preview || imageUrl ? (
                <Image
                  src={preview ?? imageUrl!}
                  alt=""
                  width={38}
                  height={38}
                  unoptimized
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                name.trim().charAt(0).toUpperCase() || "?"
              )}
            </div>
            <div className="me-picture-copy">
              <span className="me-label">
                <Bi label={{ py: "Zhàopiàn", en: "Profile picture" }} />
              </span>
              <span>Upload JPG, PNG, or WebP, up to 2 MB.</span>
            </div>
            <div className="me-picture-action">
              <button
                type="button"
                className="button"
                onClick={() => fileRef.current?.click()}
              >
                <Bi label={{ py: "Xuǎn zhàopiàn", en: "Choose picture" }} />
              </button>
              <input
                ref={fileRef}
                className="me-file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-label="Choose profile picture"
                onChange={chooseImage}
              />
            </div>
          </div>
          {uploadMsg && (
            <p className="me-feedback" role="status">{uploadMsg}</p>
          )}

          <div className="me-divider" />
          <strong>{name}</strong>
          <div className="me-muted">{email}</div>
        </section>

        {/* ── Settings card ─────────────────────────────────────── */}
        <section className="card" aria-label="Settings">
          <span className="me-label">
            <Bi label={T.settings} />
          </span>
          <div className="me-settings-list">
            {/* Dark mode */}
            <div className="me-setting">
              <span className="me-label">
                <Bi label={PROFILE.darkMode} />
              </span>
              <MeSwitch
                label={PROFILE.darkMode.en}
                checked={theme === "dark"}
                onChange={toggleTheme}
              />
            </div>
            {/* English after Chinese */}
            <div className="me-setting">
              <span className="me-label">
                <Bi label={T.englishAfter} />
              </span>
              <MeSwitch
                label={T.englishAfter.en}
                checked={engAfter}
                onChange={toggleEngAfter}
                pending={engPending}
              />
            </div>
            {/* Private-chat invitations */}
            <div className="me-setting">
              <span className="me-label">
                <Bi
                  label={{
                    py: "Sīxiàng yāoqǐng",
                    en: "Private-chat invitations",
                  }}
                />
              </span>
              <MeSwitch
                label="Private-chat invitations"
                checked={chatOn}
                onChange={toggleChat}
                pending={chatPending}
              />
            </div>
          </div>
        </section>

        {/* ── Community profile card ───────────────────────────── */}
        <section className="card" aria-label="Community profile">
          <span className="me-label">
            <Bi
              label={{ py: "Shèjiāo zīliào", en: "Community profile" }}
            />
          </span>
          <div className="me-divider" />

          <div className="me-field-label">
            <label htmlFor="learner-role">
              <Bi
                label={{ py: "Nǐ de xuéxí juésè", en: "Your learner role" }}
              />
            </label>
          </div>
          <select
            id="learner-role"
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            disabled={role === "teacher" || profilePending}
          >
            <option value="beginner">chūjí — Beginner</option>
            <option value="learner">xuéxí zhě — Learner</option>
            <option value="advanced">jìnjí — Advanced</option>
          </select>

          <label className="me-checkbox">
            <input
              type="checkbox"
              checked={isNative}
              onChange={(e) => setIsNative(e.target.checked)}
              disabled={profilePending}
            />
            <Bi
              label={{
                py: "Wǒ shì Hànyǔ mǔyǔ zhě",
                en: "I am a native Mandarin speaker",
              }}
            />
          </label>

          <div className="me-action">
            <button
              type="button"
              className="button primary"
              onClick={saveProfile}
              disabled={profilePending}
            >
              <Bi label={profilePending ? { py: "Zhèngzài bǎocún", en: "Saving…" } : T.save} />
            </button>
          </div>
          {profileMsg && (
            <p className="me-feedback" role="status">{profileMsg}</p>
          )}
        </section>

        {/* ── App links card ───────────────────────────────────── */}
        <section className="card me-links" aria-label="App links">
          <div className="me-action">
            <Link href="/about" className="button">
              <Bi label={{ py: "Guānyú wǒmen", en: "About" }} />
            </Link>
          </div>
          {isAdmin && (
            <section aria-label="Admin" style={{ width: "100%" }}>
              <div className="me-divider" />
              <span className="me-label" style={{ marginBottom: "0.5rem" }}>
                <Bi label={{ py: "Guǎnlǐ", en: "Admin" }} />
              </span>
              <div className="me-action" style={{ marginTop: "0.5rem" }}>
                <Link href="/admin/teachers" className="button" style={{ width: "100%", gap: "0.5rem" }}>
                  <GraduationCap size={16} aria-hidden="true" />
                  <Bi label={{ py: "Lǎoshī shēnqǐng", en: "Teacher applications" }} />
                </Link>
              </div>
              <div className="me-action">
                <Link href="/admin/reports" className="button" style={{ width: "100%", gap: "0.5rem" }}>
                  <FileWarning size={16} aria-hidden="true" />
                  <Bi label={{ py: "Cuòwù bàogào", en: "Mistake reports" }} />
                </Link>
              </div>
              <div className="me-action">
                <Link href="/admin/community-reports" className="button" style={{ width: "100%", gap: "0.5rem" }}>
                  <ShieldAlert size={16} aria-hidden="true" />
                  <Bi label={{ py: "Shèqū bàogào", en: "Community post reports" }} />
                </Link>
              </div>
              <div className="me-action">
                <Link href="/admin/user-reports" className="button" style={{ width: "100%", gap: "0.5rem" }}>
                  <UserRoundX size={16} aria-hidden="true" />
                  <Bi label={{ py: "Yònghù bàogào", en: "User reports" }} />
                </Link>
              </div>
            </section>
          )}
          <div className="me-action">
            <form action={signOutAction} style={{ width: "100%" }}>
              <button type="submit" className="button" style={{ width: "100%" }}>
                <Bi label={T.signOut} />
              </button>
            </form>
          </div>
        </section>
      </div>

      {/* Footer */}
      <footer className="me-footer" aria-label="Information">
        <Link href="/about">
          <Bi label={{ py: "Guānyú wǒmen", en: "About" }} />
        </Link>
        <Link href="/legal/privacy">
          <Bi label={{ py: "Yǐnsī zhèngcè", en: "Privacy" }} />
        </Link>
        <Link href="/legal/terms">
          <Bi label={{ py: "Fúwù tiáokuǎn", en: "Terms" }} />
        </Link>
      </footer>
    </section>
  );
}
