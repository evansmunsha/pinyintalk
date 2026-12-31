"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { FileText, Mic, Users } from "lucide-react";
import { AudioClip } from "@/components/AudioClip";
import { Bi } from "@/components/Bi";
import { PinyinText } from "@/components/PinyinText";
import { CommunityPostMenu } from "@/components/CommunityPostMenu";
import styles from "@/app/(app)/people/[id]/profile.module.css";
import { TOPIC_TAGS_ON } from "@/lib/post-topic";
import { COMMUNITY_LEVEL_LABELS, PROFILE } from "@/lib/ui-text";

type PublicPost = {
  id: string;
  authorName: string;
  text: string;
  meaning: string | null;
  level: string | null;
  createdAt: string;
  dateLabel: { py: string; en: string };
  audioSrc: string | null;
  contentType: "question" | "response";
  contentId: string;
  questionId: string;
  replyCount: number | null;
  feedbackCount: number | null;
};

type PublicGroup = {
  id: string;
  name: string;
  description: string;
  role: "owner" | "member";
};

export function PublicProfileTabs({
  posts,
  voicePosts,
  groups,
  owner,
}: {
  posts: PublicPost[];
  voicePosts: PublicPost[];
  groups: PublicGroup[];
  owner: boolean;
}) {
  const [activeTab, setActiveTab] = useState<"posts" | "voice" | "groups">("posts");
  const tabs = [
    { id: "posts" as const, label: PROFILE.posts },
    { id: "voice" as const, label: PROFILE.voice },
    { id: "groups" as const, label: PROFILE.learningGroups },
  ];

  return (
    <section className={styles.tabsSection}>
      <div className={styles.tabs} role="tablist" aria-label={`${PROFILE.profileTabs.py} — ${PROFILE.profileTabs.en}`}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`profile-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls="profile-panel"
            tabIndex={activeTab === tab.id ? 0 : -1}
            className={`${styles.tab} ${activeTab === tab.id ? styles.tabActive : ""}`}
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
                document.getElementById(`profile-tab-${nextTab.id}`)?.focus();
              }
            }}
          >
            <Bi label={tab.label} align="start" />
          </button>
        ))}
      </div>
      <div
        id="profile-panel"
        role="tabpanel"
        aria-labelledby={`profile-tab-${activeTab}`}
        tabIndex={0}
        className={styles.tabPanel}
      >
        {activeTab === "posts" && (
          posts.length ? (
            <div className={styles.postList}>
              {posts.map((post) => <PostCard key={post.id} post={post} owner={owner} />)}
            </div>
          ) : <EmptyState label={PROFILE.noPosts} icon={<FileText size={22} aria-hidden="true" />} />
        )}
        {activeTab === "voice" && (
          voicePosts.length ? (
            <div className={styles.postList}>
              {voicePosts.map((post) => <PostCard key={post.id} post={post} voice owner={owner} />)}
            </div>
          ) : <EmptyState label={PROFILE.noVoice} icon={<Mic size={22} aria-hidden="true" />} />
        )}
        {activeTab === "groups" && (
          groups.length ? (
            <div className={styles.groupList}>
              {groups.map((group) => (
                <article key={group.id} className={`${styles.card} ${styles.groupCard}`}>
                  <div className={styles.groupInfo}>
                    <h2 className={styles.groupName}>{group.name}</h2>
                    <p className={styles.groupDescription}><PinyinText text={group.description} /></p>
                  </div>
                  <Bi label={group.role === "owner" ? PROFILE.ownedGroup : PROFILE.memberGroup} align="start" />
                  <Link href={`/community/groups/${encodeURIComponent(group.id)}`} className={styles.groupLink}>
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

function PostCard({ post, voice = false, owner }: { post: PublicPost; voice?: boolean; owner: boolean }) {
  return (
    <article id={`profile-post-${post.contentId}`} className={`${styles.card} ${styles.postCard}`}>
      <div className={styles.postMeta}>
        <div className={styles.postByline}>
          <div className={styles.postAuthor}>
            <span className={styles.postAuthorName}>{post.authorName}</span>
            {TOPIC_TAGS_ON && post.level && <span className={styles.levelLabel}><Bi label={COMMUNITY_LEVEL_LABELS[post.level] ?? PROFILE.otherLevel} /></span>}
          </div>
          <time className={styles.postTime} dateTime={post.createdAt}>
            <Bi label={post.dateLabel} align="end" />
          </time>
        </div>
        <CommunityPostMenu
          contentType={post.contentType}
          contentId={post.contentId}
          questionId={post.questionId}
          text={post.text}
          meaning={post.meaning}
          owner={owner}
        />
      </div>
      {post.text && (
        <div className={styles.postText}>
          <Bi
            label={{ py: post.text, en: post.meaning ?? "" }}
            align="start"
            reportTarget={{ type: "post_owner", targetId: post.contentId }}
          />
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
      <div className={styles.postFooter}>
        {post.replyCount !== null && <Bi label={PROFILE.replies(post.replyCount)} align="start" />}
        {voice && post.feedbackCount !== null && <Bi label={PROFILE.feedback(post.feedbackCount)} align="start" />}
      </div>
    </article>
  );
}

function EmptyState({ label, icon }: { label: { py: string; en: string }; icon: ReactNode }) {
  return (
    <div className={styles.emptyState}>
      <span className={styles.emptyIcon}>{icon}</span>
      <Bi label={label} />
    </div>
  );
}
