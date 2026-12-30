import type { ReactNode } from "react";
import { AudioClip } from "@/components/AudioClip";
import { BackLink } from "@/components/BackLink";
import { Bi } from "@/components/Bi";
import { Help } from "@/components/Help";
import { PinyinText } from "@/components/PinyinText";
import { PrintButton } from "@/components/PrintButton";
import { fullDateLabel } from "@/lib/dates";
import { rateLimitTake } from "@/lib/db-rate-limit";
import { readMyData } from "@/lib/my-data";
import { requireUserId } from "@/lib/session";
import { COMMUNITY_ROLE_LABELS, type Label } from "@/lib/ui-text";

const day = (date: Date) => fullDateLabel(date).en;

// "My data" as a page that people can read, print or save as a PDF. It has only what the signed in person wrote or saved.
export default async function MyDataPage() {
  const userId = await requireUserId();
  // This reads many tables, so it is limited to 20 times a day.
  const limit = await rateLimitTake(`my-data:${userId}`, 20, 24 * 60 * 60 * 1000);
  const data = limit.allowed ? await readMyData(userId) : null;
  if (!data) {
    return (
      <section className="stack-page">
        <BackLink href="/me/settings/account" />
        <div className="card"><Bi label={{ py: "Nǐ jīntiān kàn le hěn duō cì, míngtiān zài lái", en: "You opened this page many times today. Please come back tomorrow." }} reportable={false} /></div>
      </section>
    );
  }
  const { account, teacherProfile, stories, feedback } = data;

  return (
    <section className="stack-page my-data">
      <div className="no-print"><BackLink href="/me/settings/account" /></div>
      <h1><Bi label={{ py: "Wǒ de shùjù", en: "My data" }} reportable={false} /></h1>
      <p>Pinyin Talk, {day(new Date())}</p>
      <div className="no-print"><PrintButton /></div>

      <Part title={{ py: "Wǒ de zīliào", en: "My profile" }}>
        <dl>
          <Row name="Name">{account.name}{account.pinyinName ? ` (${account.pinyinName})` : ""}</Row>
          <Row name="Email">{account.email}</Row>
          <Row name="Badge">{account.nativeSpeaker && account.role !== "teacher" ? "Native speaker" : COMMUNITY_ROLE_LABELS[account.role]?.en}</Row>
          {account.saidEighteenOrOlder && <Row name="18 or older">You told us so</Row>}
          <Row name="Member since">{day(account.createdAt)}</Row>
          <Row name="Who can see my profile">{{ everyone: "Everyone", followers: "Followers I accept", following: "People I follow", nobody: "Only me" }[data.privacy.whoCanSeeMyProfile]}</Row>
          {account.spokenLanguages.length > 0 && <Row name="Languages">{account.spokenLanguages.join(", ")}</Row>}
          {account.bio && <Row name="About me">{account.bio}</Row>}
          {teacherProfile && <Row name="About me as a teacher">{teacherProfile.bio}</Row>}
          {account.following.length > 0 && <Row name="People I follow">{account.following.map((item) => item.following.name).join(", ")}</Row>}
          {account.groupMemberships.length > 0 && <Row name="My groups">{account.groupMemberships.map((item) => item.group.name).join(", ")}</Row>}
        </dl>
      </Part>

      <Part title={{ py: "Wǒ de duǎnyǔ", en: "My phrases" }} count={account.phrases.length}>
        {account.phrases.map((phrase, index) => <Item key={index}><Bi label={{ py: phrase.pinyin, en: phrase.meaning }} reportable={false} />{phrase.note && <p>{phrase.note}</p>}</Item>)}
      </Part>

      <Part title={{ py: "Wǒ de gùshi", en: "My stories" }} count={stories.length}>
        {stories.map((story, index) => <Item key={index} date={story.createdAt}>{story.lines.map((line, i) => <Bi key={i} label={{ py: line.pinyin ?? "", en: line.english ?? "" }} reportable={false} />)}</Item>)}
      </Part>

      <Part title={{ py: "Wǒ de tiězi hé huífù", en: "My posts and replies" }} count={account.communityQuestions.length + account.teacherResponses.length}>
        {account.communityQuestions.map((post, index) => <Item key={`p${index}`} date={post.createdAt}><Bi label={{ py: post.text, en: post.meaning ?? "" }} reportable={false} /></Item>)}
        {account.teacherResponses.map((reply, index) => <Item key={`r${index}`} date={reply.createdAt} note="Reply">{reply.examplePinyin ? <Bi label={{ py: reply.examplePinyin, en: reply.text }} reportable={false} /> : <p><PinyinText text={reply.text} /></p>}</Item>)}
      </Part>

      <Part title={{ py: "Wǒ de sīxìn", en: "My messages" }} count={account.sentMessages.length} help={{ py: "Zhǐyǒu nǐ xiě de xiāoxi", en: "Only messages you wrote. Messages from other people are not here." }}>
        {account.sentMessages.map((message, index) => <Item key={index} date={message.createdAt} note={`To ${message.recipient.name}`}>{message.text && <p><PinyinText text={message.text} /></p>}{message.voiceMessage && <AudioClip src={message.voiceMessage.address} seconds={message.voiceMessage.seconds ?? undefined} showDuration label={{ py: "Yǔyīn xiāoxi", en: "Voice message" }} />}</Item>)}
      </Part>

      <Part title={{ py: "Wǒ hé Mei de liáotiān", en: "My chats with Mei" }} count={account.conversations.length}>
        {account.conversations.map((chat, index) => (
          <Item key={index} date={chat.createdAt}>
            {chat.turns.map((turn, i) => (
              <div key={i} className="form-stack">
                <div><strong>You</strong><Bi label={{ py: turn.heardPinyin, en: turn.heardEnglish }} reportable={false} /></div>
                <div><strong>Mei</strong><Bi label={{ py: turn.replyPinyin, en: turn.replyEnglish }} reportable={false} /></div>
              </div>
            ))}
          </Item>
        ))}
      </Part>

      {data.saidSentences.length > 0 && (
        <Part title={{ py: "Wǒ shuō de huà", en: "What I said in Say it" }} count={data.saidSentences.length}>
          {data.saidSentences.map((said, index) => <Item key={index} date={said.createdAt}><Bi label={{ py: said.pinyin, en: said.english }} reportable={false} /></Item>)}
        </Part>
      )}

      {data.teachingVideos.length > 0 && (
        <Part title={{ py: "Wǒ de shìpín", en: "My videos" }} count={data.teachingVideos.length}>
          {data.teachingVideos.map((video, index) => <Item key={index} date={video.createdAt}><p><PinyinText text={video.title} /></p>{video.description && <p><PinyinText text={video.description} /></p>}{/* eslint-disable-next-line @next/next/no-img-element -- a private picture, already small */}
            {video.thumbnail && <img src={video.thumbnail} alt="The picture of this video" loading="lazy" className="my-data-picture" />}</Item>)}
        </Part>
      )}

      {data.videoComments.length > 0 && (
        <Part title={{ py: "Wǒ de shìpín pínglùn", en: "My comments on videos" }} count={data.videoComments.length}>
          {data.videoComments.map((comment, index) => <Item key={index} date={comment.createdAt} note={comment.video.title}><p><PinyinText text={comment.text} /></p></Item>)}
        </Part>
      )}

      <Part title={{ py: "Wǒ de fǎnkuì", en: "My feedback to Pinyin Talk" }} count={feedback.length}>
        {feedback.map((item, index) => <Item key={index} date={item.createdAt}><p><PinyinText text={item.text} /></p></Item>)}
      </Part>
    </section>
  );
}

// One part of the page with its heading. An empty part says so.
function Part({ title, count, help, children }: { title: Label; count?: number; help?: Label; children: ReactNode }) {
  return (
    <section className="card form-stack">
      <h2><Bi label={count === undefined ? title : { py: title.py, en: `${title.en} (${count})` }} reportable={false} /></h2>
      {help && <Help label={help} />}
      {count === 0 ? <Bi label={{ py: "Zhèlǐ hái méiyǒu", en: "Nothing here yet" }} reportable={false} /> : children}
    </section>
  );
}

function Row({ name, children }: { name: string; children: ReactNode }) {
  return <div className="my-data-row"><dt>{name}</dt><dd>{children}</dd></div>;
}

function Item({ date, note, children }: { date?: Date; note?: string; children: ReactNode }) {
  return (
    <div className="my-data-item">
      {(date || note) && <p className="form-help">{[note, date && day(date)].filter(Boolean).join(", ")}</p>}
      {children}
    </div>
  );
}
