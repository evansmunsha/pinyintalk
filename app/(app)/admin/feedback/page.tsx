import { CircleAlert, CircleCheck, Heart, Lightbulb } from "lucide-react";
import { BackLink } from "@/components/BackLink";
import { Help } from "@/components/Help";
import { ShowMoreButton } from "@/components/ShowMoreButton";
import { TabRow } from "@/components/TabRow";
import { FeedbackButtons } from "@/components/AdminForms";
import { Bi } from "@/components/Bi";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { PinyinText } from "@/components/PinyinText";
import { UserProfileLink } from "@/components/UserProfileLink";
import { requireAdmin } from "@/lib/admin-log";
import { fullDateLabel } from "@/lib/dates";
import { FEEDBACK_KINDS, type FeedbackKind } from "@/lib/feedback";
import { chosenNames, shownName } from "@/lib/kind-words";
import { ifReady, NOT_READY } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import type { Label } from "@/lib/ui-text";
import "../admin.css";

const STEP = 20;
const MOST = 1000;
const ICONS = { problem: CircleAlert, idea: Lightbulb, kind: Heart } as const;
const ALL: Label = { py: "Quánbù", en: "All" };
const STATES: Record<string, Label> = {
  new: { py: "Xīn de", en: "New" },
  read: { py: "Yǐ dú", en: "Read" },
  shown: { py: "Zài shǒuyè", en: "On the first page" },
  hidden: { py: "Yǐ yǐncáng", en: "Hidden" },
};

// The messages people sent with "Send feedback", newest first, with who wrote them. Only the admin sees the account and the email.
// Kind words can go on the first page from here. There only the words and the chosen name are public (lib/kind-words.ts).
export default async function FeedbackPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // Permission check: other people see the normal "not found" page.
  await requireAdmin();
  const params = await searchParams;
  const kind = typeof params.kind === "string" && Object.keys(FEEDBACK_KINDS).includes(params.kind) ? params.kind : "";
  const state = typeof params.state === "string" && Object.keys(STATES).includes(params.state) ? params.state : "";
  const show = Math.min(MOST, Math.max(STEP, Number.parseInt(String(params.show ?? ""), 10) || STEP));
  const link = (next: { kind?: string; state?: string; show?: number }) => {
    const query = new URLSearchParams();
    const values = { kind, state, ...next };
    if (values.kind) query.set("kind", values.kind);
    if (values.state) query.set("state", values.state);
    if (next.show) query.set("show", String(next.show));
    const words = query.toString();
    return words ? `/admin/feedback?${words}` : "/admin/feedback";
  };

  // One extra row is read, only to know if there are more.
  const rows = await ifReady(() => prisma.feedback.findMany({
    where: { ...(kind ? { kind } : {}), ...(state ? { status: state } : {}) },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: show + 1,
    select: { id: true, kind: true, text: true, mayShow: true, status: true, createdAt: true, user: { select: { id: true, name: true, email: true, profileImageUrl: true, role: true, nativeSpeaker: true } } },
  }), null);
  const names = await chosenNames((rows ?? []).map((row) => row.id));

  return (
    <section className="chat-page feedback-page" aria-labelledby="feedback-title">
      <div className="chat-head">
        <BackLink href="/admin" />
        <h1 id="feedback-title"><Bi label={{ py: "Fǎnkuì", en: "Feedback" }} reportable={false} /></h1>
      </div>
      <TabRow label="Kind of message" active={kind} tabs={Object.entries({ "": ALL, ...FEEDBACK_KINDS }).map(([key, label]) => ({ key, label, href: link({ kind: key }) }))} />
      <TabRow label="New or read" active={state} tabs={Object.entries({ "": ALL, ...STATES }).map(([key, label]) => ({ key, label, href: link({ state: key }) }))} />

      <div className="feedback-list thin-scroll">
        {rows === null && <p className="card">{NOT_READY}</p>}
        {rows?.length === 0 && <div className="card teacher-empty"><Bi label={{ py: "Zhèlǐ méiyǒu xiāoxi", en: "No messages here." }} reportable={false} /></div>}
        {rows?.slice(0, show).map((row) => {
          const Icon = ICONS[row.kind as FeedbackKind] ?? CircleAlert;
          const time = row.createdAt.toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" });
          return (
            <article key={row.id} className="card feedback-card" data-new={row.status === "new" ? "" : undefined}>
              {/* Who wrote it: only the admin sees this part. */}
              <div className="feedback-who">
                <UserProfileLink userId={row.user.id} name={row.user.name} imageUrl={row.user.profileImageUrl} size={44} />
                <CommunityRoleBadge role={row.user.role} nativeSpeaker={row.user.nativeSpeaker} single reportable={false} />
              </div>
              <p className="feedback-small">{row.user.email} · {fullDateLabel(row.createdAt).en}, {time} UTC</p>
              <div className="feedback-kind">
                <span><Icon size={18} aria-hidden="true" /><Bi label={FEEDBACK_KINDS[row.kind as FeedbackKind] ?? ALL} reportable={false} /></span>
                {row.status === "shown"
                  ? <span className="feedback-on"><CircleCheck size={18} aria-hidden="true" /><Bi label={{ py: "Xiànzài zài shǒuyè", en: "On the first page now" }} reportable={false} /></span>
                  : <span><Bi label={STATES[row.status] ?? STATES.new} reportable={false} /></span>}
              </div>
              <p className="app-quote whitespace-pre-wrap"><PinyinText text={row.text} /></p>
              {row.kind === "kind" && <Help label={row.mayShow ? { py: "Shǒuyè shàng de míngzi", en: `Shown on the first page as: ${shownName(names.get(row.id), row.user.name)}` } : { py: "Zhèxiē huà bù kěyǐ fàng zài shǒuyè", en: "This person did not allow you to show these words." }} />}
              <FeedbackButtons id={row.id} status={row.status} mayShow={row.kind === "kind" && row.mayShow} />
            </article>
          );
        })}
        {rows && rows.length > show && show < MOST && <ShowMoreButton href={link({ show: show + STEP })} />}
      </div>
    </section>
  );
}
