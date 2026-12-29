import Link from "next/link";
import { RoleForm, SuspendButton, VideoPermissionSwitch } from "@/components/AdminForms";
import { Bi } from "@/components/Bi";
import { Help } from "@/components/Help";
import { PageHeader } from "@/components/PageHeader";
import { TabRow } from "@/components/TabRow";
import { UserProfileLink } from "@/components/UserProfileLink";
import { requireAdmin } from "@/lib/admin-log";
import { fullDateLabel } from "@/lib/dates";
import { ifReady } from "@/lib/new-tables";
import { isPeopleGroup, PEOPLE_GROUPS, peopleInGroup } from "@/lib/people-counts";
import prisma from "@/lib/prisma";
import "../admin.css";

const STEP = 25;
const MOST = 500;

// Find a person, change their role, or suspend them. The newest people are shown first.
// "group" is one of the numbers in the Admin room, for example only teachers. Without it everybody is there, also suspended people.
export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const adminId = await requireAdmin();
  const { q: raw, group: wantedGroup, show: wantedShow } = await searchParams;
  const group = isPeopleGroup(wantedGroup) ? wantedGroup : null;
  const show = Math.min(MOST, Math.max(STEP, Number(wantedShow) || STEP));
  const query = typeof raw === "string" ? raw.trim().slice(0, 100) : "";
  const link = (next: { group?: string | null; show?: number }) => {
    const words = new URLSearchParams();
    const inGroup = next.group === undefined ? group : next.group;
    if (query) words.set("q", query);
    if (inGroup) words.set("group", inGroup);
    if (next.show) words.set("show", String(next.show));
    return `/admin/users${words.size ? `?${words}` : ""}`;
  };
  // One extra person is read, only to know if there are more.
  const found = await prisma.user.findMany({
    where: { AND: [query ? { OR: [{ name: { contains: query, mode: "insensitive" } }, { email: { contains: query, mode: "insensitive" } }] } : {}, group ? peopleInGroup(group, adminId) : {}] },
    orderBy: { createdAt: "desc" },
    take: show + 1,
    select: { id: true, name: true, email: true, role: true, profileImageUrl: true, createdAt: true },
  });
  const people = found.slice(0, show);
  const states = await ifReady(() => prisma.accountState.findMany({ where: { userId: { in: people.map((person) => person.id) }, suspendedAt: { not: null } }, select: { userId: true, suspendReason: true } }), []);
  // Before the database push the switch "Can post videos" is not shown.
  const teachers = people.filter((person) => person.role === "teacher" && person.id !== adminId).map((person) => person.id);
  const permissions = await ifReady(() => prisma.teacherPermission.findMany({ where: { userId: { in: teachers }, canPostVideos: true }, select: { userId: true } }), null);
  const mayPost = new Set(permissions?.map((row) => row.userId));
  const suspended = new Map(states.map((state) => [state.userId, state.suspendReason]));

  return (
    <section className="stack-page">
      <PageHeader back="/admin" title={{ py: "Yònghù", en: "People" }} help={{ py: "Zhǎo rén, gǎi juésè huò tíngyòng zhànghào", en: "Find a person, change their role, or suspend them." }} />
      <form className="form-field">
        {group && <input type="hidden" name="group" value={group} />}
        <input name="q" defaultValue={query} maxLength={100} aria-label="Search people" placeholder="Míngzi, yóuxiāng — Name or email" />
        <button className="button"><Bi label={{ py: "Sōusuǒ", en: "Search" }} reportable={false} /></button>
      </form>
      <TabRow label="Which people" active={group ?? ""} tabs={[{ key: "", label: { py: "Quánbù", en: "Everybody" }, href: link({ group: null }) }, ...Object.entries(PEOPLE_GROUPS).filter(([key]) => key !== "all" || group === "all").map(([key, label]) => ({ key, label, href: link({ group: key }) }))]} />
      {people.length === 0 && <div className="card"><Help label={{ py: "Méi zhǎodào zhège rén", en: "Nobody matches this search." }} /></div>}
      {people.map((person) => (
        <article key={person.id} className="card form-stack">
          <UserProfileLink userId={person.id} name={person.name} imageUrl={person.profileImageUrl} size={40} />
          <p className="admin-report-meta">{person.email}</p>
          <Bi label={{ py: `${fullDateLabel(person.createdAt).py} jiārù`, en: `Joined ${fullDateLabel(person.createdAt).en}` }} reportable={false} />
          {suspended.has(person.id) && <div className="form-error"><Bi label={{ py: "Yǐ tíngyòng", en: `Suspended. Reason: ${suspended.get(person.id)}` }} reportable={false} /></div>}
          <RoleForm key={person.role} userId={person.id} role={person.role} />
          {permissions && teachers.includes(person.id) && <VideoPermissionSwitch teacherId={person.id} initial={mayPost.has(person.id)} />}
          {person.id !== adminId && <SuspendButton userId={person.id} name={person.name} suspended={suspended.has(person.id)} />}
        </article>
      ))}
      {found.length > show && show < MOST && <Link href={link({ show: show + STEP })} scroll={false} className="button"><Bi label={{ py: "Kàn gèng duō", en: "Show more" }} reportable={false} /></Link>}
    </section>
  );
}
