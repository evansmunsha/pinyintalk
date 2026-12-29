// One place for per-user limits. Free vs paid plans can plug in here later.
export const LIMITS = {
  meiDailyMessages: 30,
  meiPhrasesInPrompt: 30,
  maxIntervalDays: 30,
  reviewBatchSize: 20,
  // New stories one learner may make in 24 hours, and the phrases they need first.
  storiesPerDay: 2,
  storyMinPhrases: 5,
  storyMaxPhrases: 60,
  // Replies one person may write in a day. The admin has no limit.
  repliesPerDay: 30,
  // Messages one person may send to the admin with "Send feedback" in a day.
  feedbackPerDay: 5,
  // The longest voice message in a private chat, in seconds. More than 120 is too big for Vercel.
  voiceMessageSeconds: 60,
  // Notifications older than this many days are hidden and then removed.
  noticeDays: 30,
  // A phone gets at most one alert about likes in this many minutes.
  likeAlertMinutes: 10,
  // Posts on the Community page, and how many more each tap on "Show more" adds.
  postsPerPage: 30,
} as const;
