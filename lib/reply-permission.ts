// The one place that decides who may reply to a community post.
// Both the page (to show the Reply button) and the server (to accept a reply) use it.

// Change this to true to let every learner reply to other people's posts.
export const LEARNERS_CAN_REPLY = false;

export function canReplyToPost({ role, isOwner }: { role: string | undefined; isOwner: boolean }) {
  return isOwner || role === "teacher" || LEARNERS_CAN_REPLY;
}
