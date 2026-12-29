import type { Label } from "@/lib/ui-text";

// The numbers for teaching videos. No server code here, so the form can use them too.
export const TEACHING_VIDEO_SECONDS = 120;
export const TEACHING_VIDEO_MEGABYTES = 60;
export const TEACHING_VIDEO_MAX_BYTES = TEACHING_VIDEO_MEGABYTES * 1024 * 1024;
/** The most videos one teacher can have. */
export const TEACHING_VIDEOS_MOST = 30;
export const TITLE_MAX = 80;
export const DESCRIPTION_MAX = 500;
export const COMMENT_MAX = 500;
/** The picture of a video: a small JPEG, about 480 pixels wide. */
export const THUMB_WIDTH = 480;
export const THUMB_MAX_BYTES = 100 * 1024;

/** What a card of a video shows. The server makes it with videoCards() in lib/teaching-videos.ts. */
export type VideoCardItem = {
  id: string;
  title: string;
  length: string;
  time: Label;
  likes: number;
  hidden: boolean;
  /** Shown in Find a teacher, not on the teacher's own profile. */
  teacher?: string;
  /** The address of the picture the teacher chose. Null: the first moment of the video itself is shown. */
  thumb: string | null;
  /** The admin's switch "Video previews in Community". */
  play: boolean;
};

// Shows seconds as a clock, for example 0:45.
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
