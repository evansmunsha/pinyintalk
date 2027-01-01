import { Bi } from "@/components/Bi";
import { KeepChat } from "@/components/KeepChat";
import { MeiChat } from "@/components/MeiChat";
import { SayIt } from "@/components/SayIt";
import { TabRow } from "@/components/TabRow";
import { TalkConversation } from "@/components/TalkConversation";
import { WatchCard } from "@/components/WelcomeVideo";
import { placeVideo } from "@/lib/welcome-videos";
import { englishAfterOf } from "@/lib/english-after";
import prisma from "@/lib/prisma";
import { SAY_IT } from "@/lib/say-it";
import { requireUserId } from "@/lib/session";
import { toTurnDTO } from "@/lib/turns";
import { T } from "@/lib/ui-text";
import { maySeePlans } from "@/lib/subscriptions";
import { meiRemaining } from "@/lib/usage";

// Talk with Mei. The layout is a chat: the list scrolls by itself, and the bar with the microphone or the text box stays at the bottom.
// The styles are under "Chat with Mei" in app/globals.css.
export default async function MeiPage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string; mode?: string; tab?: string }>;
}) {
  const userId = await requireUserId();
  const { c, mode, tab } = await searchParams;

  const [englishAfter, remaining, seePlans] = await Promise.all([
    englishAfterOf(userId),
    meiRemaining(userId),
    maySeePlans(userId),
  ]);

  const saying = tab === "sayit";
  const typing = !saying && mode === "type";

  // The short video of the owner, while the person has not hidden it. The tab Type has none.
  const video = typing ? null : await placeVideo(userId, saying ? "sayit" : "mei");
  const tip = video && <WatchCard video={video} />;

  // Load an existing conversation if one is requested.
  const conversation = c
    ? await prisma.conversation.findFirst({
        where: { id: c, userId },
        include: { turns: { orderBy: { createdAt: "asc" } } },
      })
    : null;

  // Tab hrefs preserve the conversation id when switching modes.
  const talkHref = conversation ? `/mei?c=${conversation.id}` : "/mei";
  const typeHref = conversation
    ? `/mei?mode=type&c=${conversation.id}`
    : "/mei?mode=type";
  const sayHref = conversation ? `/mei?tab=sayit&c=${conversation.id}` : "/mei?tab=sayit";

  // The title and the tabs, Talk, Type and Say it. The chat puts them in one slim row with New conversation.
  const head = (
    <>
      <h1 id="mei-title" aria-label="Talk with Mei"><Bi label={{ py: "Mei", en: "" }} align="start" reportable={false} /></h1>
      <TabRow label="Conversation mode" active={saying ? "sayit" : typing ? "type" : "talk"} tabs={[{ key: "talk", label: T.talkMode, href: talkHref }, { key: "type", label: T.typeMode, href: typeHref }, { key: "sayit", label: SAY_IT, href: sayHref }]} />
    </>
  );

  return (
    <section className="chat-page" aria-labelledby="mei-title">

      {/* Conversation area — real actions wired inside each component */}
      {saying ? <SayIt head={head} tip={tip} englishAfter={englishAfter} /> : typing ? (
        <KeepChat key="type" id={conversation?.id ?? null}><MeiChat
          head={head}
          initialTurns={
            conversation ? conversation.turns.map(toTurnDTO) : []
          }
          initialConversationId={conversation?.id ?? null}
          remainingStart={remaining}
          seePlans={seePlans}
          englishAfter={englishAfter}
        /></KeepChat>
      ) : (
        <KeepChat key="talk" id={conversation?.id ?? null}><TalkConversation
          head={head}
          tip={tip}
          initialTurns={
            conversation ? conversation.turns.map(toTurnDTO) : []
          }
          initialConversationId={conversation?.id ?? null}
          remainingStart={remaining}
          seePlans={seePlans}
          englishAfter={englishAfter}
        /></KeepChat>
      )}
    </section>
  );
}
