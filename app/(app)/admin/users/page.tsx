import { RoleForm, SuspendButton } from "@/components/AdminForms";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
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
  const suspended = new Map(states.map((state) => [state.userId, state.suspendReason]));

  return (
    <section className="stack-page">
      <BackLink href="/admin" />
      <h1><Bi label={{ py: "Yònghù", en: "People" }} /></h1>
      <form className="form-field">
        <input name="q" defaultValue={query} maxLength={100} aria-label="Search people" placeholder="Name or email" />
        <button className="button"><Bi label={{ py: "Sōusuǒ", en: "Search" }} reportable={false} /></button>
      </form>
      {people.length === 0 && <div className="card">Nobody matches this search.</div>}
      {people.map((person) => (
        <article key={person.id} className="card form-stack">
          <UserProfileLink userId={person.id} name={person.name} imageUrl={person.profileImageUrl} size={40} />
          <p className="admin-report-meta">{person.email}</p>
          <Bi label={{ py: `${fullDateLabel(person.createdAt).py} jiārù`, en: `Joined ${fullDateLabel(person.createdAt).en}` }} reportable={false} />
          {suspended.has(person.id) && <p className="form-error">Suspended. Reason: {suspended.get(person.id)}</p>}
          <RoleForm key={person.role} userId={person.id} role={person.role} />
          {person.id !== adminId && <SuspendButton userId={person.id} name={person.name} suspended={suspended.has(person.id)} />}
        </article>
      ))}
    </section>
  );
}
