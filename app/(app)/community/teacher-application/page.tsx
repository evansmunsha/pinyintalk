import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { TeacherProfileForm } from "@/components/TeacherProfileForm";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import { readLanguages, REAPPLY_DAYS } from "@/lib/teacher-options";
import { videoToken } from "@/lib/video";
import "../community.css";

// Apply to become a teacher, see the answer, or change a teaching profile.
export default async function TeacherApplicationPage() {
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

  let notice: { py: string; en: string } | null = null;
  if (!teaching && application?.status === "pending") notice = { py: "Zhèngzài shěnchá", en: "Your application is being checked. The answer will appear in your notifications." };
  else if (!teaching && application?.status === "rejected") notice = { py: "Méiyǒu tōngguò", en: mustWait ? `Your application was not approved. You can apply again after ${reapplyAt!.toLocaleDateString("en", { day: "numeric", month: "long" })}. Your answers are saved.` : "Your last application was not approved. You can change your answers and apply again." };
  else if (!teaching && application?.status === "more_information") notice = { py: "Xūyào gèng duō xìnxī", en: "The admin needs a little more information. Change your answers and send them again." };
  else if (profile === "not-ready") notice = { py: "Hěn kuài kāifàng", en: "Teacher applications open soon. Please come back later." };
  else if (saved?.pendingCountry) notice = { py: "Xīn xìnxī zhèngzài shěnchá", en: "Your new country is being checked. Learners still see the old one." };
  const showForm = profile !== "not-ready" && (teaching || (application?.status !== "pending" && !mustWait));

  return (
    <section className="pt-community stack-page" aria-labelledby="apply-title">
      <BackLink href="/community" />
      <h1 id="apply-title">
        <Bi label={teaching ? { py: "Wǒ de jiāoxué zīliào", en: "My teaching profile" } : { py: "Shēnqǐng chéngwéi lǎoshī", en: "Apply to become a teacher" }} />
      </h1>
      {notice && (
        <div className="card form-stack">
          <Bi label={notice} reportable={false} />
          {!teaching && application?.reviewMessage && application.status !== "pending" && <p className="app-quote">{application.reviewMessage}</p>}
        </div>
      )}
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
            languages: saved ? readLanguages(saved.languages) : [{ name: "Mandarin", level: user?.nativeSpeaker ? "native" : "fluent" }],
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
