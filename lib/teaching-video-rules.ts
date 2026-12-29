// The numbers for teaching videos. No server code here, so the form can use them too.
export const TEACHING_VIDEO_SECONDS = 120;
export const TEACHING_VIDEO_MEGABYTES = 60;
export const TEACHING_VIDEO_MAX_BYTES = TEACHING_VIDEO_MEGABYTES * 1024 * 1024;
/** The most videos one teacher can have. */
export const TEACHING_VIDEOS_MOST = 30;
export const TITLE_MAX = 80;
export const DESCRIPTION_MAX = 500;

// Shows seconds as a clock, for example 0:45.
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
