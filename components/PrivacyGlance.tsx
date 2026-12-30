import Link from "next/link";
import { Bi } from "@/components/Bi";
import type { Visibility } from "@/lib/profile-visibility";
import type { Label } from "@/lib/ui-text";

// "Privacy at a glance" at the top of Settings: what other people see now, from the real choices of this person.
// It changes nothing itself. Each line has one link to the place where the choice is.

const WHO: Record<Visibility, Label> = {
  everyone: { py: "Suǒyǒu dēnglù de rén", en: "Everybody who is signed in" },
  followers: { py: "Zhǐyǒu nǐ jiēshòu de guānzhùzhě", en: "Only followers you accepted" },
  following: { py: "Zhǐyǒu nǐ guānzhù de rén", en: "Only people you follow" },
  nobody: { py: "Zhǐyǒu nǐ", en: "Only you" },
};

const CHANGE = { py: "Gǎi", en: "Change" };

export function PrivacyGlance({ visibility, hidePicture, invites, alwaysPublic }: { visibility: Visibility; hidePicture: boolean; /** People who follow may send a chat invitation. */ invites: boolean; /** Teachers and the admin. */ alwaysPublic: boolean }) {
  const letter = visibility !== "everyone" && hidePicture;
  const rows: Array<{ what: Label; now: Label; href: string; link?: Label }> = [
    { what: { py: "Nǐ de zīliào", en: "Your profile" }, now: alwaysPublic ? { py: "Suǒyǒu dēnglù de rén. Lǎoshī de zīliào yízhí gōngkāi", en: "Everybody who is signed in. The profile of a teacher or the admin is always public." } : WHO[visibility], href: "/me/settings/people#private" },
    { what: { py: "Nǐ de zhàopiàn", en: "Your picture" }, now: letter ? { py: "Guānzhù nǐ de rén. Biérén kàndào yí gè zìmǔ", en: "People who follow you. Others see a letter." } : WHO.everyone, href: "/me/settings/people#private" },
    { what: { py: "Gèrén jièshào", en: "Your About text" }, now: visibility === "everyone" ? WHO.everyone : { py: "Hé nǐ de zīliào yíyàng", en: `The same as your profile: ${WHO[visibility].en.toLowerCase()}` }, href: "/me/settings/profile" },
    { what: { py: "Sīrén xiāoxi", en: "Private messages" }, now: invites ? { py: "Guānzhù nǐ de rén kěyǐ yāoqǐng nǐ, nǐ jiēshòu yǐhòu cái néng xiě", en: "Followers can invite you. They can write only after you accept." } : { py: "Méiyǒu rén kěyǐ yāoqǐng nǐ", en: "Nobody can send you a new invitation." }, href: "/me/settings/people#invite" },
    { what: { py: "Nǐ zuò de shì", en: "Your activity" }, now: { py: "Shèqū de tiězi hé huífù, dàjiā dōu kàndào. Liànxí hé Mei liáotiān, zhǐyǒu nǐ kàndào", en: "Posts and replies in Community: everybody who is signed in. Practice, Mei talks and History: only you." }, href: "/history", link: { py: "Kàn", en: "See" } },
  ];
  return (
    <section className="card form-stack" aria-labelledby="glance-title">
      <h2 id="glance-title"><Bi label={{ py: "Yǐnsī: shéi kàndào shénme", en: "Privacy at a glance" }} reportable={false} /></h2>
      <ul className="glance">
        {rows.map((row) => (
          <li key={row.what.en}>
            <div className="glance-words"><strong><Bi label={row.what} reportable={false} /></strong><Bi label={row.now} reportable={false} /></div>
            <Link href={row.href} className="glance-link" aria-label={`${(row.link ?? CHANGE).en}: ${row.what.en}`}><Bi label={row.link ?? CHANGE} align="center" reportable={false} /></Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
