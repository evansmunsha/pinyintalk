"use client";

import Link from "next/link";
import { useState } from "react";
import { AudioClip } from "@/components/AudioClip";
import { Bi } from "@/components/Bi";
import { CommunityQuestionReport } from "@/components/CommunityQuestionReport";
import { Pinyin } from "@/components/Pinyin";
import styles from "@/app/(app)/people/[id]/profile.module.css";
import { COMMUNITY_LEVEL_LABELS, PROFILE } from "@/lib/ui-text";

type PublicPost = {
  id: string;
  authorName: string;
  text: string;
  meaning: string | null;
  level: string | null;
  createdAt: string;
  dateLabel: string;
  audioSrc: string | null;
  reportQuestionId: string | null;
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
}: {
  posts: PublicPost[];
  voicePosts: PublicPost[];
  groups: PublicGroup[];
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
            <Bi label={tab.label} reportable={false} />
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
              {posts.map((post) => <PostCard key={post.id} post={post} />)}
            </div>
          ) : <EmptyState label={PROFILE.noPosts} icon="▤" />
        )}
        {activeTab === "voice" && (
          voicePosts.length ? (
            <div className={styles.postList}>
              {voicePosts.map((post) => <PostCard key={post.id} post={post} voice />)}
            </div>
          ) : <EmptyState label={PROFILE.noVoice} icon="♪" />
        )}
        {activeTab === "groups" && (
          groups.length ? (
            <div className={styles.groupList}>
              {groups.map((group) => (
                <article key={group.id} className={`${styles.card} ${styles.groupCard}`}>
                  <div className={styles.groupInfo}>
                    <h2 className={styles.groupName}>{group.name}</h2>
                    <p className={styles.groupDescription}>{group.description}</p>
                  </div>
                  <Bi label={group.role === "owner" ? PROFILE.ownedGroup : PROFILE.memberGroup} align="start" reportable={false} />
                  <Link href={`/community/groups/${encodeURIComponent(group.id)}`} className={styles.groupLink}>
                    <Bi label={PROFILE.viewGroup} reportable={false} />
                  </Link>
                </article>
              ))}
            </div>
          ) : <EmptyState label={PROFILE.noGroups} icon="◌" />
        )}
      </div>
    </section>
  );
}

function PostCard({ post, voice = false }: { post: PublicPost; voice?: boolean }) {
  return (
    <article className={`${styles.card} ${styles.postCard}`}>
      <div className={styles.postMeta}>
        <div className={styles.postAuthor}>
          <span className={styles.postAuthorName}>{post.authorName}</span>
          {post.level && <span className={styles.levelLabel}><Bi label={COMMUNITY_LEVEL_LABELS[post.level] ?? PROFILE.otherLevel} reportable={false} /></span>}
        </div>
        <time className={styles.postTime} dateTime={post.createdAt}>{post.dateLabel}</time>
      </div>
      {post.text && <p className={styles.postText}><Pinyin text={post.text} reportable={false} /></p>}
      {post.meaning && <p className={styles.postMeaning}>{post.meaning}</p>}
      {post.audioSrc && (
        <AudioClip
          src={post.audioSrc}
          label={PROFILE.playVoice}
          pauseLabel={PROFILE.pauseVoice}
          showDuration
          compact
        />
      )}
      <div className={styles.postFooter}>
        {post.replyCount !== null && <Bi label={PROFILE.replies(post.replyCount)} align="start" reportable={false} />}
        {voice && post.feedbackCount !== null && <Bi label={PROFILE.feedback(post.feedbackCount)} align="start" reportable={false} />}
        {post.reportQuestionId && <CommunityQuestionReport questionId={post.reportQuestionId} compact />}
      </div>
    </article>
  );
}

function EmptyState({ label, icon }: { label: { py: string; en: string }; icon: string }) {
  return (
    <div className={styles.emptyState}>
      <span className={styles.emptyIcon} aria-hidden="true">{icon}</span>
      <Bi label={label} />
    </div>
  );
}
