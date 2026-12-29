import Link from "next/link";
import { Bi } from "@/components/Bi";
import { ClosableCard } from "@/components/ClosableCard";

// A welcome for a new teacher: what they can do now. It shows on Home and on the Teaching profile page,
// until the person taps the X or saves a Teaching profile once. After that it never comes back.
export function TeacherWelcome({ canPublish }: { /** True when the teaching profile is not public yet. */ canPublish: boolean }) {
  return (
    <ClosableCard card="teacher-welcome" className="card form-stack welcome-card" label="Welcome, teacher">
      <h2><Bi label={{ py: "Huānyíng nǐ, lǎoshī!", en: "Welcome, teacher!" }} reportable={false} /></h2>
      <ul className="form-tips">
        <li><Bi label={{ py: "Nǐ kěyǐ huídá xuéshēng de wèntí", en: "You can answer learners' questions" }} reportable={false} /></li>
        <li><Bi label={{ py: "Nǐ kěyǐ fēnxiǎng liànjiē", en: "You can share links" }} reportable={false} /></li>
        <li><Bi label={{ py: "Nǐ kěyǐ fàng nǐ de kèchéng liànjiē", en: "You can show a link to your lessons" }} reportable={false} /></li>
        <li><Bi label={{ py: "Xuéshēng kěyǐ zài “Zhǎo lǎoshī” lǐ zhǎodào nǐ", en: "Learners find you in Find a teacher" }} reportable={false} /></li>
      </ul>
      {canPublish && <Link href="/me/settings/teaching" className="button primary"><Bi label={{ py: "Tiánxiě jiāoxué zīliào", en: "Fill in my Teaching profile" }} reportable={false} /></Link>}
    </ClosableCard>
  );
}
