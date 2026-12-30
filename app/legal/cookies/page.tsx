import type { Metadata } from "next";
import { Bi } from "@/components/Bi";

export const metadata: Metadata = {
  title: "Cookie notice",
  description: "The few cookies and phone storage Pinyin Talk uses, and what each one is for.",
  alternates: { canonical: "/legal/cookies" },
};

// The cookie notice. A draft until a lawyer has read it.
export default function CookiesPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8 text-stone-700">
      <header className="mb-6">
        <h1 className="text-page font-bold text-teal-700"><Bi label={{ py: "Qiǎokè shēngmíng", en: "Cookie notice" }} /></h1>
        <p className="mt-3 text-help text-stone-500"><Bi label={{ py: "Zhè shì cǎogǎo, xūyào lǜshī shěnchá", en: "This is a draft and should be reviewed by a lawyer before real users" }} /></p>
      </header>

      <section className="space-y-4 rounded-lg bg-white p-5 shadow-sm">
        <h2 className="text-section font-semibold text-stone-800"><Bi label={{ py: "Shǐyòng nǎxiē Cookie", en: "What cookies are used" }} /></h2>
        <p>Pinyin Talk may use cookies or browser storage to keep the app signed in, remember settings, and support the app&apos;s small session features. If the app uses cookies, they are limited to user experience and security needs.</p>
        <p>For times without internet, your phone keeps a copy of our public pages only: the first page, About, the tone guide, the legal pages and the icons. Your own pages and messages are never kept. The copies are cleared when you sign out.</p>
      </section>

      <section className="mt-6 space-y-4 rounded-lg bg-white p-5 shadow-sm">
        <h2 className="text-section font-semibold text-stone-800"><Bi label={{ py: "Wèishénme shǐyòng", en: "Why they are used" }} /></h2>
        <p>Cookies help with login sessions, remembering language preferences, and keeping the app stable on mobile devices. We do not use cookies for advertising or unrelated tracking.</p>
        <div><Bi label={{ py: "Yìngyòng zhǐ jìlù fǎngwèn cìshù, bú yòng Cookie, yě bù jì míngzi", en: "The app counts visits without cookies and without names." }} /></div>
      </section>
    </main>
  );
}
