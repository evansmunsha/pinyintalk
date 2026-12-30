import type { Metadata } from "next";
import { Bi } from "@/components/Bi";

export const metadata: Metadata = {
  title: "Community rules",
  description: "How learners and teachers treat each other in the Pinyin Talk community, and what is not allowed.",
  alternates: { canonical: "/legal/community-rules" },
};

// The community rules. A draft until a lawyer has read it.
export default function CommunityRulesPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8 text-stone-700">
      <header className="mb-6">
        <h1 className="text-page font-bold text-teal-700"><Bi label={{ py: "Shèqū guīzé", en: "Community rules" }} /></h1>
        <p className="mt-3 text-help text-stone-500"><Bi label={{ py: "Zhè shì cǎogǎo, xūyào lǜshī shěnchá", en: "This is a draft and should be reviewed by a lawyer before real users" }} /></p>
      </header>

      <section className="space-y-4 rounded-lg bg-white p-5 shadow-sm">
        <h2 className="text-section font-semibold text-stone-800"><Bi label={{ py: "Jīběn guīzé", en: "Basic expectations" }} /></h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Be respectful to other learners and teachers.</li>
          <li>Keep feedback focused on tone, wording, or learning progress.</li>
          <li>Do not spam, post repeated nonsense, or flood the app with repetitive content.</li>
          <li>Only teachers can share web links. Links from learners are not saved.</li>
          <li>Email addresses and phone numbers in posts, replies, groups, profiles, chat invitations and private messages are not saved, to keep everybody safe.</li>
          <li>Do not share private contact details, money requests, passwords, or personal details.</li>
          <li>After a block, both people can still see each other&apos;s posts, but they stop following each other, and they cannot message, reply, like, follow, give voice feedback or send corrections to each other.</li>
        </ul>
      </section>

      <section className="mt-6 space-y-4 rounded-lg bg-white p-5 shadow-sm">
        <h2 className="text-section font-semibold text-stone-800"><Bi label={{ py: "Jǔbào hé guǎnlǐ", en: "Report and moderation" }} /></h2>
        <p>Use the report feature if something feels unsafe, inappropriate, or misleading. Moderators may review the content and take action, including removing entries or restricting access.</p>
      </section>
    </main>
  );
}
