import type { Metadata } from "next";
import { Bi } from "@/components/Bi";
import { UNDER_AGE_DAYS } from "@/lib/config";
import { ContactEmail } from "@/components/ContactEmail";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What Pinyin Talk saves about you, who can see it, and how to download or delete it.",
  alternates: { canonical: "/legal/privacy" },
};

// The privacy policy. A draft until a lawyer has read it.
export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8 text-stone-700">
      <header className="mb-6">
        <h1 className="text-page font-bold text-teal-700"><Bi label={{ py: "Yǐnsī zhèngcè", en: "Privacy policy" }} /></h1>
        <p className="mt-3 text-help text-stone-500"><Bi label={{ py: "Zhè shì cǎogǎo, xūyào lǜshī shěnchá", en: "This is a draft and should be reviewed by a lawyer before real users" }} /></p>
      </header>

      <section className="space-y-4 rounded-lg bg-white p-5 shadow-sm">
        <h2 className="text-section font-semibold text-stone-800"><Bi label={{ py: "Gàishù", en: "Overview" }} /></h2>
        <p>Pinyin Talk stores the data needed to run the app: account details, profile information, phrases, voice recordings, AI chat history, community posts, private chat messages, reports, and admin review data.</p>
        <p>We use a database for app records, cloud storage for files such as profile images and saved voice clips, and the Google Gemini API for chat and speech features. This page describes the current draft behavior and is not legal advice.</p>
        <p>Pinyin Talk is for people aged 18 and older. If a person tells us that they are under 18, or writes it clearly in their profile, the account is locked. After {UNDER_AGE_DAYS} days the account is removed. We save only the day of the lock and the reason, never an age.</p>
      </section>

      <section className="mt-6 space-y-4 rounded-lg bg-white p-5 shadow-sm">
        <h2 className="text-section font-semibold text-stone-800"><Bi label={{ py: "Wǒmen shōují de shùjù", en: "Data we collect" }} /></h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Account data: name, email, password hash, sign-in metadata, and the day you told us that you are 18 or older. We never save your age or your birthday.</li>
          <li>Profile data: profile picture, role, native speaker flag, and settings such as English-after-Chinese preferences.</li>
          <li>Learning data: phrases, review records, lesson progress, and saved conversation history.</li>
          <li>Voice data: voice recordings, generated audio clips, and transcripts used for speech recognition or playback.</li>
          <li>Say it: we save only the words and their meaning in your History, never the recording, and you can delete them there. Your browser listens for us, so its maker (for example Google or Apple) may receive the sound.</li>
          <li>Community data: posts, replies, reports, likes, follows and follow requests, teacher applications with country, notifications, group data, and moderation actions. Only the person who wrote or posted something can see who liked it. Other people see only the number.</li>
          <li>Teacher application videos: a private video from people who apply to teach. Only the admin can watch it, to check the application. It is never shown to other users, and the admin can delete it after the decision.</li>
          <li>Native speaker proof: one short voice note from people who ask for the Native speaker badge. Only the admin can hear it.</li>
          <li>Feedback: the messages you send with the Send feedback button. A kind word is shown on our first page and About page with the name you choose (or your first name) only when you tick the box and the admin chooses it.</li>
          <li>Private chat data: one-to-one messages, invitations, blocks, and safety notice logs.</li>
        </ul>
      </section>

      <section className="mt-6 space-y-4 rounded-lg bg-white p-5 shadow-sm">
        <h2 className="text-section font-semibold text-stone-800"><Bi label={{ py: "Shùjù cúnchǔ dìdiǎn", en: "Where data is stored" }} /></h2>
        <p>Data is stored in the app database and cloud object storage. The app may also send relevant content to external AI services for speech recognition, text generation, or voice output. Hosting and storage providers may process the data as part of operating the service.</p>
      </section>

      <section className="mt-6 space-y-4 rounded-lg bg-white p-5 shadow-sm">
        <h2 className="text-section font-semibold text-stone-800"><Bi label={{ py: "Dì-sān fāng fúwù", en: "Third-party services" }} /></h2>
        <p>Google Gemini is used for chat, stories, speech recognition, and text-to-speech features. Resend is used to send account emails. The database and storage provider process account, learning, community, and media data. Hosting may also log technical details needed to keep the service running.</p>
        <div><Bi label={{ py: "Yìngyòng zhǐ jìlù fǎngwèn cìshù, bú yòng Cookie, yě bù jì míngzi", en: "The app counts visits without cookies and without names." }} /></div>
      </section>

      <section className="mt-6 space-y-4 rounded-lg bg-white p-5 shadow-sm">
        <h2 className="text-section font-semibold text-stone-800"><Bi label={{ py: "Bǎoliú shíjiān", en: "Retention" }} /></h2>
        <p>Retention periods depend on the type of data. We keep account and learning records as long as the account remains active or as needed to provide the service. Messages, reports, and moderation records may be kept to support safety and dispute handling.</p>
      </section>

      <section className="mt-6 space-y-4 rounded-lg bg-white p-5 shadow-sm">
        <h2 className="text-section font-semibold text-stone-800"><Bi label={{ py: "Nǐ de xuǎnzé", en: "Your choices" }} /></h2>
        <p>You can choose who sees your profile: open Me, Settings, People and privacy. There you choose who sees your full profile: everyone, followers you accept, people you follow, or only you. The admin can always see it. Other people see your name, your badge and, if you allow it, your picture. Your posts in the Community stay visible.</p>
        <p>You can download your data and delete your account at any time in the app: open Me, Settings, then My data. Deleting your account removes your profile, phrases, chats, recordings, pictures, videos, posts, replies, messages and feedback. Kind words leave the first page too. You can also contact us by email.</p>
      </section>

      <section className="mt-6 space-y-4 rounded-lg bg-white p-5 shadow-sm">
        <h2 className="text-section font-semibold text-stone-800"><Bi label={{ py: "Liánxì", en: "Contact" }} /></h2>
        <p>Email: <ContactEmail /></p>
        <p>Created by Evans Munsha, the creator of Pinyin Talk. This is a draft page and should be reviewed by a lawyer before real users arrive.</p>
      </section>
    </main>
  );
}
