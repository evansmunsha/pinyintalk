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
} as const;
