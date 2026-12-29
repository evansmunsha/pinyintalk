import "server-only";
import { getBlockedIds } from "@/lib/community-access";
import { isMissingTable } from "@/lib/new-tables";
import { groupMuteKind } from "@/lib/notification-kinds";
import { mutedPeople, notify, notifyMany, removeNotice } from "@/lib/notify";
import prisma from "@/lib/prisma";

// Who hears about a like or a new post, and the rules that stop a flood of notifications.

// Notifications about new posts and videos of followed people that one person gets in a day. After that they go into one line.
const FOLLOWED_POSTS_A_DAY = 20;

export const postPage = (questionId: string) => `/community/posts/${questionId}`;
const today = () => new Date().toISOString().slice(0, 10);

// Keeps one line for all likes on a post: "Ann and 2 others liked your post".
// likerId is null when somebody took a like away. Then the words change, but the line does not become new again.
export async function tellAboutLike(post: { id: string; userId: string }, likerId: string | null): Promise<void> {
  const key = `like:${post.id}`;
  try {
    const [count, newest] = await Promise.all([
      prisma.postLike.count({ where: { questionId: post.id } }),
      prisma.postLike.findFirst({ where: { questionId: post.id }, orderBy: { createdAt: "desc" }, select: { user: { select: { name: true } } } }),
    ]);
    if (!newest) return await removeNotice(post.userId, key);
    const others = count - 1;
    const message = `${newest.user.name}${others > 0 ? ` and ${others} ${others === 1 ? "other" : "others"}` : ""} liked your post.`;
    if (likerId) await notify({ userId: post.userId, type: "post_like", kind: "like", key, count, message, link: postPage(post.id) });
    else await prisma.notification.updateMany({ where: { userId: post.userId, groupKey: key }, data: { message, groupCount: count } });
  } catch (error) {
    console.error("[post-notices] could not tell about a like:", error);
  }
}

// Adds one to a daily line, for example "3 new posts in Beijing friends today".
async function addToDailyLine(userId: string, key: string, type: "group_post" | "followed_post", words: (count: number) => { message: string; link: string }): Promise<void> {
  const old = await prisma.notification.findFirst({ where: { userId, groupKey: key }, select: { groupCount: true } });
  const count = old ? (old.groupCount ?? 1) + 1 : 1;
  await notify({ userId, type, key, count, ...words(count) });
}

// Tells the right people about a new post. It runs after the answer was sent, so posting stays fast.
// - In a group: every member gets one line a day for the group, with a count. A teacher's post gets its own line.
// - In the Community: every follower gets one line for the post, at most 20 a day. The rest go into one line.
// Nobody hears about their own post, and nobody with a block between them and the writer hears about it.
export async function tellAboutNewPost(questionId: string): Promise<void> {
  try {
    const post = await prisma.communityQuestion.findUnique({
      where: { id: questionId },
      select: { id: true, userId: true, groupId: true, user: { select: { name: true, role: true } }, group: { select: { name: true } } },
    });
    if (!post) return;
    // Before the database push this table is missing. The error stops everything below, quietly.
    await prisma.notificationMute.count({ where: { userId: post.userId } });
    const blocked = new Set([post.userId, ...(await getBlockedIds(post.userId))]);
    const link = postPage(post.id);

    if (post.groupId) {
      const { groupId } = post;
      const members = await prisma.communityGroupMember.findMany({ where: { groupId }, select: { userId: true } });
      const ids = members.map((member) => member.userId).filter((id) => !blocked.has(id));
      const quiet = await mutedPeople(ids, ["group_post", groupMuteKind(groupId)]);
      const people = ids.filter((id) => !quiet.has(id));
      const groupName = post.group?.name ?? "your group";
      if (post.user.role === "teacher") {
        await notifyMany(people, { type: "group_post", message: `Teacher ${post.user.name} posted in ${groupName}.`, link });
        return;
      }
      for (const userId of people) {
        await addToDailyLine(userId, `group:${groupId}:${today()}`, "group_post", (count) => count === 1
          ? { message: `${post.user.name} posted in ${groupName}.`, link }
          : { message: `${count} new posts in ${groupName} today.`, link: `/community/groups/${groupId}` });
      }
      return;
    }

    await tellFollowers(post.userId, blocked, "followed_post", { message: `${post.user.name} made a new post.`, link });
  } catch (error) {
    if (!isMissingTable(error)) console.error("[post-notices] could not tell about a new post:", error);
  }
}

