import "server-only";
import { getBlockedIds } from "@/lib/community-access";
import { isMissingTable } from "@/lib/new-tables";
import { groupMuteKind } from "@/lib/notification-kinds";
import { mutedPeople, notify, notifyMany, removeNotice } from "@/lib/notify";
import { alertPhones } from "@/lib/phone-alerts";
import prisma from "@/lib/prisma";

// Who hears about a like or a new post, and the rules that stop a flood of notifications.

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
async function addToDailyLine(userId: string, key: string, type: "group_post", words: (count: number) => { message: string; link: string }): Promise<void> {
  const old = await prisma.notification.findFirst({ where: { userId, groupKey: key }, select: { groupCount: true } });
  const count = old ? (old.groupCount ?? 1) + 1 : 1;
  await notify({ userId, type, key, count, ...words(count) });
}

// Tells the right people about a new post. It runs after the answer was sent, so posting stays fast.
// - In a group: every member gets one line a day for the group, with a count. A teacher's post gets its own line.
// - In the Community: every follower gets one line a day for all new posts of the people they follow.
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

    await tellFollowers({ id: post.userId, name: post.user.name }, blocked, "followed_post", { message: `${post.user.name} made a new post.`, link });
  } catch (error) {
    if (!isMissingTable(error)) console.error("[post-notices] could not tell about a new post:", error);
  }
}

// Tells the followers of one person. New posts of all followed people are one line a day, and new videos are another one.
// The first post says who wrote it, and a tap opens it. When more come before the person has read the line, it says how many.
async function tellFollowers(writer: { id: string; name: string }, blocked: ReadonlySet<string>, type: "followed_post" | "followed_video", notice: { message: string; link: string }): Promise<void> {
  const followers = await prisma.follow.findMany({ where: { followingId: writer.id }, select: { followerId: true } });
  const ids = followers.map((follow) => follow.followerId).filter((id) => !blocked.has(id));
  const quiet = await mutedPeople(ids, [type]);
  const people = ids.filter((id) => !quiet.has(id));
  if (people.length === 0) return;
  const key = `${type}:${today()}`;
  const lines = await prisma.notification.findMany({ where: { userId: { in: people }, groupKey: key }, select: { id: true, userId: true, groupCount: true, readAt: true } });
  const known = new Set(lines.map((line) => line.userId));
  const newLine = people.filter((id) => !known.has(id));
  if (newLine.length) await prisma.notification.createMany({ data: newLine.map((userId) => ({ userId, type, groupKey: key, groupCount: 1, ...notice })) });

  // Lines with the same number get the same words, so they are saved together. A line that was read starts again at one.
  const byCount = new Map<number, string[]>();
  for (const line of lines) {
    const count = line.readAt ? 1 : (line.groupCount ?? 1) + 1;
    byCount.set(count, [...(byCount.get(count) ?? []), line.id]);
  }
  for (const [count, lineIds] of byCount) {
    const words = count === 1 ? notice : type === "followed_video"
      ? { message: `${count} new videos today from teachers you follow. The newest is from ${writer.name}.`, link: "/community/teachers?view=videos" }
      : { message: `${count} new posts today from people you follow. The newest is from ${writer.name}.`, link: "/community" };
    await prisma.notification.updateMany({ where: { id: { in: lineIds } }, data: { ...words, groupCount: count, readAt: null, createdAt: new Date() } });
  }
  // One alert until the line is read, like for likes.
  alertPhones([...newLine, ...lines.filter((line) => line.readAt).map((line) => line.userId)], { type, ...notice, key });
}

// Tells the followers of a teacher about a new teaching video.
export async function tellAboutNewVideo(videoId: string): Promise<void> {
  try {
    const video = await prisma.teachingVideo.findUnique({ where: { id: videoId }, select: { teacherId: true, title: true, teacher: { select: { name: true } } } });
    if (!video) return;
    const blocked = new Set([video.teacherId, ...(await getBlockedIds(video.teacherId))]);
    await tellFollowers({ id: video.teacherId, name: video.teacher.name }, blocked, "followed_video", { message: `${video.teacher.name} posted a video: ${video.title}`, link: `/community/videos/${videoId}` });
  } catch (error) {
    if (!isMissingTable(error)) console.error("[post-notices] could not tell about a new video:", error);
  }
}

// Tells the teacher about a comment on a video, and the person who gets an answer. Nobody hears it twice, or about their own words.
export async function tellAboutVideoComment({ videoId, title, teacherId, writer, answered }: { videoId: string; title: string; teacherId: string; writer: { id: string; name: string }; /** The person who gets the answer. */ answered: { id: string; name: string } | null }): Promise<void> {
  const link = `/community/videos/${videoId}#comments`;
  if (answered && answered.id !== writer.id) await notify({ userId: answered.id, type: "video_comment", kind: "video_comment", message: `${writer.name} replied to you on “${title}”.`, link });
  if (teacherId === writer.id || teacherId === answered?.id) return;
  const did = answered && answered.id !== writer.id ? `replied to ${answered.name}` : "wrote a comment";
  await notify({ userId: teacherId, type: "video_comment", kind: "video_comment", message: `${writer.name} ${did} on your video “${title}”.`, link });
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
