import Link from "next/link";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { TeacherCountry } from "@/components/TeacherDetails";
import { TeacherFilters } from "@/components/TeacherFilters";
import { UserProfileLink } from "@/components/UserProfileLink";
import type { Prisma } from "@/generated/prisma/client";
import { getBlockedIds } from "@/lib/community-access";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { countryName, TEACHER_LEVELS, TEACHER_TOPICS } from "@/lib/teacher-options";
import { T } from "@/lib/ui-text";

const PER_PAGE = 12;

// Find a teacher: 12 cards on a page, with filters. Application videos are private and never shown here.
export default async function TeachersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const userId = await requireUserId();
  const params = await searchParams;
  const read = (key: string) => (typeof params[key] === "string" ? (params[key] as string).trim().slice(0, 60) : "");
  const [query, country, topic, level] = [read("q"), read("country"), read("topic"), read("level")];
  const page = Math.max(1, Math.min(500, Number.parseInt(read("page"), 10) || 1));

  // Only teachers the admin approved, never suspended people or people with a block between them.
  const open: Prisma.TeacherProfileWhereInput = {
    publishedAt: { not: null },
    userId: { notIn: await getBlockedIds(userId) },
    user: { role: "teacher", OR: [{ accountState: null }, { accountState: { suspendedAt: null } }] },
  };
  const where: Prisma.TeacherProfileWhereInput = {
    ...open,
    ...(country ? { country } : {}),
    ...(topic in TEACHER_TOPICS ? { topics: { has: topic } } : {}),
    ...(level in TEACHER_LEVELS ? { levelsTaught: { has: level } } : {}),
    ...(query ? { OR: [{ displayName: { contains: query, mode: "insensitive" } }, { bio: { contains: query, mode: "insensitive" } }] } : {}),
  };
  const [teachers, total, countries] = await ifReady(() => Promise.all([
    prisma.teacherProfile.findMany({
      where, orderBy: [{ publishedAt: "desc" }, { userId: "asc" }], skip: (page - 1) * PER_PAGE, take: PER_PAGE,
      select: { userId: true, displayName: true, country: true, livingIn: true, bio: true, topics: true, user: { select: { profileImageUrl: true, role: true, nativeSpeaker: true } } },
    }),
    prisma.teacherProfile.count({ where }),
    prisma.teacherProfile.findMany({ where: open, distinct: ["country"], select: { country: true } }),
  ]), [[], 0, []] as const);
  const pages = Math.ceil(total / PER_PAGE);
  const pageLink = (to: number) => `/community/teachers?${new URLSearchParams(Object.entries({ q: query, country, topic, level, page: String(to) }).filter(([, value]) => value))}`;

  return (
    <section className="stack-page">
      <BackLink href="/community" />
      <h1><Bi label={{ py: "Zhǎo lǎoshī", en: "Find a teacher" }} /></h1>
      <TeacherFilters
        key={[query, country, topic, level].join("|")}
        initial={{ q: query, country, topic, level }}
        countries={countries.map((item) => ({ code: item.country, name: countryName(item.country) })).sort((a, b) => a.name.localeCompare(b.name))}
      />
      {teachers.length === 0 && (
        <div className="card form-stack">
          <Bi label={{ py: "Méi zhǎodào lǎoshī", en: query || country || topic || level ? "No teacher matches. Try fewer filters." : "No teachers yet. You can still ask the community." }} reportable={false} />
          <Link href={query || country || topic || level ? "/community/teachers" : "/community"} className="button"><Bi label={query || country || topic || level ? { py: "Kàn suǒyǒu lǎoshī", en: "See all teachers" } : T.community} reportable={false} /></Link>
        </div>
      )}
      <div className="teacher-grid">
        {teachers.map((teacher) => (
          <article key={teacher.userId} className="card form-stack">
            <UserProfileLink userId={teacher.userId} name={teacher.displayName} imageUrl={teacher.user.profileImageUrl} size={48} />
            <CommunityRoleBadge role={teacher.user.role} nativeSpeaker={teacher.user.nativeSpeaker} reportable={false} />
            <TeacherCountry country={teacher.country} livingIn={teacher.livingIn} />
            <p className="teacher-short-bio">{teacher.bio}</p>
            <div className="teacher-topics">{teacher.topics.slice(0, 3).map((key) => TEACHER_TOPICS[key] && <span key={key} className="post-topic"><Bi label={TEACHER_TOPICS[key]} reportable={false} /></span>)}</div>
            <Link href={`/people/${encodeURIComponent(teacher.userId)}`} className="button"><Bi label={{ py: "Kàn zīliào", en: "View profile" }} reportable={false} /></Link>
          </article>
        ))}
      </div>
      {pages > 1 && (
        <nav className="form-actions" aria-label="Pages">
          {page > 1 && <Link href={pageLink(page - 1)} className="button"><Bi label={{ py: "Shàng yí yè", en: "Previous" }} reportable={false} /></Link>}
          <span>{page} / {pages}</span>
          {page < pages && <Link href={pageLink(page + 1)} className="button"><Bi label={{ py: "Xià yí yè", en: "Next" }} reportable={false} /></Link>}
        </nav>
      )}
    </section>
  );
}
