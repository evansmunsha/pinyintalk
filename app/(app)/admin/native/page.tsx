import { NativeDecisionButtons, RemoveNativeButton } from "@/components/AdminForms";
import { PageHeader } from "@/components/PageHeader";
import { AudioClip } from "@/components/AudioClip";
import { Bi } from "@/components/Bi";
import { UserProfileLink } from "@/components/UserProfileLink";
import { requireAdmin } from "@/lib/admin-log";
import { fullDateLabel } from "@/lib/dates";
import { nativeRequestsReady } from "@/lib/native-speaker";
import { ifReady, NOT_READY } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import "../admin.css";

// People who asked for the Native speaker badge, with their voice note, and everybody who has the badge now.
export default async function NativeSpeakersPage() {
  // Permission check: other people see the normal "not found" page.
  await requireAdmin();
  const [ready, waiting, people] = await Promise.all([
    nativeRequestsReady(),
    ifReady(() => prisma.nativeSpeakerRequest.findMany({
      where: { status: "waiting" },
      orderBy: { createdAt: "asc" },
      take: 50,
      select: { userId: true, createdAt: true, user: { select: { name: true, email: true, profileImageUrl: true } } },
    }), []),
    prisma.user.findMany({ where: { nativeSpeaker: true }, orderBy: { name: "asc" }, select: { id: true, name: true, email: true, profileImageUrl: true, role: true } }),
  ]);

  return (
    <section className="teacher-applications" aria-labelledby="native-title">
      <PageHeader id="native-title" back="/admin" title={{ py: "Mǔyǔ zhě", en: "Native speakers" }} help={{ py: "Tīng lùyīn, zài juédìng", en: "Listen to the voice, then decide about the badge." }} />

      <h2><Bi label={{ py: "Děngdài", en: `Waiting for you: ${waiting.length}` }} reportable={false} /></h2>
      {!ready && <p className="card">{NOT_READY}</p>}
      {ready && waiting.length === 0 && <div className="card teacher-empty"><Bi label={{ py: "Zhèlǐ méiyǒu shēnqǐng", en: "Nothing here right now." }} reportable={false} /></div>}
      {waiting.map((request) => (
        <article key={request.userId} className="card form-stack">
          <UserProfileLink userId={request.userId} name={request.user.name} imageUrl={request.user.profileImageUrl} size={48} />
          <p className="admin-report-meta">{request.user.email}</p>
          <Bi label={fullDateLabel(request.createdAt)} reportable={false} />
          <AudioClip src={`/api/native-speaker/${encodeURIComponent(request.userId)}`} label={{ py: "Yǔyīn", en: "Voice note, only you can hear it" }} />
          <NativeDecisionButtons userId={request.userId} name={request.user.name} />
        </article>
      ))}

      <h2><Bi label={{ py: "Yǒu biāozhì de rén", en: `People with the badge: ${people.length}` }} reportable={false} /></h2>
      {people.map((person) => (
        <article key={person.id} className="card form-stack">
          <UserProfileLink userId={person.id} name={person.name} imageUrl={person.profileImageUrl} size={40} />
          <p className="admin-report-meta">{person.email}{person.role === "teacher" ? " · Teacher" : ""}</p>
          <RemoveNativeButton userId={person.id} name={person.name} />
        </article>
      ))}
    </section>
  );
}
