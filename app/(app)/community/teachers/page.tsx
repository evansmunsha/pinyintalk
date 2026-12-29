import Link from "next/link";
import { Bi } from "@/components/Bi";
import { CommunityRoleBadge } from "@/components/CommunityRoleBadge";
import { Help } from "@/components/Help";
import { PageHeader } from "@/components/PageHeader";
import { TeacherCountry } from "@/components/TeacherDetails";
import { TeacherFilters } from "@/components/TeacherFilters";
import { toVideoCard, VideoCard } from "@/components/VideoCard";
import { UserProfileLink } from "@/components/UserProfileLink";
import type { Prisma } from "@/generated/prisma/client";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { countryName, TEACHER_LEVELS, TEACHER_TOPICS } from "@/lib/teacher-options";
import { teachingVideosReady, videoCardFields, visibleVideos } from "@/lib/teaching-videos";

const PER_PAGE = 12;

// Find a teacher: 12 cards on a page, with filters. The second tab shows short teaching videos.
// Application videos are private and never shown here.
export default async function TeachersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const userId = await requireUserId();
  const params = await searchParams;
  const read = (key: string) => (typeof params[key] === "string" ? (params[key] as string).trim().slice(0, 60) : "");
  const [query, country, topic, level] = [read("q"), read("country"), read("topic"), read("level")];
  const page = Math.max(1, Math.min(500, Number.parseInt(read("page"), 10) || 1));

  const videosReady = await teachingVideosReady();
  if (videosReady && read("view") === "videos") return <VideosTab page={page} />;

  // Only teachers the admin approved, never suspended people. A block does not hide a teacher; it only stops messages, replies and following.
  const open: Prisma.TeacherProfileWhereInput = {
    publishedAt: { not: null },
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
  const filtered = Boolean(query || country || topic || level);
  const nobody = countries.length === 0;
  const viewer = nobody ? await prisma.user.findUnique({ where: { id: userId }, select: { role: true } }) : null;
  const pageLink = (to: number) => `/community/teachers?${new URLSearchParams(Object.entries({ q: query, country, topic, level, page: String(to) }).filter(([, value]) => value))}`;

  return (
    <section className="stack-page">
      <Top tab="teachers" videosReady={videosReady} />
      {nobody && (
        <div className="card form-stack">
          <Bi label={{ py: "Zhǎo lǎoshī: hái méiyǒu lǎoshī", en: "Find a teacher: no teachers yet. Teachers who are approved by the admin will show here." }} reportable={false} />
          <Link href="/me/settings/teaching" className="button primary"><Bi label={viewer?.role === "teacher" ? { py: "Tiánxiě wǒ de jiāoxué zīliào", en: "Fill in my teaching profile" } : { py: "Shēnqǐng dāng lǎoshī", en: "Apply to teach" }} reportable={false} /></Link>
        </div>
      )}
      {!nobody && <TeacherFilters
        key={[query, country, topic, level].join("|")}
        initial={{ q: query, country, topic, level }}
        countries={countries.map((item) => ({ code: item.country, name: countryName(item.country) })).sort((a, b) => a.name.localeCompare(b.name))}
      />}
      {!nobody && teachers.length === 0 && (
        <div className="card form-stack">
          <Bi label={filtered ? { py: "Méiyǒu héshì de lǎoshī", en: "No teacher matches your filters." } : { py: "Zhè yí yè méiyǒu lǎoshī", en: "No teachers on this page." }} reportable={false} />
          <Link href="/community/teachers" className="button primary"><Bi label={filtered ? { py: "Qīngchú shāixuǎn", en: "Clear filters" } : { py: "Kàn suǒyǒu lǎoshī", en: "See all teachers" }} reportable={false} /></Link>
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
      <Pages page={page} pages={pages} link={pageLink} />
    </section>
  );
}

// The heading, and the two tabs when teaching videos are switched on.
function Top({ tab, videosReady }: { tab: "teachers" | "videos"; videosReady: boolean }) {
  return (
    <>
      <PageHeader back="/community" title={{ py: "Zhǎo lǎoshī", en: "Find a teacher" }} help={{ py: "Guǎnlǐyuán yǐjīng jiǎnchá guo zhèxiē lǎoshī", en: "The admin checked these teachers." }} />
      {videosReady && (
        <nav className="tab-row" aria-label="Teachers and videos">
          <Link href="/community/teachers" className="button" aria-current={tab === "teachers" ? "page" : undefined}><Bi label={{ py: "Lǎoshī", en: "Teachers" }} reportable={false} /></Link>
          <Link href="/community/teachers?view=videos" className="button" aria-current={tab === "videos" ? "page" : undefined}><Bi label={{ py: "Shìpín", en: "Videos" }} reportable={false} /></Link>
        </nav>
      )}
    </>
  );
}

// The tab "Videos": the newest teaching videos of all teachers, 12 on a page.
async function VideosTab({ page }: { page: number }) {
  const where = await visibleVideos();
  const [videos, total] = await Promise.all([
    prisma.teachingVideo.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip: (page - 1) * PER_PAGE, take: PER_PAGE, select: videoCardFields }),
    prisma.teachingVideo.count({ where }),
  ]);
  return (
    <section className="stack-page">
      <Top tab="videos" videosReady />
      {videos.length === 0 && <div className="card"><Help label={{ py: "Hái méiyǒu shìpín", en: "No videos yet. Teachers will post short lessons here." }} /></div>}
      <div className="teacher-grid">{videos.map((video) => <VideoCard key={video.id} video={toVideoCard(video, true)} />)}</div>
      <Pages page={page} pages={Math.ceil(total / PER_PAGE)} link={(to) => `/community/teachers?view=videos&page=${to}`} />
    </section>
  );
}

// Previous and Next.
function Pages({ page, pages, link }: { page: number; pages: number; link: (to: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav className="form-actions" aria-label="Pages">
      {page > 1 && <Link href={link(page - 1)} className="button"><Bi label={{ py: "Shàng yí yè", en: "Previous" }} reportable={false} /></Link>}
      <span>{page} / {pages}</span>
      {page < pages && <Link href={link(page + 1)} className="button"><Bi label={{ py: "Xià yí yè", en: "Next" }} reportable={false} /></Link>}
    </nav>
  );
}
