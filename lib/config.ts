// The clock of the app. "Today" in the Admin room starts at midnight here. Zambia is two hours ahead of world time (UTC).
export const APP_TIME_ZONE = "Africa/Lusaka";

// Confirming the email. While the setting EMAIL_CHECK_FROM is empty, accounts made on or after this day must confirm
// their email before they write to other people, and older accounts are only asked.
export const EMAIL_RULE_DAY = "2026-12-30";
// With EMAIL_CHECK_FROM, older accounts get this many days before they must confirm too.
export const EMAIL_GRACE_DAYS = 14;
// An account that is locked because the person is under 18 is removed after this many days (app/api/cron/age-locks).
// Never sooner, and never while an appeal waits for the admin.
export const UNDER_AGE_DAYS = 30;

// The free email plan sends 100 emails a day. Emails about new followers may use at most this many of them,
// so there is always room for the emails people wait for: a new password and the link that confirms an email.
export const FOLLOW_EMAIL_DAILY_LIMIT = 40;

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
  // Every like is one phone alert. When this many likes for the same thing come within these minutes, they become one alert.
  likesToMerge: 3,
  likeMergeMinutes: 10,
  // Somebody who takes a like away and likes again within this many seconds does not tell the owner a second time.
  likeAgainSeconds: 60,
  // How many people show at a time in the list "Who liked it".
  likersPerPage: 20,
  // How sure Mei must be (0 to 100) about what she heard before she answers. Below this she asks "Is this what you said?".
  hearSure: 80,
  // More syllables than this at one time are often two sentences or noise, so she always asks first.
  hearSyllables: 10,
  // "Say it": how many sentences History keeps for one person, how many may be added in a day, and the longest one in letters.
  sayItEntries: 500,
  sayItPerDay: 60,
  sayItLetters: 300,
  sayItPerPage: 20,
  // How often one person may ask for the meaning of words in a day. A whole sentence is one, and so is a single word that is asked alone.
  sayItLookups: 40,
  // The longest text in "That is not what I said" in Talk with Mei. Her answer uses it, so it is shorter than in Say it.
  saidLetters: 300,
  // The longest English text Mei reads after the Chinese. 300 Chinese signs can become about 1,000 letters of English.
  englishVoiceLetters: 1200,
  // New saved voice clips one person may cause in a day: sounds the app must make with Gemini. A sound that is saved already never
  // counts. The day starts at midnight in Zambia. The admin has no limit. Paid plans can have another number (lib/plans.ts).
  newClipsPerDay: 300,
  // Posts on the Community page, and how many more each tap on "Show more" adds.
  postsPerPage: 30,
  // Phrases one person may have. Review and My phrases read them all. The admin has no limit, and nothing is ever deleted.
  maxPhrasesPerPerson: 2000,
  // Learning groups one teacher may make in a day, and in all. The day starts at midnight in Zambia. The admin has no limit.
  groupsPerDay: 5,
  maxGroupsPerPerson: 30,
} as const;
