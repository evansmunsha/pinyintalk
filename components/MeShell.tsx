"use client";

import Link from "next/link";
import { useLayoutEffect, useState, useTransition } from "react";
import { Bell, KeyRound, Settings2, Shield, UserPen } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { updateCommunityProfileAction } from "@/app/actions/community-roles";
import { setEnglishAfterAction } from "@/app/actions/settings";
import { togglePrivateChatSettingsAction } from "@/app/actions/social";
import { Bi } from "@/components/Bi";
import { FeedbackButton } from "@/components/FeedbackButton";
import { NativeSpeakerRequest } from "@/components/NativeSpeakerRequest";
import { ProfileBlockButton } from "@/components/ProfileBlockButton";
import { UserAvatar } from "@/components/UserAvatar";
import { UserProfileLink } from "@/components/UserProfileLink";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { PROFILE, T } from "@/lib/ui-text";
import { clearOfflineCopies } from "@/lib/offline-copies";
import { orNetworkError } from "@/lib/safe-action";
import { showToast } from "@/lib/toast";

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
  /** Where the person is with asking for the Native speaker badge. */
  native: { step: "ask" | "waiting" | "wait" | "badge"; message: string | null; until: string | null };
  /** People this person has blocked. */
  blockedPeople: Array<{ id: string; name: string; profileImageUrl: string | null }>;
  isAdmin: boolean;
  /** The day a learner may change their level again, already written as text. */
  levelLockedUntil: string | null;
  unread: number;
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
  native,
  blockedPeople,
  isAdmin,
  levelLockedUntil,
  unread,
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
      const res = await orNetworkError(setEnglishAfterAction(next));
      if (!res.ok) { setEngAfter(!next); showToast({ type: "error", py: "Chū cuò le", en: res.error }); }
    });
  }

  /* Private-chat invitations toggle */
  const [chatOn, setChatOn] = useState(chatInvites);
  const [chatPending, startChat] = useTransition();
  function toggleChat() {
    const next = !chatOn;
    setChatOn(next);
    startChat(async () => {
      const res = await orNetworkError(togglePrivateChatSettingsAction(next));
      if (!res.ok) { setChatOn(!next); showToast({ type: "error", py: "Chū cuò le", en: res.error }); }
    });
  }

  /* Community profile form */
  const [selectedRole, setSelectedRole] = useState(role === "teacher" ? "advanced" : role);
  const [profileMsg, setProfileMsg] = useState("");
  const [profilePending, startProfile] = useTransition();

  // Saves the level. The server allows a change once every 60 days.
  function saveProfile() {
    setProfileMsg("");
    startProfile(async () => {
      const res = await orNetworkError(updateCommunityProfileAction({
        role: selectedRole,
      }));
      setProfileMsg(
        res.ok ? "Bǎocún le · Saved." : (res as { ok: false; error: string }).error
      );
    });
  }

  /* ── Render ─────────────────────────────────────────────────────── */

  return (
    <section className="pt-me" aria-labelledby="me-title">
      {/* Page title */}
      <div className="me-title">
        <h1 id="me-title">
          <Bi label={T.me} align="start" />
        </h1>
        <div className="me-title-buttons">
        <FeedbackButton />
        <Link href="/me/notifications" className="me-bell" aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}>
          <Bell size={20} aria-hidden="true" />
          {unread > 0 && <span className="me-bell-count">{unread > 9 ? "9+" : unread}</span>}
        </Link>
        </div>
      </div>

      <div className="me-cards">
        {/* ── Account card ─────────────────────────────────────── */}
        <section className="card" aria-label="Account">
          <span className="me-label">
            <Bi label={T.account} />
          </span>
          <div className="me-divider" />

          <div className="me-picture-row">
            <UserAvatar name={name} imageUrl={imageUrl} size={48} />
            <div className="me-picture-copy">
              <strong>{name}</strong>
              <div className="me-muted">{email}</div>
            </div>
          </div>
          <div className="me-link-list">
            <Link href={`/people/${encodeURIComponent(userId)}`} className="button primary">
              <Bi label={{ py: "Kàn wǒ de zīliào", en: "View my profile" }} reportable={false} />
            </Link>
            <Link href="/me/profile" className="button">
              <UserPen size={16} aria-hidden="true" />
              <Bi label={{ py: "Biānjí zīliào", en: "Edit profile" }} reportable={false} />
            </Link>
            <Link href="/me/account" className="button">
              <KeyRound size={16} aria-hidden="true" />
              <Bi label={{ py: "Zhànghào hé ānquán", en: "Account and security" }} reportable={false} />
            </Link>
          </div>
        </section>

        {/* ── Settings card ─────────────────────────────────────── */}
        <section className="card" aria-label="Settings" id="privacy">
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
              label={{ py: "Shèqū zīliào", en: "Community profile" }}
            />
          </span>
          <div className="me-divider" />

          {/* The badge as other people see it. Teachers and native speakers show their role, never a level. */}
          <div className="me-field-label">
            <CommunityRoleBadge role={role} nativeSpeaker={nativeSpeaker} reportable={false} />
          </div>
          {role !== "teacher" && !nativeSpeaker && (
            <>
              <div className="me-field-label mt-3">
                <label htmlFor="learner-role">
                  <Bi label={{ py: "Nǐ de shuǐpíng", en: "Your level" }} />
                </label>
              </div>
              <select
                id="learner-role"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                disabled={profilePending || levelLockedUntil !== null}
              >
                <option value="beginner">Chūjí — Beginner</option>
                <option value="learner">Xuéxí zhě — Learner</option>
                <option value="advanced">Jìnjí — Advanced</option>
              </select>
              {levelLockedUntil ? (
                <p className="me-feedback">You can change your level again after {levelLockedUntil}.</p>
              ) : (
                <div className="me-action mt-3">
                  <button type="button" className="button primary" onClick={saveProfile} disabled={profilePending || selectedRole === role}>
                    <Bi label={profilePending ? { py: "Zhèngzài bǎocún", en: "Saving…" } : T.save} />
                  </button>
                </div>
              )}
            </>
          )}
          {profileMsg && (
            <p className="me-feedback" role="status">{profileMsg}</p>
          )}
          <NativeSpeakerRequest key={native.step} {...native} />
        </section>

        {/* ── Blocked people ───────────────────────────────────── */}
        <section className="card" aria-label="Blocked people" id="blocked">
          <span className="me-label">
            <Bi label={{ py: "Lāhēi de rén", en: "Blocked people" }} reportable={false} />
          </span>
          <div className="me-divider" />
          {blockedPeople.length === 0 && <Bi label={{ py: "Nǐ méiyǒu lāhēi rènhé rén", en: "You have not blocked anybody" }} reportable={false} />}
          <ul className="form-stack">
            {blockedPeople.map((person) => (
              <li key={person.id} className="flex flex-wrap items-center justify-between gap-2">
                <UserProfileLink userId={person.id} name={person.name} imageUrl={person.profileImageUrl} />
                <ProfileBlockButton userId={person.id} initialBlocked showReport={false} />
              </li>
            ))}
          </ul>
        </section>

        {/* ── App links card ───────────────────────────────────── */}
        <section className="card me-links" aria-label="App links">
          {role === "teacher" && (
            <Link href="/community/teacher-application" className="button">
              <Settings2 size={16} aria-hidden="true" />
              <Bi label={{ py: "Wǒ de jiāoxué zīliào", en: "My teaching profile" }} reportable={false} />
            </Link>
          )}
          {isAdmin && (
            <Link href="/admin" className="button">
              <Shield size={16} aria-hidden="true" />
              <Bi label={{ py: "Guǎnlǐ", en: "Admin room" }} reportable={false} />
            </Link>
          )}
          <div className="me-action">
            {/* Signing out also clears the pages this phone kept for times without internet. */}
            <form action={signOutAction} onSubmit={() => { void clearOfflineCopies(); }} style={{ width: "100%" }}>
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
        <Link href="/legal/community-rules">
          <Bi label={T.communityRules} />
        </Link>
        <Link href="/legal/cookies">
          <Bi label={T.cookieNotice} />
        </Link>
      </footer>
    </section>
  );
}
