import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Bi } from "@/components/Bi";
import { TeacherApplicationForm } from "@/components/TeacherApplicationForm";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import "../community.css";

export default async function TeacherApplicationPage() {
  const userId = await requireUserId();
  const [user, application] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    }),
    prisma.teacherApplication.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { status: true },
    }),
  ]);

  /* If the user is already a teacher, treat as approved */
  const status = user?.role === "teacher" ? "approved" : application?.status;

  return (
    <section className="pt-community" aria-labelledby="apply-title">
      {/* Back link */}
      <Link
        href="/community"
        className="pt-lessons-back"
        style={{ marginBottom: "1.25rem" }}
      >
        <ArrowLeft size={16} aria-hidden="true" />
        <Bi
          label={{ py: "Dàjiā de xuéxí shèqū", en: "Community" }}
        />
      </Link>

      {/* Title */}
      <div className="pt-community-heading" style={{ marginBottom: "0.5rem" }}>
        <h1 id="apply-title">
          <Bi
            label={{
              py: "Shēnqǐng chéngwéi lǎoshī",
              en: "Apply to become a teacher",
            }}
            align="start"
          />
        </h1>
      </div>

      {/* Intro description */}
      <div
        className="pt-community-description"
        style={{ marginBottom: "1.25rem" }}
      >
        <Bi
          label={{
            py: "Jiǎnduǎn jièshào nǐ de hànyǔ jīngyàn hé nǐ xiǎng zěnyàng bāngzhù xuéshēng.",
            en: "Briefly describe your Mandarin experience and how you would help learners.",
          }}
          className="pair--small"
        />
      </div>

      {/* Form — wired to applyForTeacherAction */}
      <TeacherApplicationForm initialStatus={status ?? undefined} />
    </section>
  );
}