// Tells the followers of one person. Each person gets at most 20 of these lines a day, for posts and videos together.
async function tellFollowers(writerId: string, blocked: ReadonlySet<string>, type: "followed_post" | "followed_video", notice: { message: string; link: string }): Promise<void> {
  const followers = await prisma.follow.findMany({ where: { followingId: writerId }, select: { followerId: true } });
  const ids = followers.map((follow) => follow.followerId).filter((id) => !blocked.has(id));
  const quiet = await mutedPeople(ids, [type]);
  const people = ids.filter((id) => !quiet.has(id));
  if (people.length === 0) return;
  const counted = await prisma.notification.groupBy({
    by: ["userId"],
    where: { userId: { in: people }, type: { in: ["followed_post", "followed_video"] }, groupKey: null, createdAt: { gte: new Date(`${today()}T00:00:00Z`) } },
    _count: { _all: true },
  });
  const full = new Set(counted.filter((row) => row._count._all >= FOLLOWED_POSTS_A_DAY).map((row) => row.userId));
  await notifyMany(people.filter((id) => !full.has(id)), { type, ...notice });
  for (const userId of full) {
    await addToDailyLine(userId, `followed:${today()}`, "followed_post", (count) => ({ message: `${count} more new ${count === 1 ? "post" : "posts"} today from people you follow.`, link: "/community" }));
  }
}

// Tells the followers of a teacher about a new teaching video.
export async function tellAboutNewVideo(videoId: string): Promise<void> {
  try {
    const video = await prisma.teachingVideo.findUnique({ where: { id: videoId }, select: { teacherId: true, title: true, teacher: { select: { name: true } } } });
    if (!video) return;
    const blocked = new Set([video.teacherId, ...(await getBlockedIds(video.teacherId))]);
    await tellFollowers(video.teacherId, blocked, "followed_video", { message: `${video.teacher.name} posted a video: ${video.title}`, link: `/community/videos/${videoId}` });
  } catch (error) {
    if (!isMissingTable(error)) console.error("[post-notices] could not tell about a new video:", error);
  }
}

// Tells the teacher about a comment on a video, and the person who gets an answer. Nobody hears it twice, or about their own words.
export async function tellAboutVideoComment({ videoId, title, teacherId, writer, answeredId }: { videoId: string; title: string; teacherId: string; writer: { id: string; name: string }; answeredId: string | null }): Promise<void> {
  const link = `/community/videos/${videoId}#comments`;
  if (answeredId && answeredId !== writer.id) await notify({ userId: answeredId, type: "video_comment", kind: "video_comment", message: `${writer.name} answered your comment on “${title}”.`, link });
  if (teacherId !== writer.id && teacherId !== answeredId) await notify({ userId: teacherId, type: "video_comment", kind: "video_comment", message: `${writer.name} wrote a comment on your video “${title}”.`, link });
}

// Keeps one line for all likes on a video. isNew is false when somebody took a like away.
export async function tellAboutVideoLike(video: { id: string; teacherId: string; title: string }, isNew: boolean): Promise<void> {
  const key = `video-like:${video.id}`;
  try {
    const [count, newest] = await Promise.all([
      prisma.teachingVideoLike.count({ where: { videoId: video.id } }),
      prisma.teachingVideoLike.findFirst({ where: { videoId: video.id }, orderBy: { createdAt: "desc" }, select: { user: { select: { name: true } } } }),
    ]);
    if (!newest) return await removeNotice(video.teacherId, key);
    const message = `${newest.user.name}${count > 1 ? ` and ${count - 1} ${count === 2 ? "other" : "others"}` : ""} liked your video.`;
    if (isNew) await notify({ userId: video.teacherId, type: "video_like", kind: "video_like", key, count, message, link: `/community/videos/${video.id}` });
    else await prisma.notification.updateMany({ where: { userId: video.teacherId, groupKey: key }, data: { message, groupCount: count } });
  } catch (error) {
    if (!isMissingTable(error)) console.error("[post-notices] could not tell about a video like:", error);
  }
}
