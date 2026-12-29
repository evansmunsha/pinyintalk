import Link from "next/link";
import { Eye, Video } from "lucide-react";
import { Bi } from "@/components/Bi";
import { Help } from "@/components/Help";
import { SettingsHeader } from "@/components/PageHeader";
import { RowCard } from "@/components/RowCard";
import { TeacherProfileForm } from "@/components/TeacherProfileForm";
import { TeacherWelcome } from "@/components/TeacherWelcome";
import { isMistakeReportAdmin } from "@/lib/admin";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { fillEmptyName } from "@/lib/person-name";
import { requireUserId } from "@/lib/session";
import { draftToForm, readTeacherDraft } from "@/lib/teacher-draft";
import { readLanguages, REAPPLY_DAYS } from "@/lib/teacher-options";
import { findTeacherWelcome } from "@/lib/teacher-welcome";
import { mayPostVideos } from "@/lib/teaching-videos";
import { videoToken } from "@/lib/video";
import { HELP, TEACHING_PROFILE, type Label } from "@/lib/ui-text";

// Settings, Teaching profile: apply to become a teacher, see the answer, or change a teaching profile.
export default async function TeachingSettingsPage() {
  const userId = await requireUserId();
  const [user, application, profile, isAdmin, draftState, welcome, canPostVideos] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { name: true, role: true, nativeSpeaker: true, profileImageUrl: true, bio: true } }),
    prisma.teacherApplication.findFirst({ where: { userId }, orderBy: { createdAt: "desc" }, select: { status: true, reviewMessage: true, reviewedAt: true } }),
    ifReady(() => prisma.teacherProfile.findUnique({ where: { userId } }), "not-ready" as const),
    isMistakeReportAdmin(userId),
    readTeacherDraft(userId),
    findTeacherWelcome(userId),
    mayPostVideos(userId),
  ]);
  const teacher = user?.role === "teacher";
  const teaching = teacher || isAdmin;
  const saved = profile === "not-ready" ? null : profile;
  const name = await fillEmptyName(userId, user?.name ?? "", saved?.displayName);
  const reapplyAt = application?.status === "rejected" && application.reviewedAt ? new Date(application.reviewedAt.getTime() + REAPPLY_DAYS * 86_400_000) : null;
  const mustWait = Boolean(reapplyAt && reapplyAt > new Date());

  // The status card at the top. It always says where the person is, and what happens next.
  let status: Label = { py: "Hái méi fāsòng", en: "Not sent yet. Fill in the form and send it." };
  if (profile === "not-ready") status = { py: "Hěn kuài kāifàng", en: "Teacher applications open soon." };
  else if (teaching && saved?.pendingCountry) status = { py: "Yǐ gōngkāi, xīn guójiā děngdài pīzhǔn", en: "Published. Your new country waits for the admin." };
  else if (teaching && teacher && saved?.publishedAt) status = { py: "Yǐ gōngkāi, xuéshēng kěyǐ zhǎodào nǐ", en: "Published. Learners can find you now." };
  else if (teaching) status = { py: "Hái méi gōngkāi. Tián hǎo, diǎn “Bǎocún”", en: "Not published yet. Fill in the form and tap Save." };
  else if (application?.status === "pending") status = { py: "Děngdài guǎnlǐyuán huídá", en: "Waiting for the admin. The answer comes to the bell." };
  else if (application?.status === "more_information") status = { py: "Xūyào gèng duō xìnxī", en: "The admin needs more information. Change your answers and send them again." };
  else if (application?.status === "rejected") status = mustWait
    ? { py: "Méiyǒu tōngguò, yǐhòu kěyǐ zài shēnqǐng", en: `Not approved. You can apply again after ${reapplyAt!.toLocaleDateString("en", { day: "numeric", month: "long" })}.` }
    : { py: "Shàng cì méiyǒu tōngguò, xiànzài kěyǐ zài shēnqǐng", en: "Not approved last time. You can apply again now." };
  const showForm = profile !== "not-ready" && (teaching || (application?.status !== "pending" && !mustWait));

  // The old video counts only when the admin asked for more. A new application needs a new video.
  const oldVideo = !teaching && application?.status === "more_information" ? saved?.videoPath ?? null : null;
  // A draft is newer than the saved answers, so it wins.
  const { ready, draft } = draftState;
  const initial = draft ? { ...draftToForm(draft.answers), videoPath: draft.videoPath ?? oldVideo } : {
    country: saved?.pendingCountry ?? saved?.country ?? "",
    livingIn: saved?.livingIn ?? "",
    languages: saved ? readLanguages(saved.languages) : [{ name: "", level: "good" }],
    nativeMandarin: saved?.nativeMandarin ?? user?.nativeSpeaker ?? false,
    bio: saved?.bio ?? user?.bio ?? "",
    yearsTeaching: saved?.yearsTeaching ?? 0,
    topics: saved?.topics ?? [],
    levelsTaught: saved?.levelsTaught ?? [],
    lessonUrl: saved?.lessonUrl ?? "",
    videoPath: oldVideo,
    agreed: false,
  };

  return (
    <section className="stack-page">
      <SettingsHeader title={teaching || application ? TEACHING_PROFILE : { py: "Shēnqǐng dāng lǎoshī", en: "Apply to teach" }} help={HELP.settingsTeaching} />
      {welcome && <TeacherWelcome canPublish={false} />}

      <div className="card form-stack" role="status">
        <Bi label={status} reportable={false} />
        {!teaching && application?.reviewMessage && application.status !== "pending" && <p className="app-quote">{application.reviewMessage}</p>}
      </div>

      {/* Before the admin approves, only the person themself can open this preview. */}
      {saved
        ? <Link href={`/people/${encodeURIComponent(userId)}?preview=teaching`} className="button"><Eye size={16} aria-hidden="true" /><Bi label={{ py: "Kàn xuéshēng kàndào de zīliào", en: "See how learners see my Teaching profile" }} reportable={false} /></Link>
        : showForm && <Help label={HELP.teacherPreviewLater} />}

      {canPostVideos && <RowCard href="/me/settings/teaching/videos" icon={Video} title={{ py: "Wǒ de shìpín", en: "My videos" }} help={{ py: "Fābiǎo hé shānchú nǐ de jiāoxué shìpín", en: "Post or delete your teaching videos." }} />}

      {showForm && (
        <TeacherProfileForm
          userId={userId}
          name={name}
          imageUrl={user?.profileImageUrl ?? null}
          mode={isAdmin ? "admin" : teacher ? "teacher" : "apply"}
          videoReady={!teaching && Boolean(videoToken())}
          initial={initial}
          draft={{ ready, savedAt: draft?.savedAt.toISOString() ?? null }}
        />
      )}
    </section>
  );
}
