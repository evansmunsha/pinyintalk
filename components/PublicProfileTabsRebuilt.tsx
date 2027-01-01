"use client";

import Link from "next/link";
import { useState } from "react";
import { FileText, HeartHandshake } from "lucide-react";
import { AudioClip } from "@/components/AudioClip";
import { Bi } from "@/components/Bi";
import { LinkedText } from "@/components/LinkedText";
import { FollowWords } from "@/components/FollowWords";
import { Pair } from "@/components/pair";
import { PinyinText } from "@/components/PinyinText";
import { JoinGroupButton } from "@/components/JoinGroupButton";
import { PostMenu } from "@/components/PostMenu";
import { TabRow } from "@/components/TabRow";
import { VideoCard } from "@/components/VideoCard";
import { splitLinks } from "@/lib/links";
import type { PersonKind } from "@/lib/person-kind";
import type { VideoCardItem } from "@/lib/teaching-video-rules";
import { PROFILE, type Label } from "@/lib/ui-text";

export type PublicProfilePost = {
  id: string;
  authorName: string;
  text: string;
  meaning: string | null;
  /** The topic tag, or null for no tag. See lib/post-topic.ts. */
  topic: Label | null;
  /** True when the writer may share links. */
  links: boolean;
  createdAt: string;
  dateLabel: { py: string; en: string };
  audioSrc: string | null;
  contentType: "question" | "response";
  contentId: string;
  questionId: string;
  replyCount: number | null;
  feedbackCount: number | null;
  /** "3 people answered you". Filled in only when the owner looks at their own profile. */
  help: Label | null;
};

export type PublicProfileGroup = {
  id: string;
  name: string;
  description: string;
  role: "owner" | "member";
  /** True when the person who looks at the page is in this group already. */
  joined: boolean;
  /** True when the person who looks at the page made this group. */
  mine: boolean;
};

type Part = "videos" | "posts" | "groups";

// The Videos, Posts and Groups tabs on a public profile. Only the parts that have something are shown.
// Voice notes and voice replies are between the posts.
export function PublicProfileTabsRebuilt({
  posts,
  groups,
  videos,
  owner,
  kind,
  blocked,
}: {
  posts: PublicProfilePost[];
  groups: PublicProfileGroup[];
  videos: VideoCardItem[];
  owner: boolean;
  /** Gives the colour of the border and glow. */
  kind: PersonKind;
  /** A block between the viewer and this person. */
  blocked: boolean;
}) {
  const all: { key: Part; label: Label; filled: boolean }[] = [
    { key: "videos", label: { py: "Shìpín", en: "Videos" }, filled: videos.length > 0 },
    { key: "posts", label: PROFILE.posts, filled: posts.length > 0 },
    { key: "groups", label: { py: "Xiǎozǔ", en: "Groups" }, filled: groups.length > 0 },
  ];
  const tabs = all.filter((tab) => tab.filled);
  const [chosen, setChosen] = useState<Part | null>(null);
  const active = tabs.find((tab) => tab.key === chosen)?.key ?? tabs[0]?.key;

  if (!active) {
    return (
      <div className="profile-rebuild__empty">
        <span className="profile-rebuild__empty-icon"><FileText size={22} aria-hidden="true" /></span>
        <Bi label={PROFILE.noPosts} />
      </div>
    );
  }

  return (
    <section className="profile-rebuild__activity">
      <TabRow label={PROFILE.profileTabs.en} tabs={tabs} active={active} panelId="profile-rebuilt-tab" onChoose={(key) => setChosen(key as Part)} />
      <div id="profile-rebuilt-tab" role="tabpanel" aria-labelledby={`profile-rebuilt-tab-${active}`} tabIndex={0} className="profile-rebuild__tab-panel">
        {active === "videos" && <div className="video-grid">{videos.map((video) => <VideoCard key={video.id} video={video} preview />)}</div>}
        {active === "posts" && (
          <div className="profile-rebuild__post-list">
            {posts.map((post) => <PostCard key={post.id} post={post} owner={owner} kind={kind} blocked={blocked} />)}
          </div>
        )}
        {active === "groups" && (
          <div className="profile-rebuild__group-list">
            {groups.map((group) => (
              <article key={group.id} className="profile-rebuild__card profile-rebuild__group">
                <div className="profile-rebuild__group-info">
                  <h3 className="profile-rebuild__group-name">{group.name}</h3>
                  <p className="profile-rebuild__group-description"><PinyinText text={group.description} /></p>
                  <Bi label={group.role === "owner" ? PROFILE.ownedGroup : PROFILE.memberGroup} align="start" />
                </div>
                <div className="form-actions">
                  <Link href={`/community/groups/${encodeURIComponent(group.id)}`} className="button"><Bi label={PROFILE.viewGroup} /></Link>
                  {!blocked && <JoinGroupButton groupId={group.id} isMember={group.joined} isOwner={group.mine} />}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

// One post or voice reply on a profile.
function PostCard({ post, owner, kind, blocked }: { post: PublicProfilePost; owner: boolean; kind: PersonKind; blocked: boolean }) {
  return (
    <article id={`profile-post-${post.contentId}`} className="profile-rebuild__card profile-rebuild__post kind-glow" data-kind={kind}>
      <div className="profile-rebuild__post-head">
        <div className="profile-rebuild__post-byline">
          <span className="profile-rebuild__post-author">{post.authorName}</span>
          {post.topic && (
            <span className="topic-line">
              <Bi label={post.topic} reportable={false} />
            </span>
          )}
          <time className="profile-rebuild__post-date" dateTime={post.createdAt}>
            <Bi label={post.dateLabel} align="start" />
          </time>
        </div>
        <PostMenu
          contentType={post.contentType}
          contentId={post.contentId}
          questionId={post.questionId}
          text={post.text}
          meaning={post.meaning}
          owner={owner}
          blocked={blocked}
        />
      </div>
      {post.text && (
        <div className="profile-rebuild__post-copy">
          {post.links && [post.text, post.meaning ?? ""].some((words) => splitLinks(words).some((part) => part.href)) ? (
            <>
              <p><LinkedText text={post.text} links /></p>
              {post.meaning && <p><LinkedText text={post.meaning} links /></p>}
            </>
          ) : (
            <FollowWords id={`profile:${post.contentId}`}>
              <Pair
                py={post.text}
                en={post.meaning ?? ""}
                align="start"
                reportable={!blocked}
                reportTarget={{ type: "post_owner", targetId: post.contentId }}
                words={Boolean(post.audioSrc)}
              />
            </FollowWords>
          )}
        </div>
      )}
      {post.audioSrc && (
        <AudioClip
          src={post.audioSrc}
          follow={`profile:${post.contentId}`}
          label={PROFILE.playVoice}
          pauseLabel={PROFILE.pauseVoice}
          showDuration
          reportable
        />
      )}
      {post.help && <p className="post-help"><HeartHandshake size={18} aria-hidden="true" /><Bi label={post.help} reportable={false} /></p>}
      <div className="profile-rebuild__post-footer">
        <Link href={`/community/posts/${post.questionId}`} prefetch={false} className="form-link"><Bi label={{ py: "Dǎkāi tiězi", en: "Open post" }} reportable={false} /></Link>
        {post.replyCount !== null && <Bi label={PROFILE.replies(post.replyCount)} align="start" />}
        {post.audioSrc && post.feedbackCount !== null && <Bi label={PROFILE.feedback(post.feedbackCount)} align="start" />}
      </div>
    </article>
  );
}
