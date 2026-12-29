"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { FileText, Hash, HeartHandshake, Mic, Users, Video } from "lucide-react";
import { AudioClip } from "@/components/AudioClip";
import { Bi } from "@/components/Bi";
import { LinkedText } from "@/components/LinkedText";
import { PinyinText } from "@/components/PinyinText";
import { PostMenu } from "@/components/PostMenu";
import { VideoCard, type VideoCardItem } from "@/components/VideoCard";
import { splitLinks } from "@/lib/links";
import type { PersonKind } from "@/lib/person-kind";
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
};

// The Posts, Videos, Voice and Groups tabs on a public profile.
export function PublicProfileTabsRebuilt({
  posts,
  voicePosts,
  groups,
  videos,
  owner,
  kind,
  blocked,
}: {
  posts: PublicProfilePost[];
  voicePosts: PublicProfilePost[];
  groups: PublicProfileGroup[];
  /** The teaching videos, or null when this person cannot have any. Then there is no Videos tab. */
  videos: VideoCardItem[] | null;
  owner: boolean;
  /** Gives the colour of the border and glow. */
  kind: PersonKind;
  /** A block between the viewer and this person. */
  blocked: boolean;
}) {
  const [activeTab, setActiveTab] = useState<"posts" | "videos" | "voice" | "groups">("posts");
  const tabs = [
    { id: "posts" as const, label: PROFILE.posts, icon: <FileText size={16} aria-hidden="true" /> },
    ...(videos ? [{ id: "videos" as const, label: { py: "Shìpín", en: "Videos" }, icon: <Video size={16} aria-hidden="true" /> }] : []),
    { id: "voice" as const, label: PROFILE.voice, icon: <Mic size={16} aria-hidden="true" /> },
    { id: "groups" as const, label: PROFILE.learningGroups, icon: <Users size={16} aria-hidden="true" /> },
  ];

  return (
    <section className="profile-rebuild__activity">
      <div className="tab-row profile-tabs" role="tablist" aria-label={`${PROFILE.profileTabs.py} — ${PROFILE.profileTabs.en}`}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`profile-rebuilt-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls="profile-rebuilt-panel"
            tabIndex={activeTab === tab.id ? 0 : -1}
            className="button"
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(event) => {
              const index = tabs.findIndex((item) => item.id === tab.id);
              let nextIndex = index;
              if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
              else if (event.key === "ArrowLeft") nextIndex = (index + tabs.length - 1) % tabs.length;
              else if (event.key === "Home") nextIndex = 0;
              else if (event.key === "End") nextIndex = tabs.length - 1;
              if (nextIndex !== index) {
                event.preventDefault();
                const nextTab = tabs[nextIndex];
                setActiveTab(nextTab.id);
                document.getElementById(`profile-rebuilt-tab-${nextTab.id}`)?.focus();
              }
            }}
          >
            {tab.icon}
            <Bi label={tab.label} />
          </button>
        ))}
      </div>
      <div
        id="profile-rebuilt-panel"
        role="tabpanel"
        aria-labelledby={`profile-rebuilt-tab-${activeTab}`}
        tabIndex={0}
        className="profile-rebuild__tab-panel"
      >
        {activeTab === "posts" && (
          posts.length ? (
            <div className="profile-rebuild__post-list">
              {posts.map((post) => <PostCard key={post.id} post={post} owner={owner} kind={kind} blocked={blocked} />)}
            </div>
          ) : <EmptyState label={PROFILE.noPosts} icon={<FileText size={22} aria-hidden="true" />} />
        )}
        {activeTab === "videos" && videos && (
          videos.length ? (
            <div className="profile-rebuild__post-list">
              {videos.map((video) => <VideoCard key={video.id} video={video} />)}
            </div>
          ) : <EmptyState label={{ py: "Hái méiyǒu shìpín", en: "No videos yet" }} icon={<Video size={22} aria-hidden="true" />} />
        )}
        {activeTab === "voice" && (
          voicePosts.length ? (
            <div className="profile-rebuild__post-list">
              {voicePosts.map((post) => <PostCard key={post.id} post={post} voice owner={owner} kind={kind} blocked={blocked} />)}
            </div>
          ) : <EmptyState label={PROFILE.noVoice} icon={<Mic size={22} aria-hidden="true" />} />
        )}
        {activeTab === "groups" && (
          groups.length ? (
            <div className="profile-rebuild__group-list">
              {groups.map((group) => (
                <article key={group.id} className="profile-rebuild__card profile-rebuild__group">
                  <div className="profile-rebuild__group-info">
                    <h2 className="profile-rebuild__group-name">{group.name}</h2>
                    <p className="profile-rebuild__group-description"><PinyinText text={group.description} /></p>
                  </div>
                  <Bi label={group.role === "owner" ? PROFILE.ownedGroup : PROFILE.memberGroup} align="start" />
                  <Link href={`/community/groups/${encodeURIComponent(group.id)}`} className="profile-rebuild__group-link">
                    <Bi label={PROFILE.viewGroup} />
                  </Link>
                </article>
              ))}
            </div>
          ) : <EmptyState label={PROFILE.noGroups} icon={<Users size={22} aria-hidden="true" />} />
        )}
      </div>
    </section>
  );
}

// One post or voice reply on a profile.
function PostCard({ post, voice = false, owner, kind, blocked }: { post: PublicProfilePost; voice?: boolean; owner: boolean; kind: PersonKind; blocked: boolean }) {
  return (
    <article id={`profile-post-${post.contentId}`} className="profile-rebuild__card profile-rebuild__post kind-glow" data-kind={kind}>
      <div className="profile-rebuild__post-head">
        <div className="profile-rebuild__post-byline">
          <span className="profile-rebuild__post-author">{post.authorName}</span>
          {post.topic && (
            <span className="post-topic">
              <Hash size={14} aria-label="Topic" />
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
            <Bi
              label={{ py: post.text, en: post.meaning ?? "" }}
              align="start"
              reportable={!blocked}
              reportTarget={{ type: "post_owner", targetId: post.contentId }}
            />
          )}
        </div>
      )}
      {post.audioSrc && (
        <AudioClip
          src={post.audioSrc}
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
        {voice && post.feedbackCount !== null && <Bi label={PROFILE.feedback(post.feedbackCount)} align="start" />}
      </div>
    </article>
  );
}

// Shown when a tab has nothing in it.
function EmptyState({ label, icon }: { label: { py: string; en: string }; icon: ReactNode }) {
  return (
    <div className="profile-rebuild__empty">
      <span className="profile-rebuild__empty-icon">{icon}</span>
      <Bi label={label} />
    </div>
  );
}
