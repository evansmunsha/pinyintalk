import Link from "next/link";
import { Help } from "@/components/Help";
import { PageHeader } from "@/components/PageHeader";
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

const PER_PAGE = 30;
const ALL: Label = { py: "Quánbù", en: "All" };
const STATES: Record<string, Label> = {
  new: { py: "Xīn de", en: "New" },
  read: { py: "Yǐ dú", en: "Read" },
  shown: { py: "Zài shǒuyè", en: "On the first page" },
  hidden: { py: "Yǐ yǐncáng", en: "Hidden" },
};

// The messages people sent with "Send feedback", newest first. Kind words can go on the first page from here.
export default async function FeedbackPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // Permission check: other people see the normal "not found" page.
  await requireAdmin();
  const params = await searchParams;
  const kind = typeof params.kind === "string" && Object.keys(FEEDBACK_KINDS).includes(params.kind) ? params.kind : "";
  const state = typeof params.state === "string" && Object.keys(STATES).includes(params.state) ? params.state : "";
  const page = Math.max(1, Math.min(500, Number.parseInt(String(params.page ?? ""), 10) || 1));
  const link = (next: { kind?: string; state?: string; page?: number }) => {
    const query = new URLSearchParams();
    const values = { kind, state, ...next };
    if (values.kind) query.set("kind", values.kind);
    if (values.state) query.set("state", values.state);
    if (next.page) query.set("page", String(next.page));
    const words = query.toString();
    return words ? `/admin/feedback?${words}` : "/admin/feedback";
  };

  // One extra row is read, only to know if there is a next page.
  const rows = await ifReady(() => prisma.feedback.findMany({
    where: { ...(kind ? { kind } : {}), ...(state ? { status: state } : {}) },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * PER_PAGE,
    take: PER_PAGE + 1,
    select: { id: true, kind: true, text: true, mayShow: true, status: true, createdAt: true, user: { select: { id: true, name: true, profileImageUrl: true, role: true, nativeSpeaker: true } } },
  }), null);
  const names = await chosenNames((rows ?? []).map((row) => row.id));

  return (
    <section className="teacher-applications" aria-labelledby="feedback-title">
      <PageHeader id="feedback-title" back="/admin" title={{ py: "Fǎnkuì", en: "Feedback" }} help={{ py: "Dàjiā xiě gěi nǐ de xiāoxi", en: "What people wrote to you." }} />
      <div className="tab-row tab-row--many" role="group" aria-label="Kind of message">
        {Object.entries({ "": ALL, ...FEEDBACK_KINDS }).map(([key, label]) => (
          <Link key={key || "all"} href={link({ kind: key })} className="button" aria-current={kind === key ? "page" : undefined}><Bi label={label} reportable={false} /></Link>
        ))}
      </div>
      <div className="tab-row tab-row--many" role="group" aria-label="New or read">
        {Object.entries({ "": ALL, ...STATES }).map(([key, label]) => (
          <Link key={key || "all"} href={link({ state: key })} className="button" aria-current={state === key ? "page" : undefined}><Bi label={label} reportable={false} /></Link>
        ))}
      </div>

      {rows === null && <p className="card">{NOT_READY}</p>}
      {rows?.length === 0 && <div className="card teacher-empty"><Bi label={{ py: "Zhèlǐ méiyǒu xiāoxi", en: "No messages here." }} reportable={false} /></div>}
      {rows?.slice(0, PER_PAGE).map((row) => (
        <article key={row.id} className="card form-stack">
          <div className="post-card-author">
            <UserProfileLink userId={row.user.id} name={row.user.name} imageUrl={row.user.profileImageUrl} />
            <CommunityRoleBadge role={row.user.role} nativeSpeaker={row.user.nativeSpeaker} single reportable={false} />
          </div>
          <Bi label={fullDateLabel(row.createdAt)} reportable={false} />
          <div className="post-chips">
            <span className="post-topic"><Bi label={FEEDBACK_KINDS[row.kind as FeedbackKind] ?? ALL} reportable={false} /></span>
            <span className="post-topic"><Bi label={STATES[row.status] ?? STATES.new} reportable={false} /></span>
          </div>
          <p className="app-quote whitespace-pre-wrap"><PinyinText text={row.text} /></p>
          {row.kind === "kind" && <Help label={row.mayShow ? { py: "Zhèxiē huà kěyǐ fàng zài shǒuyè", en: `This person allows you to show these words, with the name: ${shownName(names.get(row.id), row.user.name)}` } : { py: "Zhèxiē huà bù kěyǐ fàng zài shǒuyè", en: "This person did not allow you to show these words." }} />}
          <FeedbackButtons id={row.id} status={row.status} mayShow={row.kind === "kind" && row.mayShow} />
        </article>
      ))}
      {rows && (page > 1 || rows.length > PER_PAGE) && (
        <nav className="form-actions" aria-label="Pages">
          {page > 1 && <Link href={link({ page: page - 1 })} className="button"><Bi label={{ py: "Shàng yí yè", en: "Previous" }} reportable={false} /></Link>}
          {rows.length > PER_PAGE && <Link href={link({ page: page + 1 })} className="button"><Bi label={{ py: "Xià yí yè", en: "Next" }} reportable={false} /></Link>}
        </nav>
      )}
    </section>
  );
}
