import Link from "next/link";
import { Eye } from "lucide-react";
import { BackToSettings } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { TeacherProfileForm } from "@/components/TeacherProfileForm";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { readLanguages, REAPPLY_DAYS } from "@/lib/teacher-options";
import { videoToken } from "@/lib/video";
import type { Label } from "@/lib/ui-text";

// Settings, Teaching profile: apply to become a teacher, see the answer, or change a teaching profile.
export default async function TeachingSettingsPage() {
  const userId = await requireUserId();
  const [user, application, profile] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { name: true, role: true, nativeSpeaker: true, profileImageUrl: true, bio: true } }),
    prisma.teacherApplication.findFirst({ where: { userId }, orderBy: { createdAt: "desc" }, select: { status: true, reviewMessage: true, reviewedAt: true } }),
    ifReady(() => prisma.teacherProfile.findUnique({ where: { userId } }), "not-ready" as const),
  ]);
  const teaching = user?.role === "teacher";
  const saved = profile === "not-ready" ? null : profile;
  const reapplyAt = application?.status === "rejected" && application.reviewedAt ? new Date(application.reviewedAt.getTime() + REAPPLY_DAYS * 86_400_000) : null;
  const mustWait = Boolean(reapplyAt && reapplyAt > new Date());

  // The status card at the top. It always says where the person is, and what happens next.
  let status: Label = { py: "Hái méi fāsòng", en: "Not sent yet. Fill in the form and tap Send application. Then the admin reads it." };
  if (profile === "not-ready") status = { py: "Hěn kuài kāifàng", en: "Teacher applications open soon. Please come back later." };
  else if (teaching && saved?.pendingCountry) status = { py: "Yǐ gōngkāi, xīn guójiā zhèngzài shěnchá", en: "Published. Your new country is waiting for the admin. Learners still see the old one." };
  else if (teaching && saved?.publishedAt) status = { py: "Yǐ gōngkāi", en: "Published. Learners can see your teaching profile now." };
  else if (teaching) status = { py: "Hái méi gōngkāi", en: "Not published yet. Fill in the form and tap Save. Then learners can find you." };
  else if (application?.status === "pending") status = { py: "Děngdài guǎnlǐyuán", en: "Waiting for the admin. The answer comes to your notifications (the bell at the top)." };
  else if (application?.status === "more_information") status = { py: "Xūyào gèng duō xìnxī", en: "The admin needs a little more information. Change your answers and send them again." };
  else if (application?.status === "rejected") status = { py: "Méiyǒu tōngguò", en: mustWait ? `Not approved. You can apply again after ${reapplyAt!.toLocaleDateString("en", { day: "numeric", month: "long" })}. Your answers are saved.` : "Not approved last time. You can change your answers and apply again." };
  const showForm = profile !== "not-ready" && (teaching || (application?.status !== "pending" && !mustWait));

  return (
    <section className="stack-page" aria-labelledby="teaching-title">
      <BackToSettings />
      <h1 id="teaching-title">
        <Bi label={teaching || application ? { py: "Jiāoxué zīliào", en: "Teaching profile" } : { py: "Shēnqǐng chéngwéi lǎoshī", en: "Apply to become a teacher" }} />
      </h1>
      <Bi label={{ py: "Xuéshēng zài “Zhǎo lǎoshī” lǐ zhǎodào nǐ de shíhou, huì kàndào zhèxiē. Zhǐ gěi lǎoshī yòng.", en: "This is what learners see when they find you in Find a teacher. Teachers only." }} reportable={false} />

      <div className="card form-stack" role="status">
        <Bi label={status} reportable={false} />
        {!teaching && application?.reviewMessage && application.status !== "pending" && <p className="app-quote">{application.reviewMessage}</p>}
      </div>

      {/* Before the admin approves, only the person themself can open this preview. */}
      {saved
        ? <Link href={`/people/${encodeURIComponent(userId)}?preview=teaching`} className="button"><Eye size={16} aria-hidden="true" /><Bi label={{ py: "Kàn xuéshēng kàndào de zīliào", en: "See how learners see my profile" }} reportable={false} /></Link>
        : showForm && <p className="form-help">After you send the form, a button here shows you how learners will see your profile.</p>}

      {showForm && (
        <TeacherProfileForm
          userId={userId}
          imageUrl={user?.profileImageUrl ?? null}
          teaching={teaching}
          videoReady={!teaching && Boolean(videoToken())}
          initial={{
            displayName: saved?.displayName ?? user?.name ?? "",
            country: saved?.pendingCountry ?? saved?.country ?? "",
            livingIn: saved?.livingIn ?? "",
            languages: saved ? readLanguages(saved.languages) : [{ name: "", level: "good" }],
            nativeMandarin: saved?.nativeMandarin ?? user?.nativeSpeaker ?? false,
            bio: saved?.bio ?? user?.bio ?? "",
            yearsTeaching: saved?.yearsTeaching ?? 0,
            topics: saved?.topics ?? [],
            levelsTaught: saved?.levelsTaught ?? [],
            lessonUrl: saved?.lessonUrl ?? "",
            // The old video counts only when the admin asked for more. A new application needs a new video.
            videoPath: !teaching && application?.status === "more_information" ? saved?.videoPath ?? null : null,
            agreed: false,
          }}
        />
      )}
    </section>
  );
}
