import { RoleForm, SuspendButton, VideoPermissionSwitch } from "@/components/AdminForms";
import { Bi } from "@/components/Bi";
import { Help } from "@/components/Help";
import { PageHeader } from "@/components/PageHeader";
import { UserProfileLink } from "@/components/UserProfileLink";
import { requireAdmin } from "@/lib/admin-log";
import { fullDateLabel } from "@/lib/dates";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import "../admin.css";

// Find a person, change their role, or suspend them. The newest people are shown first.
export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const adminId = await requireAdmin();
  const raw = (await searchParams).q;
  const query = typeof raw === "string" ? raw.trim().slice(0, 100) : "";
  const people = await prisma.user.findMany({
    where: query ? { OR: [{ name: { contains: query, mode: "insensitive" } }, { email: { contains: query, mode: "insensitive" } }] } : {},
    orderBy: { createdAt: "desc" },
    take: 25,
    select: { id: true, name: true, email: true, role: true, profileImageUrl: true, createdAt: true },
  });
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
        <input name="q" defaultValue={query} maxLength={100} aria-label="Search people" placeholder="Míngzi, yóuxiāng — Name or email" />
        <button className="button"><Bi label={{ py: "Sōusuǒ", en: "Search" }} reportable={false} /></button>
      </form>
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
    </section>
  );
}
