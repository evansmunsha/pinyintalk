// The one place that decides who may reply to a community post.
// Both the page (to show the Reply button) and the server (to accept a reply) use it.
// learnersCanReply is the switch in the admin room under Settings (see lib/app-settings.ts).
export function canReplyToPost({ role, isOwner, learnersCanReply }: { role: string | undefined; isOwner: boolean; learnersCanReply: boolean }) {
  return isOwner || role === "teacher" || learnersCanReply;
}
