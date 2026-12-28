import Link from "next/link";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { NewStoryButton, SaveStoryButton } from "@/components/StoryButtons";
import { StoryPlayer } from "@/components/StoryPlayer";
import { LIMITS } from "@/lib/config";
import { fullDateLabel } from "@/lib/dates";
import { ifReady } from "@/lib/new-tables";
import prisma from "@/lib/prisma";
import { requireUserId } from "@/lib/session";
import type { StoryLine } from "@/lib/types";
import { T } from "@/lib/ui-text";

// Making a story may need two tries from Gemini.
export const maxDuration = 60;

// My Story: a short story made only from the learner's own phrases. Nobody else can see it.
export default async function StoryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const userId = await requireUserId();
  const { id } = await searchParams;
  const [phraseCount, stories] = await Promise.all([
    prisma.phrase.count({ where: { userId } }),
    ifReady(() => prisma.story.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50 }), "not-ready" as const),
  ]);
  const all = stories === "not-ready" ? [] : stories;
  const story = all.find((item) => item.id === id) ?? all[0];
  const saved = all.filter((item) => item.saved && item.id !== story?.id);

  return (
    <section className="stack-page">
      <BackLink href="/learn" />
      <h1><Bi label={{ py: "Wǒ de gùshi", en: "My Story" }} /></h1>
      <Bi label={{ py: "Yòng nǐ de duǎnyǔ xiě de gùshi", en: "A little story made only from phrases you saved" }} reportable={false} />

      {stories === "not-ready" ? (
        <div className="card"><Bi label={{ py: "Hěn kuài kāifàng", en: "Stories open soon. Please come back later." }} reportable={false} /></div>
      ) : phraseCount < LIMITS.storyMinPhrases ? (
        <div className="card form-stack">
          <Bi label={{ py: "Xiān bǎocún wǔ gè duǎnyǔ", en: `Save at least ${LIMITS.storyMinPhrases} phrases first. You have ${phraseCount}.` }} reportable={false} />
          <Link href="/phrases" className="button primary"><Bi label={T.myPhrases} reportable={false} /></Link>
        </div>
      ) : !story ? (
        <div className="card form-stack">
          <Bi label={{ py: "Nǐ hái méiyǒu gùshi", en: "No story yet. Mei can make your first one now." }} reportable={false} />
          <NewStoryButton first />
        </div>
      ) : (
        <>
          <div className="card form-stack">
            <StoryPlayer key={story.id} lines={story.lines as unknown as StoryLine[]} />
            <div className="form-actions">
              <SaveStoryButton key={`${story.id}-${story.saved}`} storyId={story.id} saved={story.saved} />
              <NewStoryButton first={false} />
            </div>
          </div>
          {saved.length > 0 && (
            <>
              <h2><Bi label={{ py: "Bǎocún de gùshi", en: "Saved stories" }} /></h2>
              {saved.map((item) => (
                <Link key={item.id} href={`/learn/story?id=${encodeURIComponent(item.id)}`} className="card form-stack">
                  <Bi label={fullDateLabel(item.createdAt)} reportable={false} />
                  <span className="teacher-short-bio">{(item.lines as unknown as StoryLine[])[0]?.english}</span>
                </Link>
              ))}
            </>
          )}
        </>
      )}
    </section>
  );
}
