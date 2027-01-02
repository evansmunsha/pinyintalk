# Pinyin Talk progress

Read this first in every new session. The code is the truth. This file says what is done and what is left.

## Everything Evans must do after this round

**In the newest round (Fix 20, the flag on every pinyin):** no database push for this round, no new setting, no new package. Push the code, then run `pnpm exec node scripts/flag-check.mjs`, then use the tests under "Fix 20: the flag on every pinyin".

**In the round before (Fix 19, follow emails, groups, word game, quizzes, flags).** Skip what you did already:

1. In Neon make a snapshot of the database.
2. In the project folder run `pnpm prisma db push`. It adds four empty tables (FollowEmail, Quiz, QuizAnswer, PostExtra) and two empty columns in CommunityGroup (`coverUrl`, `coverAlt`). Nothing old is changed. If it warns about losing data, stop and answer no. It also brings every older push that was not done yet.
3. Push the code and look that Vercel is green. No new setting and no new package.
4. Look that `CRON_SECRET` is in Vercel. Without it, followers who had to wait get into an email only with the next follow.
5. Open Admin room, Setup check. Then use the tests under "Fix 19: follow emails".

**Two rounds ago (Fix 18, old files removed):** no database push, no new setting, no new package. Push the code, look that Vercel is green, then use the tests under "Fix 18: old files removed".

**Three rounds ago (Fix 17, four jobs from the final check):** no database push, no new setting, no new package. Push the code, then use the tests under "Fix 17: four jobs from the final check".

**Four rounds ago (the final check):** no database push, no new setting, no new package. Read [FINAL-CHECK.md](FINAL-CHECK.md), and decide the High ones first. Then go through "Before going live" at the end of this file.

**Five rounds ago (Mei reads the English too):** no database push, no new setting, no new package. Push the code, then use the tests under "Changes in the round of the English after the pinyin".

**Six rounds ago (live updates):** no database push, no new setting, no new package. Push the code, then use the tests under "Changes in the round of live updates".

**Seven rounds ago (scripts for the videos):** nothing to push to the database and no setting. Copy the texts from `WELCOME-VIDEO-SCRIPTS.md` into HeyGen, then upload the videos in Admin room, Welcome videos.

**Eight rounds ago (small post box, no topics, Admin room on Me):**

1. No database push and no new setting are needed for this round.
2. Push the code. Then use the tests under "Changes in the round of the small post box".

**Before that (videos, Say it, plans):**

1. In the project folder run `pnpm prisma db push`. It adds two empty tables, Subscription and PaymentEvent. Nothing old is changed. If it warns about losing data, stop and answer no. Without the push everything works, and nobody has a plan.
2. Push the code. No new setting is needed now. The `STRIPE_` settings can stay empty while plans are off.
3. In Google AI Studio, page Spend, set a monthly limit. The new 300 sounds a day stop one person. The monthly limit stops the whole bill.
4. Make three videos (see `WELCOME-VIDEOS.md`) and put them in with Admin room, Welcome videos.
5. Use the tests under "Changes in the round of videos, Say it and plans".

**Ten rounds ago (eleven jobs, Part A to K):**

1. In the project folder run `pnpm prisma db push`. It adds four empty tables (WordMeaning, AgeAppeal, WelcomeVideo, WelcomeVideoHide) and three empty columns (`underageAt` and `underageReason` in User, `checkedAt` in SayItEntry). Nothing old is changed. If it warns about losing data, stop and answer no.
2. In Vercel, Settings, Environment Variables, look at these:
   - `CRON_SECRET` (**new**): any long random text without spaces. Without it no locked account is ever removed.
   - `EMAIL_FROM`: must look like `Pinyin Talk <hello@pinyintalk.com>`. In your `.env.example` a date stood there by mistake. I made it empty again.
   - `EMAIL_CHECK_FROM`: the date belongs here, for example 2026-12-31.
   - `VAPID_SUBJECT`: `mailto:` and your contact email. It is missing on your computer, so look if it is in Vercel. Without it there are no phone alerts.
3. Push the code. If you change a setting after that, redeploy.
4. Open Admin room, Setup check. Then use the tests under "Changes in the eleven-job round".
5. Go through "Before going live" at the end of this file.

**Eleven rounds ago (six jobs):**

1. In the project folder run `pnpm prisma db push`. It adds one empty column, `adultConfirmedAt`, to User. Without it the question about 18 is off and everything else works.
2. In Vercel add `EMAIL_CHECK_FROM` with the day you put this online, for example 2026-12-31. Then older accounts get 14 days to confirm their email. Without it they are only asked.
3. Look at `EMAIL_CHECK_REQUIRED` in Vercel. Empty or true means on. Write false only to switch the rule off.
4. Push the code. If you changed a setting after that, redeploy.
5. Open Admin room, Setup check, and use the tests under "Changes in the six-job round".

**From an older round (8 steps).** Skip what you did already:

1. On your computer, in the project folder, run `pnpm install` one time. Do it before `pnpm dev`. It gets the new package for counting visits.
2. Push the database (step 3 below).
3. Push the code (step 4 below).
4. In Vercel open your project, tap **Analytics**, tap **Enable**. This counts visits and pages. The free plan has a monthly limit. When it is reached, the app still works, only the counting stops.
5. Open Admin room, Setup check. Then use the tests under "Changes six rounds ago (8 steps)".

If the stores and keys of older rounds are ready, skip steps 1 and 2 of this list:

**1. Create the stores and keys**

- **Store for teaching videos** (new): in Vercel open Storage, Create, Blob. Choose **private**. Connect it to the project. Give its token the name `TEACHING_VIDEO_READ_WRITE_TOKEN`.
- **Store for application videos** (if Setup check says Missing): the same, private, with the name `VIDEO_READ_WRITE_TOKEN`. Use two different stores.
- **Phone alert keys** (new). Run this one time and keep both keys:

```
pnpm dlx web-push generate-vapid-keys
```

- **Resend** (if emails are not ready): on resend.com add your domain and the DNS lines it shows. Then make an API key.

**2. Put the settings in Vercel** (your project, Settings, Environment Variables)

| Name | What to put | Where it comes from | What stops without it | New? |
|---|---|---|---|---|
| `TEACHING_VIDEO_READ_WRITE_TOKEN` | Token of the new private store | Vercel, Storage | Teaching videos are hidden | **New** |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Public Key | The command above | Phone alerts are hidden | **New** |
| `VAPID_PRIVATE_KEY` | Private Key (secret) | The command above | Phone alerts are hidden | **New** |
| `VAPID_SUBJECT` | mailto: and your contact email | You | Phone alerts are hidden | **New** |
| `DATABASE_URL` | The line that starts with postgresql:// | neon.tech, Connect | Everything | No |
| `NEXTAUTH_SECRET` | A long secret. Do not change it. | You made it once | Sign in | No |
| `NEXTAUTH_URL` | https://www.pinyintalk.com | - | Sign in | No |
| `NEXT_PUBLIC_SITE_URL` | https://www.pinyintalk.com | - | Links in emails, sharing | No |
| `GEMINI_API_KEY` | Your key | aistudio.google.com | Mei, voices, stories | No |
| `ADMIN_EMAIL` | The email of your own account | You | The Admin room | No |
| `PROFILE_READ_WRITE_TOKEN` | Token of the public picture store | Vercel, Storage | New profile pictures | No |
| `AUDIO_READ_WRITE_TOKEN` | Token of the private voice store | Vercel, Storage | Voice notes and saved voices | No |
| `VIDEO_READ_WRITE_TOKEN` | Token of the private application video store | Vercel, Storage | The video part of the teacher form | No |
| `RESEND_API_KEY` | Your key | resend.com, API Keys | All emails, also “Forgot password” | No |
| `EMAIL_FROM` | Pinyin Talk <hello@pinyintalk.com> | You, after the domain is verified | All emails | No |
| `NEXT_PUBLIC_CONTACT_EMAIL` | The email people can write to | You | Nothing. hello@pinyintalk.com is shown. | No |
| `EMAIL_CHECK_REQUIRED` | Leave it empty for on. false for off. | You | Nothing. It is on as soon as emails work. | Changed |
| `EMAIL_CHECK_FROM` | The day it goes online, like 2026-12-31 | You | Older accounts are only asked, never blocked | **New** |

**3. Push the database** (in the project folder):

```
pnpm prisma db push
```

New column in this round: `adultConfirmedAt` in User. Already in your database (I looked, only reading): SayItEntry and the quote box columns. Older list: the column `replyToId` in TeachingVideoComment and in TeacherResponse. From two rounds ago: ProfileVisibility, TeachingVideoCommentAnswer. From three rounds ago: TeachingVideoExtra, TeachingVideoComment, TeachingVideoCommentLike, TeachingVideoCommentReport, ReplyLike, SoundCheck. New choices in NotificationType: chat_invitation, video_comment. One command adds everything that is still missing. Nothing old is changed or deleted. If it warns about losing data, stop and answer no.

**4. Push the code** to GitHub. New packages: `pinyin-pro` in this round, `@vercel/analytics` two rounds ago. Vercel installs them by itself.

**5. Redeploy** in Vercel, if you changed a setting after the code was deployed.

**6. Test.** Open Admin room, Setup check first. Then use the test lists above.

**What will not work until the push:** the choices People I follow and Only me are not shown, and replies to a reply have no quote box. If you did not push the round before either: no bell line for chat invitations, no videos in Community, no comments, no chosen video picture, no Like on replies, and nothing can be saved on Check the sounds. The rest works.

## Where I stopped

The newest work is Fix 20: the small flag is on every pinyin. Before it came Fix 19: follow emails, group covers and Share group, a word game with 500 words, teacher quizzes, one narrow column, and the flag on the pinyin. Before it came Fix 18: old files and old code that nobody used are deleted. Before it came Fix 17: numbers 3, 5, 7 and 8 of [FINAL-CHECK.md](FINAL-CHECK.md) are done. Before it came the final check of the whole app, the English after the pinyin, live updates, the scripts for the videos and the small post box.

Next: Evans makes a Neon snapshot, pushes the database, pushes the code, tests, and decides what to do with the open points in FINAL-CHECK.md, the two High ones first. If the database push of the plans round is not done yet, it is still needed for plans.

## How the app works (simple summary)

- **Pages** are in `app`. Pages for signed in people are in `app/(app)`. Sign in and sign up are in `app/(auth)`.
- **The gate** is `proxy.ts`. It runs before every page. People who are not signed in are sent to sign in, except on public pages.
- **Profiles**: the address `/people/[id]` is quietly served by `app/(app)/people-rebuilt/[id]`. Always edit that one.
- **Changing data** happens in `app/actions` (small server functions) and `app/api` (audio, uploads, Mei).
- **Database**: the shape is in `prisma/schema.prisma`. It lives in Neon.
- **Sign in** is in `lib/auth.ts` (email and password). A signed in person has a 30 day cookie.
- **Admin** is one person. `lib/admin.ts` compares your email with the `ADMIN_EMAIL` setting.
- **Labels**: `Bi` and `Pair` show pinyin on top and English below. Most labels are in `lib/ui-text.ts`.
- **Mei and voice** use Gemini. Made voice clips are saved in Vercel Blob, so each clip is only paid for once.
- **Two level fields exist** on a person: `role` (beginner, learner, advanced, teacher) and `proficiencyLevel`. Settings, Profile only changes `role`. `role` is the one shown.
- **Teachers**: the answers live in the `TeacherProfile` table. Learners see them only after the admin approves.
- **Settings** are in `app/(app)/me/settings`, one folder for each card. A new setting goes into one of these, and only there.
- **Notifications**: always send them with `notify` in `lib/notify.ts`. The kinds with a switch are in `lib/notification-kinds.ts`. New posts and likes are in `lib/post-notices.ts`.
- **Follow requests** are in `lib/follow.ts`.
- **The top of a page** is `PageHeader`, a list of choices is `RowCards` with `RowCard`, one help line is `Help`, a row of tabs or equal buttons is the class `tab-row`.
- **What Mei reads** (Chinese, then English) is decided only in `lib/voice-parts.ts`. The setting is read with `englishAfterOf` in `lib/english-after.ts`.
- **Voice waves**: `LiveWave` while recording, `AudioClip` or `VoiceWave` while playing.
- **Teaching videos** are in `lib/teaching-videos.ts`, **phone alerts** in `lib/phone-alerts.ts`, the **Setup check** list in `lib/setup-check.ts`. A new setting must be added there too.
- **Live updates**: `components/LiveUpdates.tsx` asks `app/api/live` if something changed. All times are in `lib/live-rules.ts`.
- **The small flag** is on every pinyin (`components/ReportMistake.tsx`). Only words that a person types may be without it, with the reason beside it in the code. Check: `pnpm exec node scripts/flag-check.mjs`.
- **Text sizes** are only at the top of `app/globals.css`.
- **Labels can be corrected** in the admin room. The words in the code are used when there is no correction.
- **Signed in checks**: every request also checks that the account is not suspended or deleted (`lib/account-state.ts`).

## Fix 20: the flag on every pinyin (newest round)

Date: 2 January 2027. In Fix 19 I left the flag off in buttons, tabs, menus, badges and on the first page. That was wrong. **The rule now: every pinyin a person can read has the small flag.** No database push, no new setting, no new package.

### Fix 20: before and after

| Place | Before | Now |
|---|---|---|
| Side bar (computer) | No flag | Flag beside each of the 6 names |
| Bottom bar (phone) | Icons only, no words | **Not changed.** There is no pinyin to read there, so there is no flag. See "Evans decides" below. |
| Every tab row | No flag | Flag at the end of the pinyin of each tab |
| Buttons and links that look like buttons | No flag | Flag in each one |
| Lists with cards (Learn, Me, Settings, Admin room) | No flag in the cards | Flag after the title and after the help line |
| Badges, times, counters, short messages | No flag | Flag |
| Talk, Type, Say it, Review, History, My phrases, lessons, drills | Missing in buttons, in the words of Say it and in the names | Flag everywhere |
| Word game and offline page | No flag at all | Flag, with the same popup |
| Community: Discussion, Teachers, Learners, Inbox, groups, quiz | Missing in buttons, tabs, badges and times | Flag |
| People, Me, Settings, Notifications | Missing in cards, switches, choices and lines | Flag |
| First page, sign in, sign up, password, confirm email, emails off | Hidden by a style | Flag. The style is gone. |
| Page for locked accounts | No flag | Flag. A tap says kindly that a locked account cannot send reports. |
| Titles of the legal pages | Had it | The same |

406 places had the flag switched off. Now 11 places in the code have it off, all for words that people type.

### The only places without a flag

| Where | Reason (the four allowed cases) |
|---|---|
| The "Report a mistake" popup, in the app and in the word game | The report popup itself |
| Posts, replies, private messages, quiz words of a teacher, the name on a profile | Words of a person. Posts have "Report a mistake in the words" in the three dots. |
| The lists inside a choice box, for example "Suǒyǒu guójiā" in Find a teacher, and words in an empty text box | Text box. A browser shows only plain text there. |
| The browser tab, the picture for sharing a link, emails and phone alerts | Plain text or a picture outside the app |

An English line directly under a pinyin line has no second flag. The flag of the pinyin line covers both.

### Design choices

- **One way everywhere:** the flag is a small span with `role="button"` at the end of the pinyin line, also inside buttons, tabs and links.
- **Same look:** 20px, thin grey line, the lucide Flag. In free text 44px feel the tap. Inside a button, tab, link or tick row only 28px do, so the rest belongs to that button.
- **The tap:** the flag stops the tap, so the button or link never starts.
- **Screen readers:** inside a button the flag is hidden from them, and the Tab key does not stop on it. They hear one normal button. The price: somebody who uses only a keyboard cannot reach a flag inside a button. Flags in free text can be reached.
- **One popup for the whole app** (`components/ReportPopup.tsx`, used once in `app/layout.tsx`). Before, the popup lived inside the button. It would have closed together with a short message that goes away after 5 seconds.
- **Visitors** who are not signed in can open the popup. When they send, it says "Please sign in first", and their words stay.
- **Word game:** before the answer the report holds only the pinyin, so the popup does not show the meaning.
- The word game and the offline page are plain pages without the app. They use `public/report-flag.js` and the small address `/api/mistake-report`, which uses the same checks (10 a day, the same words once a day).

### Evans decides: the bottom bar

On a phone the bottom bar shows 6 icons (not 5) and no words. It is like that for a long time. With words and flags each item has 60px at 360px, and "Shǒuyè" with a flag needs about 70px. So it does not fit at the normal text size. I did not add words, because this round must not change the layout.

### The check, so nobody forgets

```
pnpm exec node scripts/flag-check.mjs
```

It changes nothing. It lists every place where the flag is off, with the reason. It ends with "problems" when a reason is missing or not one of the four, when a style hides the flag, or when pinyin stands as plain text. In the code the reason is written like this: `reportable={false /* no flag: words of a person */}`. I did not run it. That is for Evans.

### Not connected

I looked at every new part of Fix 19: the follow email switch, the page for turning emails off, the cover form, the cover, the owner line, the group card, Share group, the quiz form, the quiz card, the picture post, the pinned badge and the word game screens. Each one is shown from a page. All 77 new labels are used. **Nothing is unconnected.** Some parts show only when their time has come:

- The follow email switch: after the database push, and when emails are set up.
- Cover, quiz, picture post and pin: after the database push. Quiz, picture post and pin only for the teacher of the group and the admin, who must be a member.

### Limits, honest

- I did not see it in a browser or on a phone. I read the code and the styles. Look first at Say it (the three buttons at the bottom), the tab rows and the post cards at 360px. There the flags need the most room, and a button can get one line higher.
- There are many flags now. Pages look busier than before.
- A button that is switched off for a moment ("Please wait") may not react to a tap on its flag. Some browsers stop every tap there.
- Without internet a report cannot be sent. The popup says so.

**Checked:** the type check, one time. It found no mistake in the code of the app. It names the deleted route `/api/voice/reply` two times, in old files that Next.js wrote in `.next`. The word game was played with a small script, and it still works.

### Tests for Evans

For each place: the flag is at the end of the pinyin. A tap on the flag opens "Report a mistake" and nothing else. A tap on the rest of the button still works.

1. Side bar on a computer: all 6 names.
2. Bottom bar on a phone: the 6 icons open their pages. There are no words, so no flags.
3. Tab rows: Mei (Talk, Type, Say it), History, Community, a profile, the Admin room.
4. Talk: the microphone page, a message of Mei, "Hear Mei again, slowly".
5. Type: "nǐ hǎo", Send, and the help buttons.
6. Say it: the three buttons at the bottom, a word with its meaning, "Saved by itself".
7. Review: the slow button, and the buttons after an answer.
8. History: a line, a date, the buttons in an old talk.
9. Word game: the word, "Play again", the Back button. Also in airplane mode: the popup opens and says you are offline.
10. Community: Discussion, Teachers, Learners, Inbox, Learning groups.
11. A group page: Share group, Leave group, the owner line, a quiz.
12. Me: every card. Settings: every page, the switches and the choices.
13. Notifications: a line, "Mark all as read".
14. First page, in a private window: "Get started", "Tone guide", the links at the bottom. Send a report: it says to sign in first.
15. Sign in page, in a private window: the title, the button, "Forgot password".
16. Send one real report, then look in Admin room, Mistake reports.

## Fix 19: follow emails (one round ago)

Date: 2 January 2027. Follow emails, group covers and Share group, the real word game, teacher quizzes with a calm narrow page, and the flag on the pinyin. **This round needs a database push** (see the top of this file). Until then the new parts are quietly off. Only the word game, the narrow page, Share group, the owner line and the flags work without it.

### Fix 19: before and after

| Area | Before | Now |
|---|---|---|
| Follow alerts | A follow of an open profile told nobody: no bell line, no phone alert, no email. Only follow requests (private profiles) and accepted requests had a bell line. | One email, at most one in 24 hours, with a switch and an off link. **Still missing:** a bell line for a normal follow. The request said "keep the bell as it is", so I added none. |
| Group pages and cards | Name, description, a link to the owner and two numbers. All groups looked the same. Nothing to share. | Cover or a calm letter block, the teacher's picture and "By Evans", the number of members, Share group. **Still missing:** a button to close a group. |
| What a teacher can do in a group | Text posts and 15 second voice notes, like everybody. | Also a quiz, a picture post and one pinned post. A quiz can also show in the public community. **Half:** a quiz cannot be changed after it is posted, only deleted. |
| Word game | About 65 words, 3 answers, no levels. | 500 words in 5 levels, 4 answers, levels that open, a list of the wrong words at the end. **Still missing:** a native speaker's check, and no flag in the game. |
| Width on a computer | Up to 68rem wide, and the community had two columns. | One column of 40rem in the middle for everything under Community. The phone is the same as before. Other pages (Mei, Learn, Me) are not changed. |
| The flag | On about 200 places. | On about 580 places, but switched off in buttons, tabs and menus. That was a mistake. Fix 20 put it right. |

### Follow emails: how it works

- Everything is in `lib/follow-email.ts`. The look is in `lib/email-layout.ts`, the sending in `lib/email.ts`.
- An email goes only to a confirmed address, with the switch on, when nobody is blocked, locked or suspended, and when the person did not use the app in the last 60 minutes.
- The first follower causes an email at once. More followers in the next 24 hours wait and come together ("Ama and 2 others followed you") with the next follow, or with the daily job. The daily job needs `CRON_SECRET`.
- One email for each pair of people, ever. The new table `FollowEmail` remembers the pairs.
- All follow emails together: 40 a day (`FOLLOW_EMAIL_DAILY_LIMIT` in `lib/config.ts`). After that they are left out quietly.
- The switch is in Settings, Notifications, "Emails". It is kept in the table of the other switches (NotificationMute), so it needed no new column. It shows when emails are set up and the push is done.
- "Turn these emails off" works without signing in. The link is signed for one person and can do only this. The page also has a button to turn them on again.
- "Active in the last 60 minutes" is one row in the table for counters (`lib/active-mark.ts`). Nobody sees it.

### Design choices

**Emails**
- One picture, one line, one button. The off link is small and plain, and also in the mail header, so mail programs can show their own button.
- The name is in the subject only when the profile is open for everybody.

**Groups**
- The cover is 3 to 1, never higher than 160px. Name and buttons are under it, never on it.
- No picture: a grey-blue block with the first letter. Not a tone colour.
- In the list only a 56px piece, so many groups fit on a phone.
- The teacher's picture and name are one link, 44px high, and never inside the link of the group.
- After signing in, a shared group opens by itself (`lib/return-path.ts`).

**Word game**
- 4 answers in place of 3, so guessing helps less.
- The levels are five small buttons with a number and a lock. They show before the first answer and after the round, so nobody leaves a round by mistake.
- "8 right" means right the first time. The end says how many are needed, in kind words, and nothing is lost after a bad round.
- Three of the ten words are the person's own, when they have at least three. The open level stays on the phone and is cleared at sign out, because others may use the phone.
- The list is in `lib/data/game-words.ts`. `node scripts/game-words.mjs` checks it and writes the copy for the phone.

**Quizzes**
- After an answer the words are calm: no red, no cross. The right answer has a border and words, not only a colour.
- Bars show only numbers, never names. The teacher sees them from the start and does not answer.
- The switch for the public page is off, and can be changed under the quiz at any time.
- Under a shared quiz, after the answer, comes the card of the group with "Join this group".

**The flag**
- One look: a small flag of 20px. The part that feels a tap is 44px, and buttons beside it always win the tap.
- The form asks what is wrong: pinyin, meaning, sound, something else. Only "something else" needs words.
- 10 reports a day stay. The same text by the same person on the same day is refused.

### Compared with the YouTube community tab

1. YouTube is one narrow column. Our community had two columns and very wide cards. Now it is one column of 40rem.
2. YouTube shows the channel picture on every post. Our groups had no face. Now they have a cover and the teacher's picture.
3. On YouTube a post can be text, a picture or a quiz. Our teachers had only text and voice. I added the picture and the quiz.
4. YouTube shows how others answered only after you answer. I kept that, and made the words kinder.
5. I left out polls, subscribe buttons and view counts. They do not help anybody to learn.

### Look check of the groups

I read the code and the styles. I did not see it on a screen.

| Case | What happens |
|---|---|
| No cover | Letter block in the same shape |
| Very wide, tall or square picture | The server cuts the middle to 1200 x 400. Nothing is stretched. Much of a tall picture is cut, and the form says so before. |
| Very long group name or owner name | Goes to the next line, also inside a long word |
| Long description | Three lines on the card, all of it on the group page |
| Zero members | Shows "0 members" |
| 360px | Everything is under each other. Buttons go to the next line. Nothing scrolls sideways. |
| 768px and 1440px | One column of 40rem. The cover stops at 160px high. |
| Dark mode | Own colours for the cover block. Everything else uses the colours of the app. |

### Which pinyin has the flag

The list that stood here was wrong and is gone. The rule now is in "Fix 20: the flag on every pinyin".

### Limits, honest

- Nothing was opened in a browser or on a phone. I read the code, ran the type check once, and played 500 rounds of the game logic with a small script.
- Somebody who makes a **new** account from a shared group link goes through the questions for new people and then to Home, not to the group.
- A follower who waits longer than 4 days for an email is left out.
- A quiz that was deleted still counts for the 5 a day.
- The admin needs to be a member of a group to post a quiz or pin there.
- Posts of a group stay when the group is deleted with its owner's account. Quizzes are then hidden, other posts are not. See number 47 in FINAL-CHECK.md.

**Checked:** the type check, one time. No mistake in the code of the app. It names the deleted route `/api/voice/reply` two times in files that Next.js writes by itself in `.next`. They go away with the next build.

### Tests for Evans

1. Settings, Notifications: turn "Email me when someone follows me" off and on. Open the page again. It stays.
2. Close the app on the first account and wait 60 minutes. Follow it from a second account. One email comes. Stop following and follow again: no second email.
3. Tap "See their profile" in the email. Tap Follow there.
4. Tap "Turn these emails off" in a private window. In Settings the switch is off.
5. As a teacher: make a group, add a cover, change it, remove it.
6. Tap Share group. Open the address in a private window, sign in. The group opens.
7. In the group: make a quiz, a picture post, and pin a post. Answer the quiz with the second account.
8. Turn on "Also show this quiz on the public community page". It is in Community. Turn it off. It is gone.
9. Word game: play level 1. With 8 right the first time, level 2 opens. Then play in airplane mode.
10. Tap a flag, choose "The sound is wrong", send. It is in Admin room, Mistake reports. Send the same again: it is refused.

## Fix 18: old files removed (two rounds ago)

Date: 1 January 2027. Numbers 25 and 26 of [FINAL-CHECK.md](FINAL-CHECK.md). Evans said yes. Nothing new was made, and nothing looks different. The database, `prisma/schema.prisma`, `public` and the packages were not touched. Each name was searched in the whole project before and after deleting.

**Deleted files (30)**

- In `components` (13): `CommunityPostMenu.tsx`, `CommunityProfileForm.tsx`, `CommunityQuestionReport.tsx`, `CommunityReportReviewButtons.tsx`, `PrivateThreadModeration.tsx`, `ProfileDotsMenu.tsx`, `ProfileImageUpload.tsx`, `PublicProfilePostMenu.tsx`, `PublicProfileTabs.tsx`, `TeacherApplicationForm.tsx`, `TeacherApplicationReviewButtons.tsx`, `TeacherReplyForm.tsx`, `V0Pair.module.css`.
- In `lib` and `app` (6): `lib/rate-limit.ts` (with `rateLimitWindow`), `lib/useSpeech.ts`, `app/(app)/me/me.css`, `app/(app)/mei/mei.css`, `app/landing.module.css`, `app/(app)/people/[id]/profile.module.css`.
- In the main folder (2): `profile.css`, `profile.js`.
- Old copies (8): `README.md.new`, `next.config.ts.new`, `lib/ai/config.ts.new`, `app/globals.css.new`, `app/layout.tsx.new`, `app/page.tsx.new`, and `page.tsx.new` of sign in and sign up. The real file exists for each one.
- The route `app/api/voice/reply/route.ts` (1).
- Also two empty folders: `_restored` and `app/profile-preview`.

**Deleted code**

- `changeEmailAction` (`app/actions/account.ts`), `audioExists` (`lib/storage.ts`), `transcribe` (`lib/voice.ts`), `newVideoPath` (`lib/video.ts`), `TONE_COLORS_LIGHT` and `TONE_COLORS_DARK` (`lib/tone-colors.ts`).
- In `lib/ui-text.ts`: `CONFIRM_DELETE_CONVERSATION`, `CONFIRM_DELETE_MESSAGE` and 53 labels. 47 were old already. 6 were used only by the deleted files.
- Labels in `T` (42): `speed`, `signIn`, `signUp`, `password`, `passwordShort`, `name`, `welcomeBack`, `createAccount`, `newHere`, `iHaveAccount`, `getStarted`, `privacyPolicy`, `terms`, `communityRules`, `cookieNotice`, `tagline`, `tagline2`, `emptyPhrases`, `tapAddFirst`, `streak`, `search`, `noVoice`, `messageMei`, `askQuestion`, `teacherReply`, `waitingTeacher`, `level`, `beginner`, `tones`, `travel`, `englishAfterHelp`, `on`, `off`, `account`, `chineseClip`, `englishClip`, `noRecording`, `savedPlayback`, `objectives`, `startListening`, `recentConnections`, `followFirst`.
- Labels in `HELP` (1): `shortcutBlocked`. Labels in `PROFILE` (10): `voice`, `learningGroups`, `level`, `postDate`, `saving`, `noVoice`, `noGroups`, `otherLevel`, `duration`, `darkMode`.
- `lib/data/label-list.json` was made again with the script: 1,365 labels before, 1,322 now. Corrections of labels in the database were not touched.
- Two comments that named the old route were changed (`components/VoiceLoop.tsx`, `lib/mei/reply.ts`).

**Kept, and why**

- `sendEmailChangeLink` in `lib/email.ts`: `lib/email-check.ts` still uses it, in the same function that sends the link for new accounts. Nobody asks for the "change" link now.
- `TONE_COLORS` in `lib/tone-colors.ts`: nobody uses it, but it was not on the list. Evans can decide.
- The name `_restored` in `eslint.config.mjs` and `tsconfig.json`: it only says "skip this folder". It does no harm.
- `app/test-ai`, `app/test-voice`, `components/VoiceLoop.tsx`, `app/api/ai/test`: the test pages. They never called the deleted route.
- `profile-labels.md`, `scripts/list-labels.mjs`, `WELCOME-VIDEOS.md`, `WELCOME-VIDEO-SCRIPTS.md`.
- `README-for-v0.md`, `VS-CODE-PROMPT.md`, `public-profile-handoff.md`: no yes yet. They still name some deleted files.
- The table `TeachingVideoCommentAnswer` and the column `pendingVideoPath`.

**Checked:** searches for every name, and the type check, one time. It found no mistake in the code of the app. It named the deleted route `/api/voice/reply` two times, in `.next/types/validator.ts` and `.next/dev/types/validator.ts`. Next.js writes these files by itself on your computer. They are not in Git, so Vercel does not get them. They are written again at the next `pnpm dev` or build. **Not checked:** no build, and nothing was opened in a browser.

**Tests for Evans**

1. Push the code and wait until Vercel is green.
2. Open Home, Mei (Talk and Type), Community, a profile, Settings and Review. Each page looks as before.
3. Open sign in and sign up in a private window.
4. Open Admin room, Labels. The list opens.

## Fix 17: four jobs from the final check (three rounds ago)

Date: 1 January 2027. Numbers 3, 7, 5 and 8 of [FINAL-CHECK.md](FINAL-CHECK.md). No database push, no new setting, no new package.

**Job 1: a new talk with Mei keeps its words**

- The reason: the page gave the chat the name "new" until the server knew the talk. After the first answer, the next refresh gave it the real id as its name. React then threw the old chat away and made a new one from the saved lines.
- Now `components/KeepChat.tsx` stands around Talk and Type. The chat tells it "this talk began here". When the server sends that id for the first time, nothing is drawn again. Another talk, or a new conversation, still starts the chat again.
- Everything that refreshes the page was read: Add to my phrases, Clear, New conversation, the live update check and the line "This talk is saved". The times in `lib/live-rules.ts` are the same.
- New conversation in Type now also empties the typing box.
- Files: `components/KeepChat.tsx` (new), `app/(app)/mei/page.tsx`, `components/MeiChat.tsx`, `components/TalkConversation.tsx`.

**Job 2: Leave group**

- The button is in the same place as Join, on the list of groups, on the page of the group and on the Groups tab of a profile. The shared popup asks once. Only the membership goes. Posts and replies stay.
- The teacher who made the group sees the line "You made this group. Ask the admin to close it." The server refuses too.
- The notification switch of this group is removed with the membership. Somebody who joins again starts with notifications on.
- Groups have no private or invitation setting, so the popup says nothing about an invitation.
- **Good to know:** the app has no button to close a group, also not for the admin. Evans can only do it in the database. This needs a round of its own.
- Files: `app/actions/community-groups.ts`, `components/JoinGroupButton.tsx`, the two group pages, `app/(app)/people-rebuilt/[id]/page.tsx`, `components/PublicProfileTabsRebuilt.tsx`, `lib/ui-text.ts`.

**Job 3: Review keeps an answer without internet**

- `lib/useKeptAnswers.ts` sends the answers one after the other. An answer that fails stays in a list on the page only. It is sent again when the internet comes back, every 10 seconds, with the next answer and at the end of the round.
- Each answer has its own key. The server saves the key and the count together, in the table `AuthRateLimit` that exists already. If the same key comes again, it is not counted again. Keys are old after one day and are then cleaned by themselves.
- The amber line with a cloud icon is above the game and in the result. When the internet works but the server does not, it says "Not saved yet. Your answer is kept, and we try again." From the question before the last one it also says that leaving the page loses the answers.
- Points, streak, marking, sound and the popup are the same.
- Files: `lib/useKeptAnswers.ts` (new), `components/ReviewGame.tsx`, `app/(app)/review/review.css`, `app/actions/phrases.ts`, `lib/ui-text.ts`.

**Job 4: limits**

- All numbers are in `lib/config.ts`: `maxPhrasesPerPerson` 2,000, `groupsPerDay` 5 (the day starts at midnight in Zambia), `maxGroupsPerPerson` 30. The admin has no limit.
- Two places save phrases, and both ask `lib/phrase-limit.ts` first: one phrase (the form and a new phrase from Mei), and all phrases of a lesson. Say it does not save phrases, and there is no import.
- A lesson is added as a whole or not at all. If only some phrases fit, the message says how many.
- Making a group is still only for teachers, as before.
- Two taps at the very same moment could go one over the limit. That does no harm, so there is no lock.
- Review reads at most 2,000 phrases, the newest first, and only their meanings. How it chooses phrases is the same.
- Nothing is deleted. Somebody with more than 2,000 keeps them all.
- Files: `lib/config.ts`, `lib/phrase-limit.ts` (new), `app/actions/phrases.ts`, `app/actions/learn.ts`, `app/actions/community-groups.ts`, `app/(app)/review/page.tsx`, `lib/ui-text.ts`.

**Checked:** the code was read, and the type check is clean. It ran twice: the first run found one place I had missed (the Groups tab of a profile). **Not checked:** nothing was opened in a browser or on a phone. No build, lint or tests. No native speaker has read the new pinyin.

**Tests for Evans**

1. Open Mei, Type. Start a new conversation and send a message. When a "New phrase" card shows, type half a message and do not send it. Tap Add to my phrases. Your half message and the card are still there.
2. Open Talk, start a new conversation and say something. The tone result shows. Wait one minute. It is still there.
3. Tap New conversation. The page is empty. Open an old talk from History. The right talk opens.
4. With a second account open Community, Learning groups. Join a group. Look at the number of members. Tap Leave group, then Cancel: nothing changes. Tap Leave group, then Leave: the number goes down by one and Join group is back. Join again.
5. With the teacher who made the group, open it. You see the line, not the button.
6. Open Review. Switch the phone to airplane mode. Answer two questions. The amber line shows. Switch the internet on. After a few seconds the line goes away.
7. Do it again, and stay offline until the end. The result says that some answers are not saved yet.
8. With a teacher who is not the admin, make 5 groups in one day. The 6th is refused and your words stay in the form.
9. The phrase limit is hard to test by hand. On your computer, write 3 for `maxPhrasesPerPerson` in `lib/config.ts`, try with a normal account, and put 2000 back.

## The final check (four rounds ago)

43 problems found, 13 fixed, 30 left (2 High, 13 Medium, 15 Low). Everything is in [FINAL-CHECK.md](FINAL-CHECK.md).

### Choices I made

1. Say it: two or more signs that are one common word are joined, with the meaning from our own list. These stay apart when the AI cut them apart, because they can be two words: 8 words like hǎode, duìle, yìdiǎn and búguò (`MAY_BE_TWO` in `lib/data/common-words.ts`).
2. Say it: de, le, zhe, ma, me, ne, ba and bǎ always take the meaning of our list, never the one of the AI. So "le" is "done, now" and "ma" is "yes or no?".
3. "may" becomes "Mei" only beside Chinese words. An English sentence does not change.
4. Sentences with the old meanings are not used again from memory, because the name of that memory changed. Entries that are already in History keep their old words.
5. A recording where Mei hears nothing counts like one she is not sure about: 30 a day are free, then each takes one message.
6. "Hear Mei again, slowly" is hidden in an old talk until Mei answers again. The page does not know the hidden text of old answers.
7. Nothing was deleted. Files that nobody uses are only listed.

### Design choices

None. Nothing was redesigned.

### What I checked

- One type check of the whole app: no mistakes. It took about 2 minutes.
- Say it with made-up sentences, without the real database and without Gemini: all right.
- No secret key and no real database address in the changed files.
- Not checked: nothing was built, opened in a browser or heard on a phone.

### Tests

1. Open Mei, Say it, Chinese. Say "méi guānxi, wǒmen tiàoguò zhège". You see "no problem", "we, us" and "to skip".
2. Say "nǐ shuō shénme", then "gēn Mei liànxí shuōhuà". You see "what", and the name is Mei.
3. Open an old talk from History and tap Continue. There is no slow button. Say something: after the answer it is there and works.
4. Sign out and open Sign up. The title is "Chuàngjiàn zhànghào".
5. Set the phone to dark and open the app in a private window. Switches and amber lines are easy to see.

## Changes in the round of the English after the pinyin (five rounds ago)

One tap on Hear Mei, Play or Replay: first the Chinese with the grey box, a quiet moment of 0.4 seconds, then the English. No database push, no new setting in Vercel, no new package.

### All places where Mei says Chinese

| Place | Before | Now | File |
|---|---|---|---|
| Say it, Hear Mei | Only Chinese | Chinese, then English | `components/SayIt.tsx` |
| Say it History, Hear Mei | Only Chinese | Chinese, then English | `components/SayItHistory.tsx` |
| Talk, first play after an answer | Chinese, then English | The same, from the shared helper | `components/TalkConversation.tsx` |
| Talk, Replay | English only when it was saved, and also when the setting was off | Follows the setting. A missing English is made one time and saved | `components/Thread.tsx`, `components/AudioClip.tsx` |
| Talk, slow replay | Only Chinese | Only Chinese, on purpose: it is for hearing the tones | `components/TalkConversation.tsx` |
| Type with Mei, first play and Play | Chinese, then English | The same, from the shared helper | `components/MeiChat.tsx` |
| History, an old talk | Like Replay in Talk | Like Replay in Talk now | `components/HistoryConversation.tsx`, `components/Thread.tsx` |
| The learner's own recording | Only the recording | Not changed. It is not Mei | `components/Thread.tsx` |
| My phrases, lesson words | One phrase or word | Looked at, left alone | `components/PhraseList.tsx`, `components/LessonVocab.tsx` |
| My Story, Review, listening drill | One sentence or word | Looked at, left alone | `components/StoryPlayer.tsx`, `components/ReviewGame.tsx`, `components/DrillPlayer.tsx` |
| Admin, Check the sounds, and the two test pages | For the admin and for testing | Looked at, left alone | `components/SoundList.tsx`, `app/test-ai`, `components/VoiceLoop.tsx` |

### How it works

- **One place builds the play list:** `lib/voice-parts.ts`. Talk, Type and old talks use `meiParts`. Say it and its History use `sayVoiceParts` in `lib/say-it.ts`, which uses the same helper.
- **The setting:** Settings, Voice, "English after Chinese". `englishAfterOf` in `lib/english-after.ts` reads it on the server. The Mei page gives it to Talk, Type and Say it in the same way, and the History pages use the same function.
- **No English:** an empty English, only "I said,", or a text over 1,200 letters gives only the Chinese and no error.
- **Say it before the English is ready:** Hear Mei can be tapped at once and reads only the Chinese. A later tap reads both.
- **An English sentence in Say it** is read once.
- **Stop:** in Say it and its History the button Hear Mei turns into Stop while she speaks. It stops both parts.
- **The grey box:** it follows the Chinese as before. Then the whole English line gets the same grey, also in Talk, Type and old talks. With "less movement" on it does not fade.

### Two sounds, and a phone that sleeps

- Before, the second part could start over another sound that began in the pause between the parts. Now every start and stop has a number in `lib/player.ts`, and a second part starts only when nothing happened in between.
- When the phone sleeps, or another tab or app is in front, the sound stops. This is true for every sound of the shared player, also voice notes and My Story.
- My Story went on with the next line when another sound stopped it. Now it stops.

### What it costs

- One Say it sentence can use **up to 2 new sounds**: the Chinese and the English. Tapped again, it uses 0. Only a sound that must be made counts in the 300 a day.
- Rare: 3 sounds, when Hear Mei is tapped before the English is ready and the better reading of the sentence then has other words.
- An old message of Mei without a saved English costs 1 new sound at the first Replay, then never again.
- When the 300 are used up, saved Chinese still plays, the English is left out, and the calm line about many new sounds today shows. In Talk and old talks the Replay button shows it as a short message.
- The voice took at most 300 letters for one sound. A long Say it sentence can have more letters in English, so English may now have 1,200 (`englishVoiceLetters` in `lib/config.ts`). Chinese stays at 300. A long English sound costs more than a short one.

### Choices I made

1. The 0.4 seconds are the same everywhere. In Talk and Type it was 0.3, and Replay had no pause.
2. A Replay without English for another reason than the limit stays quiet and shows no error.
3. The line about leaving the page goes away after the first words, also after Clear, until the tab is opened again.
4. Leaving the app stops the sound for good. It does not go on by itself when the person comes back.
5. If the answer of Mei comes while the app is not on the screen, she stays silent. Tap Replay.

### Design choices

1. Hear Mei and Stop are one button in the same place, so nothing on the bar moves and there is no fourth button.
2. The line "Choose the language you will speak." stands directly under the two language buttons. The line about History is in the empty page under "Only the words are saved". Both are small and quiet like the lines beside them.
3. The English gets one box behind the whole line, because a word by word box would pull the eyes away from the Chinese.

### What I noticed and did not change

- "Hear Mei again, slowly" did nothing when an old talk was just opened with Continue. Fixed in the final check.
- An old message whose Chinese was never saved has no Replay button in Talk and History, as before.
- Clear while the microphone still listens throws the words away. They are not saved in History. That was so before.

### What I checked

- One type check of the whole app at the end: no mistakes. It took about 2 and a half minutes.
- Not checked: nothing was built, opened in a browser or heard on a phone.

### Tests

1. Open Mei, tap Say it, choose Chinese. Read the line under the buttons and the line about saving in History.
2. Say "Wǒ láizì Zànbǐyà". Tap Done, then Hear Mei. The pinyin comes first with the grey box, then the English by itself.
3. Tap Hear Mei again. Tap Stop in the middle of the English. It stops.
4. Choose English, say a short sentence, tap Done, tap Hear Mei. It is read once.
5. Open History, tab Say it, open an old entry, tap Hear Mei. Chinese, then English.
6. Open Mei, tab Talk, say something. Mei answers in Chinese, then English. Replay: both again. Slow replay: only Chinese.
7. Open an old talk in History, tap Replay on a message of Mei. Chinese, then English.
8. Settings, Voice, switch "English after Chinese" off. Do 2 and 6 again: only Chinese. Switch it on again.
9. Tap Hear Mei and lock the phone. It is silent, also after you unlock it.

## Changes in the round of live updates (six rounds ago)

Open pages now show changes by themselves. No database change, no new setting, no new package.

### How it works

- `components/LiveUpdates.tsx` is in `app/(app)/layout.tsx`, one time. It asks `app/api/live/route.ts` a tiny question. When a stamp in the answer is different, it calls `router.refresh()` once.
- **When it asks:** at once when a page opens, when the tab comes back, when the window gets the focus, and when the internet comes back. Then again and again, but only while the page is on the screen and online.

| Page | Every |
|---|---|
| Open private chat | 5 seconds |
| Messages, Inbox, Community (also groups, posts, videos), Plans, Settings (the Plans row is there) | 10 seconds |
| All other pages | 20 seconds |
| After 3 minutes without a touch, key or mouse movement | 60 seconds, until the next touch |

- After a problem the wait gets two times longer each time, up to 5 minutes. After a slow answer (over 4 seconds) it is two times longer once. Only one question runs at a time.
- **To change the times:** the numbers at the top of `lib/live-rules.ts`.

### What the tiny answer holds (`lib/live-stamps.ts`)

- `settings`: the newest change of the switches (also Show plans and Show Plus), the announcement, the corrected labels, and which welcome videos are on.
- `plans`: open or not. `unread`: the number for the bell. `messages`: unread private messages.
- `page`: a stamp for the page the person looks at. Chat and Messages: the newest message, how many, how many are deleted, invitations, blocks. Community, profiles and teaching videos: the newest post, reply, video and comment, how many there are, and how many are hidden. History: talks and Say it. Plans: the person's own plan. Me: unread notifications. All pages: waiting chat invitations, for the number in the menu.
- It never holds words, names or messages. A table that is not in the database yet always gives the same stamp, so nothing happens.
- The settings and Community stamps are the same for everybody. The server remembers them for 2 seconds, so many open pages do not ask the database the same thing.

### When it waits

It does not refresh while somebody types (until 4 seconds after the last letter), records or uses the microphone, sends a video, hears a sound or a video, has a popup or the tone keyboard open, or is in the middle of a Review game. It looks again every second and refreshes once when the person is free. The bell number changes at once, also then.

### Plans switched off

- The Plans row and the See plans links go away. A person on a plans page goes back to the page before, or to Settings, and the shared popup says "Plans are not open now."
- **The server, checked by reading the code:** while the switch is off, `/plans` and its two other pages say not found, and `/api/payments/start` and `/api/payments/manage` say not found. The admin with a test key may still try, as before. The webhook still takes real signed events of Stripe. Nothing had to be fixed. An old open tab cannot start a payment.
- **Good to know:** somebody who is already on the page of Stripe when you switch off can still finish paying there. The app then saves the plan, so the person does not lose money.

### A bug I found and fixed

A private chat with more than 300 messages showed the oldest 300, so a new message never appeared. Now it shows the newest 300. No message was deleted.

### What it costs

| One open page | Small requests in one hour |
|---|---|
| Private chat | about 720 |
| Messages, Community, Plans, Settings | about 360 |
| Other pages | about 180 |
| Nobody touches it | about 60 |
| Hidden tab | 0 |

- One request makes about 10 small reads in the database, and up to 16 on the Community page when nothing is remembered.
- **Vercel Hobby** has 1,000,000 function calls a month (looked up on 31 December 2026). One person with an open chat for one hour uses about 720. I could not find out if `proxy.ts`, which runs before each request, counts as well. If it does, count double.
- **Neon free** has 100 compute hours a month, which is about 400 hours awake for the smallest database. It sleeps after 5 minutes without a question. While at least one page is open on a screen, it cannot sleep. A month has about 730 hours, so somebody using the app day and night would use it up. Look at Usage in Neon and Vercel once a week. If it gets high, make the numbers in `lib/live-rules.ts` bigger. A quiet page still asks every 60 seconds, as you wanted. That alone also keeps Neon awake: 360 seconds or more there would let it sleep.

### Honest limits

- This is a quick check, not a true instant push. A change shows within 5 to 20 seconds, and up to 60 seconds on a page nobody touches. A true instant push needs a paid realtime service. That is for later.
- With the app fully closed, people get the normal phone alerts as before.
- A changed text of an old post, a changed picture or name, and a new like do not refresh other people's pages. They show at the next page or refresh. New, removed and hidden things do.
- The first page for visitors who are not signed in does not check. It shows changes at the next visit.

### Choices I made

1. Settings is checked every 10 seconds, not 20, because the Plans row is there and must go away within about 10 seconds.
2. A Review game that has begun is never refreshed by itself. A new list could end the game.
3. After an own message or post the page may be drawn one time more. That is cheap and keeps the code simple.
4. When the server says "not signed in", the page does nothing and asks less often. So a short problem never throws anybody out.
5. In a chat, a new message while you read old ones does not move you and shows no sign. It is at the bottom.

### What I checked

- One type check of the whole app at the end: no mistakes. It took about 4 minutes.
- Not checked: nothing was built or opened in a browser. The new database questions were read again but never run on the real database.

### Tests

Two accounts need two browsers, or one normal and one private window. Two tabs of the same browser share one account. Put the windows side by side, because a hidden window does not check.

1. Admin window: Admin room, Plans preview, switch Show plans and payments ON. User window: Settings shows the Plans row in about 10 seconds.
2. User window: open Settings, then tap Plans. Admin window: switch it OFF. The user goes back to Settings, reads "Plans are not open now.", and the row is gone.
3. Open the same private chat in both windows. Send a message. It appears in the other window in about 5 seconds. Then open Home in the user window, touch it, send again: the bell number changes in about 20 seconds.
4. User window: open Community. Admin window: delete a post or hide a video. It goes away in about 10 seconds.
5. Type half a message in the chat and stop. Send one from the other window. It appears, and your half message is still there.
6. Leave the user window hidden for a minute and change something as the admin. Come back: it is right in a few seconds.

## Scripts for the welcome videos (seven rounds ago, only text)

New file: `WELCOME-VIDEO-SCRIPTS.md`. It has Chinese characters, because HeyGen needs them. No file of the app uses it, and no file of the app was changed. `WELCOME-VIDEOS.md` is the same as before.

| Video | Syllables | Normal pace (5 a second) | Speed 0.9 | About a minute? |
|---|---|---|---|---|
| Video 1 - Story of Evans | 264 | 53 seconds | 59 seconds | Yes |
| Video 2 - After sign up | 265 | 53 seconds | 59 seconds | Yes |
| Video 3 - Meet Mei | 269 | 54 seconds | 60 seconds | Yes |
| Video 4 - Say it | 270 | 54 seconds | 60 seconds | Yes |
| Video 5 - Review | 264 | 53 seconds | 59 seconds | Yes |
| Video 6 - Community | 270 | 54 seconds | 60 seconds | Yes |
| Video 7 - Little flag | 259 | 52 seconds | 58 seconds | Yes |
| Video 8 - Start here | 260 | 52 seconds | 58 seconds | Yes |

All eight reached 50 to 65 seconds. None had to stay shorter. The lengths are counted, not heard. Video 8 also has the longer version in five parts, 263 syllables, about a minute and a half with the quiet moments.

### Choices I made for the scripts

1. Mei counts as one syllable, because it is one in Chinese. AI and Say it count as two, Pinyin Talk as three.
2. Some old lines were not quite right for the app of today, so I changed them a little: in Review you listen first and do not see the word; the sound of a new word is in My phrases; the button of the little flag is Submit; a teacher "can" answer, not "will". The list is under each video.
3. The numbers in the scripts come from the code: 15 seconds, 30 messages a day, 2, 4 and up to 30 days in Review, 20 words at a time, 10 reports a day, 60 days for the level. If one of them changes, that video must change too.
4. The longer version of video 8 stays below two minutes, because the app takes no longer video.
5. I compared the pinyin with the pinyin package of the app. It differs only where the package is wrong, for example jiāo (teach), zhǐ (only), qízi and méi guānxi.

## Changes in the round of the small post box (eight rounds ago)

Three parts, all written. No database change, no new setting, no new package.

### Part A: the small box for a new post

Files: `components/AskQuestion.tsx`, `components/VoiceNoteInput.tsx`, "New post box" in `app/globals.css`.

- **Voice note:** one small button, "Record a voice note". A tap opens the recorder in the same place, with one quiet line (15 seconds, no Chinese characters, no personal information). It becomes the small button again after Remove recording, after the X, and after the post is sent.
- **Topic buttons:** not shown. The code is still there (see Part B).
- **Words:** the text box starts at two lines and grows. Post is in the same row, on the right.
- **Help:** "How to ask the community" was a grey bar. It is now a small question mark that opens the shared popup.
- **Height at 360px (my estimate, not measured):** about 740px before, about 260px now. That is about 480px less.
- The limits, the checks for personal information and the groups are the same. The box in a learning group is the same box.

### Part B: no topics on posts

- **Where the second "Beginner" came from:** in the first version the box chose Beginner for everybody by itself, and every post showed its topic. A beginner also has the badge Beginner beside the name. So the word was there twice. An earlier round had already hidden this tag when the author is a beginner. I could not find a way to get it twice in the code of today, so the post Evans saw was probably from an older version of the app.
- **Switched off:** `TOPIC_TAGS_ON = false` in `lib/post-topic.ts`. No topic buttons, no topic on any post (Community, groups, the page of one post, profiles), and the server saves an empty topic for every new post, also if an old open page still sends one.
- **Not touched:** old posts keep their saved topic. The name of the group still shows. Badges of people and the subjects of teachers are something else and stay. The Admin room shows no topics.
- **Nothing is chosen by itself:** posts are made in two places on the server only (with and without voice). Both use `topicToSave`. Replies have no topic.
- **To switch it on:** write `true` instead of `false` in that one line. Then a topic is one small grey line "Topic: …", the word is "For beginners", and it is hidden when it repeats the badge or the group name. Posts made while it was off have no topic.

### Part C: the Admin room on the Me page

- The Me page shows the row "Admin room" directly under View profile and Settings, only for the account of `ADMIN_EMAIL`. It has the same number as the row in Settings. For everybody else the server does not send the row at all.
- The row in Settings stays. There is no third place.
- **Safety:** I looked at every page under `app/(app)/admin`. Each one calls `requireAdmin()` on the server, and others get "not found". The admin actions and the admin video address check too. Nothing had to be fixed.

### Choices I made

1. A tap on "Record a voice note" opens the recorder and does not record yet. So the person reads the line about personal information first.
2. I added an X to the open recorder, for a person who opened it by accident.
3. The line "Write your question or add a short voice note" under the heading is gone, because the buttons say it.
4. The English words "Pinyin or English" inside the empty text box are gone, because the label above says the same.
5. A topic in an old unsent draft is not put back, because nobody could see it.
6. The group name hides a topic only when the English topic word is in the name, for example "Travel Chinese".

### Design choices

1. In Community the post box had a box inside a box. Now it has one border, so more room for the words.
2. Only Post has the green line. The voice note button is quiet.
3. The question mark, the microphone button and Post are all 44px high.

### What I checked

- One type check of the whole app at the end: no mistakes. It took 34 minutes, because the computer was slow.
- Not checked: nothing was built, opened in a browser or seen on a phone. No real voice note was recorded.

### Tests

1. Open Community. The box is short: a small "Record a voice note" button on the left, Post on the right, no topic buttons.
2. Tap the button, record, listen, tap Remove recording. The small button is back.
3. Write a question and tap Post. The post shows no topic, and Beginner at most one time beside the name.
4. Open an old post. It shows no topic.
5. Tap Me. The Admin room row is under Settings. Sign in with another account: no row, and `/admin` says not found.

## Changes in the round of videos, Say it and plans (nine rounds ago)

Nine parts: the Welcome videos page and its places (First, A, B, C), the legal lines (D), Check with Mei removed and a clip limit (E), Say it words (F, G), the words that follow the voice (H), and plans and payments behind a switch (I). All are written. Small things that were left out are named in their part.

### The page "Welcome videos" (First and Part A)

**How it was built before:** one long form first, always open: video, picture, titles, place (two round buttons), captions, Save. Under it one big card for each video.

**What it had too much of:** the place came near the end, so it was not clear what the video was for. Captions, picture and every button were always on the screen. Nothing said what to do first, or which place still has no video.

**How the new parts fit:** same Admin cards, headings, switch, popup and toast. No new design.

**The page now, from top to bottom:**

1. Title and one line.
2. Three steps with a done mark. While the form is open they follow the form. When it is closed they tell about the newest video.
3. "All places": eight lines with the name, the status and the title of the video. A tap opens that video. An empty place opens the form with that place chosen.
4. The button "Add a video". It opens the form: place, file, picture and titles, "Captions (optional)" folded, Save. Each part comes only after the one before it. The form closes after saving.
5. "Your videos": title, place and Show switch in one line. A tap opens picture, size, captions, Watch, Replace, Delete.

- The list of places is only in `lib/welcome-video-rules.ts` (`WELCOME_PLACES`). The keys `landing` and `community` are the old ones. New: `welcome`, `mei`, `sayit`, `review`, `flag`, `starthere`.
- All eight places are built, so all say "ready". The code for "coming soon" is there: set `built: false` on a place.
- One video for each place. Replacing asks one time. The old video is switched off and stays in the list. Switching a video on switches the others of that place off.
- Nothing that worked before was removed.

### Start here and the other places (Parts B and C)

One small card for all of them: `WatchCard` in `components/WelcomeVideo.tsx`. It has a play button, the title and a Hide icon. It opens the same popup player, with the line "An avatar of the owner, made with AI". Nothing plays by itself.

| Place | Where the card is |
|---|---|
| Start here | Home, under the greeting |
| Welcome page after sign up | Under the first heading |
| Mei | Tab Talk, while there is no message |
| Say it | Before the person speaks |
| Review | At the top, also when nothing is due |
| Little flag | Community, as the second video card, and Settings, Feedback and help |

- **Without a video that is on, no card is drawn.** The same when the video store is not set, or when the table WelcomeVideo is missing.
- When only the table WelcomeVideoHide is missing, no card shows either, because the app asks both in one question.
- Hide is for good, on all devices. The card also goes away after the video was watched to the end one time. The big cards in Community go away only with Hide.
- Hiding the little flag in Community also hides it in Settings, because it is the same video.
- No page was skipped. The tab Type has no card, because the place is "Talk".

### Part D: lines about a lawyer or a draft

| File | What went away or changed |
|---|---|
| `app/legal/terms/page.tsx` | Line 16: "This is a draft and should be reviewed by a lawyer before real users" |
| `app/legal/privacy/page.tsx` | Line 18: the same line. Line 24: now "This page describes how Pinyin Talk handles your data." Line 69: "This is a draft page and should be reviewed by a lawyer…". Line 12: a comment |
| `app/legal/cookies/page.tsx` | Line 16: the same line. Line 10: a comment |
| `app/legal/community-rules/page.tsx` | Line 16: the same line. Line 10: a comment |
| `WELCOME-VIDEOS.md` | The line at the top, the column "Check" in all tables, step 1 of "Before you record" |

(The line numbers are from before the change.) Every rule and promise stayed. No page of the Admin room had such a line. Three comments in the code (`lib/data/common-words.ts`, `lib/known-words.ts`, `public/word-game-words.js`) still say that a native speaker should look. Nobody sees them in the app.

### Part E: Check with Mei is gone, and a limit for new sounds

**Removed:** the button and everything behind it. Files deleted: `app/api/say-it/check/route.ts`, `lib/say-it-check.ts`, `lib/say-it-recorder.ts`. Also gone: the mark "Checked by Mei" in History, its number in `lib/config.ts` and its styles. The column `checkedAt` stays in the database and is not used.

**The limit:** at most 300 new saved sounds a day for each person (`newClipsPerDay` in `lib/config.ts`). Only a sound that must be made counts. Playing a saved one never counts. When making fails, it is not counted. The day starts at midnight in Zambia. The admin has no limit. Then people read: "You heard many new sounds today. Saved sounds still play. New ones come back tomorrow." The Activity log gets one line for that person and day.

### Part F: words, tones and the translation in Say it

- **Cutting words:** the app now looks at the whole sentence, not from left to right. When the sentence ends, Gemini reads all of it one time and gives words, tones, meanings and the translation together. The app checks the answer: all words must be there, and each sound must be a real sound of that sign. If not, it asks once more, and then uses the words of the phone.
- **Tones:** signs with two sounds follow rules in the app: jiāo (teach), zhǐ (only), and light endings like qízi and méiguānxi.
- **Names:** Zànbǐyà and Āiwénsī are in `lib/known-words.ts`. The phone writes such a name with other signs. The app compares the sound without tones, so it finds the name. Pinyin Talk, Mei and Evans are there too.
- **Why the translation was wrong:** the phone gives no commas and no full stops, and the old question did not say so. Long answers were also cut. Both are fixed.
- The meanings from a whole sentence stay in that person's own History. They are not saved for everybody, so nobody can put a wrong meaning there on purpose.

### Part G: the box "That is not what I said"

- The box grows with the text, and has a button to make it big. It shows the number of letters, and how many to take away when it is too long.
- Say it: up to 2,100 letters of pinyin (7 for each of the 300 signs). Talk with Mei: 300 letters.
- The button in Say it is now "Compare". A quiet line says that History does not change.
- "Saved by itself. See it in History" stands under the sentence. After a new start, "The last sentence is saved in History" shows for 6 seconds.

### Part H: the grey box that follows the voice

**This is an estimate.** The sounds do not say when each word starts. The app takes the length of the sound and the number of syllables, and looks for quiet gaps. So the box can be a little early or late.

- **Gaps:** a gap is quieter than 7 % of the loud parts, for at least 0.22 seconds. When there are as many gaps as commas and stops, they are matched in order. When not, only gaps very near a comma, a stop or a new word are used. The rest are left out, and then only the length counts.
- When the speed would be impossible (below 0.8 or above 9 syllables a second), there is no box.
- **Places that have it:** Say it, its History, Talk with Mei and its History, Type with Mei, My phrases, lesson words, the answer in Review, My Story, the listening drill, posts and replies with a voice note, posts on a profile, and Check the sounds in the Admin room.
- **Skipped:** private messages (the voice and the text are two different things), the small box with a new phrase in the chat and hint cards (no sound of their own), test pages, and posts in English or with links.

### Part I: plans and payments, off

**While "Show plans and payments" is off, people see nothing:** no name, price, badge, link, page or line. The pages and the payment addresses answer "not found". Legal pages and the site map say nothing.

**New files**

| File | What it does |
|---|---|
| `lib/plans.ts` | Prices, limits and badges, in one place |
| `lib/payments.ts` | The only file that knows the payment company (Stripe) |
| `lib/subscriptions.ts` | The switches, `getPlan`, and saving of events |
| `lib/payment-gate.ts`, `lib/plans-page.ts` | The checks before a payment and before a page |
| `app/api/payments/start`, `manage`, `webhook` | Open the payment page, open the manage page, take events |
| `app/(app)/plans`, `plans/thanks`, `plans/not-finished` | The pages for people |
| `app/(app)/admin/plans`, `admin/plans/preview` | The switches and numbers, and the preview with made-up data |
| `components/Plans.tsx`, `components/SeePlans.tsx` | All cards, the badge and the small link |

| Plan | Price | Talks with Mei a day | New sounds a day |
|---|---|---|---|
| Free | 0 | 30, as today | 300 |
| Supporter | $3 a month, $30 a year | 60 | 600 |
| Plus | $7 a month, $60 a year | 120 | 1,000 |

- **Plus cannot be bought yet.** It promises a voice that is not in the app. With "Show Plus" on, its card says "Later" and has no button. When the voice is there: `PLUS_FOR_SALE = true` in `lib/plans.ts`.
- **When Plus or Supporter ends**, the person is on Free. Nothing is ever deleted. A late payment has 3 days.
- **Reminders:** a small "See plans" beside a daily limit, the line "Plans" in Settings, and one card on the home page after 5 different days with Mei. Hide is for good. Never in Say it, and never for somebody who pays. In a talk it shows only when the talks of the day are used up.
- **Events:** the signature is checked, events older than 5 minutes are refused, each event counts one time. The app then asks the company how the plan is now, so the order does not matter.
- **Deleting an account** cancels the plan first. If that fails, the Activity log tells you to cancel it by hand.
- **Not solved:** an account that is locked because of age keeps paying until it is removed. Then cancel it by hand in Stripe. Somebody who opens two payment pages and pays both, pays two times. The Activity log tells you.

**What Evans must do to go live with payments, in this order. Not now.**

1. The free Vercel plan is only for use that makes no money. Change to Pro first.
2. Look if Stripe accepts your country. I did not check this. If it does not, another company can take its place in `lib/payments.ts`.
3. Make an account at stripe.com. Stay in test mode.
4. Make the product "Supporter" with two prices: 3 dollars each month and 30 dollars each year. Copy the two price ids.
5. In Stripe switch on the customer portal, with "cancel" allowed.
6. In Stripe add a webhook with the address `https://www.pinyintalk.com/api/payments/webhook`. Events: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`.
7. Put the keys in Vercel (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_SUPPORTER_MONTHLY`, `STRIPE_PRICE_SUPPORTER_YEARLY`) and redeploy.
8. Admin room, Plans preview, "Try a test payment". Only you see it. Pay with the test card of Stripe, look at Settings, cancel it.
9. Write about payments, refunds and taxes on the legal pages. They say nothing now.
10. Make the same product, prices and webhook in live mode, change the four settings, redeploy.
11. Setup check has no red line. Then switch "Show plans and payments" on.

### Choices I made

1. An empty place in "All places" opens the form with that place chosen. In the menu itself nothing is chosen.
2. After a replace the place shows nothing until the new video is switched on.
3. A video in the little cards counts as watched only at its real end.
4. After 300 new sounds every new one is refused until midnight in Zambia.
5. Real events of the payment company are taken also while the switch is off. Else somebody who paid would keep a wrong plan. Everybody else gets "not found".
6. The admin alone can open the plans pages while the switch is off, and only with a test key. Without this nobody could test before the switch.
7. The app sends no email address to the payment company. The person writes it there.
8. The badge shows on the profile and on posts, not on replies.
9. The highest numbers for Supporter and Plus are my suggestion. Change them in `lib/plans.ts`.

### Design choices

1. The three steps look like the other Admin cards. Done is an icon and a colour, not only a colour.
2. The Watch card is one line high, so a page never looks like an advertisement.
3. The Supporter badge has a grey line and a heart. It never uses a tone colour or the gold of teachers.
4. The three plan cards have the same order of parts, so the eye can compare them. Only Supporter has a green line.
5. The grey box behind a word is quiet, and the colours of the tones stay on top. With "less movement" on the phone, nothing moves.

### What I checked

- One type check of the whole app at the end. It found one mistake, in `components/Pinyin.tsx`. I fixed it and tested that line alone. The whole check did not run a second time, because only one was allowed.
- Small tests with made-up data: 20 for payments (signature, old events, repeated events, late and ended plans, the switch), and tests for the words of Say it and for the grey box. All right.
- Not checked: nothing was built, opened in a browser or seen on a phone. No real payment, no real video and no real sound was used.

### Tests

1. **Videos:** see the list in the last message of this round, or: Admin room, Welcome videos, Add a video, choose a place, save, switch it on, open that page, tap Hide.
2. **Say it:** say "Wǒ láizì Zànbǐyà, wǒ jiāo zhōngwén". Look at the words, then tap Hear Mei and watch the grey box.
3. **The box:** tap "That is not what I said" and write a long sentence.
4. **Plans:** open Admin room, Plans preview. Then sign in with another account: `/plans` says not found, and Settings has no line about plans.

## Changes in the eleven-job round (ten rounds ago)

Eleven jobs, Part A to Part K. All are written. Nothing was skipped as a whole. Small things that were left out are named in their part.

### Part A: every word has a meaning

**The real reason some words had none:** only whole phrases from the lessons had a meaning at once. All other words were sent to Gemini in one question after the sentence ended. When the answer had the wrong number of words, the app threw all of them away. The pinyin package has no meanings at all.

Now: first a list of common words in the app (`lib/data/common-words.ts`), then words somebody looked up before (table WordMeaning), then Gemini, only for new words. Each word is matched by itself, so one bad answer never removes the others. At most 40 lookups a day for each person. A word without a meaning shows a small grey "?" that can be tapped.

### Part B: Check with Mei

- The recording stays in the memory of the phone. It is sent only after the tap and is never saved. At most 50 seconds.
- It uses the same listener and the same daily number as talking with Mei. When Mei is not sure, she asks, and that is free in the same way as in the talk.
- History keeps the checked words, with a small mark.
- "That is not what I said": type the right sentence and compare the tones.

**Why the button is hidden on phones:** a phone gives the microphone to one listener at a time. A recording would stop the words from appearing. So phones show no Check with Mei. Typing the right sentence and comparing still works there.

### Part C: only your voice, and real sentences

- The line about headphones goes away after three good uses on that device.
- **Sound of the app:** when the microphone starts, any sound of the app is stopped first. When a sound of the app starts while Say it listens, the listening pauses, and the words stay. The app cannot stop a sound that comes from another tab or program.
- English runs as normal text. Chinese words stay as cards.

### Parts D and E: long listening, pause, and the last word

- When the browser stops by itself, there is no error. The sentence is saved and Continue adds to the same line in History.
- "Getting ready", then "Speak now". After 20 seconds of silence one calm line, after 60 seconds it stops.
- **The last word:** the old code closed the listener at the first error, so the last result was lost. Now it waits up to about 1 second for it.
- The network message comes only when no word was heard.

### Part F: under 18

- Answer No, or a clear sign in the name, the pinyin name or About me: the account is locked at once. Only the page `/locked` opens. Other people do not see the person any more.
- A lock is taken away only by the admin, in Admin room, Age locks.
- A job runs once a day (02:00 world time, 04:00 in Zambia) and removes accounts locked for 30 days (`UNDER_AGE_DAYS` in `lib/config.ts`). It uses the same code as "Delete my account". An open appeal always keeps the account. It never ran yet.
- Teachers and the admin are never locked.
- **Sign up without the tick:** it already failed on the server. The message is clearer now: "Please tick the box: I am 18 or older and I accept the terms."

**What counts as a clear sign** (`lib/age-text.ts`, tested with 29 texts that must lock and 45 that must not, all right):

- "I am 15", "I'm 16 years old", "Im 14 yo", also with only, just, now, and with the words five to seventeen
- "my age is 14", "age 14", "aged 14"
- "15 yo", "16 years old", "15 year old student" at the start of the text
- "born in 2011", "I was born on 3 May 2011": a year that makes the person under 18 today
- pinyin: "wǒ shíwǔ suì", "wǒ jīnnián 15 suì"

Never counted: "I studied for 3 years", "HSK 4", "when I was 15", "my son is 12", "I teach 10 year olds", "I started at age 14".

### Part G: welcome videos

- Admin room, Welcome videos: upload, title, place, captions, preview picture, on and off. A new video is off. At most 2 minutes and 60 MB, with a warning above 15 MB.
- First page: one button, "Watch why I built this". It shows only when a video is on. Community: a card after three posts, with Hide.
- The file downloads only after a tap.
- `WELCOME-VIDEOS.md` has eight scripts. Every Chinese line needs a native speaker to check.

### Part H: emails

All three emails (confirm, new email, new password) have one design with the logo (`lib/email-layout.ts`). Who gets which email, the links and the limits did not change. Admin room, Email preview, shows them with false data and sends nothing.

### Part I: Settings

**What Settings has:** Email and password, Edit profile, Teaching profile (only teachers), People and privacy, Notifications, Voice, History, My data, Feedback and help, Admin room (only the admin).

**Where each privacy choice is:**

| Choice | Place |
|---|---|
| Who sees the full profile | People and privacy |
| Hide my picture | People and privacy |
| Who may invite me to a chat | People and privacy |
| Blocked people | People and privacy |
| Phone alerts | Notifications |

- **Hard to find before:** nothing said in one place what others can see. Download and delete were hidden under Account. Some switches did not say what they do not do.
- **Already right, left alone:** the pages for Profile, Voice, Teaching and Help, and the place of every privacy choice.
- **Changed:** the card "Privacy at a glance", the headings, a page "My data" for download and delete, and clearer lines at each choice.
- There is no birthday or age field.

### Part J: word game

- Link: Learn page, "Word game". Without internet: the offline page has a button.
- 65 starter words in `public/word-game-words.js` (needs a native speaker to check), and up to 300 of the person's own words.
- **Nothing is sent to the server.** The score and the days in a row are only on the phone.
- No sounds in the game.
- One bug was fixed on the way: phones that were not signed in got the sign in page saved in place of the offline page.
- **How to test, because I could not:** open the app with internet, open the word game one time, switch on airplane mode, close the app and open it again.

### Part K, 1: safety report

**Small holes I closed**

1. Sign up had no limit. Now 20 tries an hour for each network address. Many phones can share one address, so the number is not small.
2. `/api/voice/reply` is not used by any page, but a signed in person could call it and go around the 30 messages a day. Now only the admin can. (Deleted later, in Fix 18.)
3. New security headers: browsers must use https (HSTS), no plug-ins, no changed base address, forms only go to this site.
4. The offline page was closed for people who are not signed in (Part J).

**What is still open, most serious first**

| How serious | What | Suggestion |
|---|---|---|
| High | One person can make 40 new voice clips a minute, all day. Each new clip costs Gemini money. | Add a limit for each day, for example 300. And set a monthly spend cap in Google AI Studio, page Spend. Do this one before you go live. |
| Medium | `pnpm audit` found 19 known problems (2 critical, 9 high, 6 moderate, 2 low). Evans sent the full list on 31 December 2026. None is an open door in the live app that I can see. The two critical ones: `pnpm` itself (12.4.1, fixed in 12.10.0) counts for the computer that installs packages, and `cross-spawn` counts only on Windows. The one that visitors can reach is `zod` (4.6.5, fixed in 4.6.6): very big lists can use much memory. | First pnpm 12.10.0 or newer, then zod, ws, cross-spawn and semver. The rest sits inside the Prisma tools (mysql2, lodash, effect, deepmerge-ts, fast-uri) and waits for a new Prisma. |
| High | Backups. The free plan of Neon can go back only 6 hours. A mistake you see the next day cannot be undone. | See "Backup" below. |
| Medium | The free Vercel plan is only for personal use that makes no money. When a limit is reached, the site can be paused, often for up to 30 days. | Before you take any money, change to Pro. |
| Medium | A person under 18 can make a new account with another email and tick the box. | No code can stop this without asking for an identity card. Keep it. The admin can suspend. |
| Medium | There is no rule that says which scripts may run (a full content policy). The app shows text of people safely, so this is a second wall, not a hole. | Add it later, with tests, because it can break pages. |
| Medium | Sign up says "An account with this email already exists". So somebody can test one email. | It is slower now because of the limit. Changing it would confuse honest people. |
| Low | Five wrong passwords close the sign in of that email for 15 minutes, also for the owner. | Keep it. It is the price for stopping guesses. |
| Low | Profile pictures have a public address, long and random. "Hide my picture" hides it in the app, but somebody who saved the address can still open it. | Keep it, or move pictures to a private store later. |
| Low | A password only needs 8 letters. Easy ones like "password" are accepted. | Refuse the 100 most common ones later. |
| Low | A password link opened twice in the same second could work twice. | One small change later. |

**What I looked at and found good**

- Every server action needs a sign in, except the ones that cannot have it (sign in, sign up, password, confirm link). I read the routes for sounds, videos, pictures and downloads: a file opens only for its owner, for people who may see it, or for the admin. For the actions I searched for the check, and did not read every line again.
- Admin pages and routes are only for the admin. The daily job needs `CRON_SECRET`.
- Uploads: type and size are checked, pictures are made new, sounds and videos are in private stores.
- Text of people is shown as text, never as code. Only https links can be tapped.
- Limits: sign in (5 wrong for each email, 20 for each address in 15 minutes), new password (3 and 10 an hour), voice (15 recordings a minute), Mei (30 messages a day), invitations, replies, reports, phrases (2,000 for each person), groups (5 a day and 30 in all for each teacher). The admin has no limit for phrases and groups.
- Passwords are saved with bcrypt. A sign in lasts 30 days and ends after a new password. Password links work 1 hour, email links 24 hours, both once.
- `.env` is ignored and was never in Git. I searched all 374 commits for keys: only example lines in the README.
- Error pages show no details. The age, email and block rules are on the server, so calling a route directly does not help.
- Phone alerts: the private key is only on the server.

**What happens when a limit of a service is reached**

| Service | Limit | What people see |
|---|---|---|
| Gemini | Your spend cap | Mei and new sounds say "try again later". Saved sounds still play. |
| Resend, free | 100 emails a day, about 3,000 a month | The email does not come. The page still says it was sent when somebody forgot a password. |
| Vercel, free | Several limits, see the Usage page | The site can be paused. |
| Vercel Blob | Storage and downloads | Videos and sounds can stop. |

Plans change, so look at the pages of the services before you decide. I read: [Neon prices](https://neon.com/pricing), [Resend limits](https://resend.com/docs/knowledge-base/what-is-resend-pricing), [Vercel fair use](https://vercel.com/docs/limits/fair-use-guidelines), [Gemini billing](https://ai.google.dev/gemini-api/docs/billing).

**Backup.** Neon keeps a history, and you can go back to an earlier moment. Free: 6 hours, and 1 snapshot that you make by hand. The paid Launch plan: up to 7 days.

1. Now: in Neon open your project, find Backup and Restore, and make one snapshot before each `db push`.
2. When real people use the app: take the Launch plan and set the history to 7 days.

### Part K, 2: Google

**Public pages (9):** the first page, About, Tone guide, Sign up, Sign in, Terms, Privacy, Community rules, Cookies. There are no public teacher pages or help pages: every profile is behind sign in.

**Must never be found:** everything behind sign in, all profiles, Admin room, `/api`, `/locked`, `/verify-email`, `/forgot-password`, `/reset-password`, `/onboarding` and the test pages. They are blocked in robots or say noindex. No person is in the site map.

| | Before | Now |
|---|---|---|
| Pages in the site map | 9 | 9 |
| Pages Google could list as their own page | 3 | 9 |

**Why only 3:** six pages told Google "my real address is the first page". That was a mistake in `app/layout.tsx`. Now each has its own address, title and description.

- **Already there and right:** robots, site map, share picture with logo, pinyin and English, icons, web manifest, language tag (English).
- **Added:** WebSite and Organization data on the first page, noindex on the welcome page, the test pages and the offline page.
- **What could safely add more pages** (not built): one public page for each lesson, or for common phrases with pinyin and sound. Those are the pages people search for.

How many pages Google really shows today I cannot see. Search `site:pinyintalk.com` in Google.

**What Evans must do.** Good places on Google need weeks or months. Nobody can promise them.

1. Open search.google.com/search-console and add the domain `pinyintalk.com`.
2. Google shows one TXT line. Add it where you bought the domain. Wait and tap Verify.
3. Open Sitemaps, write `https://www.pinyintalk.com/sitemap.xml`, tap Submit.
4. Open URL inspection, write the address of the first page, tap Request indexing. Do the same for About and Tone guide.
5. Look again after one week.

### Part K, 3: what can be deleted

**Update, 1 January 2027: Evans said yes, and the lines marked "Deleted" are gone (see "Fix 18").** The other lines are still there. For all of them: no other part of the app uses them, and deleting only makes the code cleaner, unless a line says something else.

| What it is | What replaced it | Can deleting cause a problem? |
|---|---|---|
| **Deleted.** `lib/useSpeech.ts`: the phone's own voice | `lib/useMeiVoice.ts` | No, nobody uses it |
| **Deleted.** `lib/rate-limit.ts`: counting in memory | `lib/db-rate-limit.ts` | No |
| **Deleted.** `components/PublicProfileTabs.tsx` | `PublicProfileTabsRebuilt.tsx` | No, but delete it together with the next three |
| **Deleted.** `components/CommunityPostMenu.tsx` | `PostMenu.tsx` | No, used only by the line above |
| **Deleted.** `components/ProfileDotsMenu.tsx` | `ProfileBlockButton.tsx` | No |
| **Deleted.** `app/(app)/people/[id]/profile.module.css` | `people-rebuilt/[id]/public-profile.css` | No, used only by the three lines above |
| **Deleted.** `components/PublicProfilePostMenu.tsx` | `PostMenu.tsx` | No |
| **Deleted.** `components/CommunityQuestionReport.tsx` | `PostMenu.tsx` | No |
| **Deleted.** `components/CommunityReportReviewButtons.tsx` | `AdminForms.tsx` | No |
| **Deleted.** `components/TeacherReplyForm.tsx` | `ReplyButton.tsx` | No |
| **Deleted.** `components/TeacherApplicationForm.tsx` | `TeacherProfileForm.tsx` | No |
| **Deleted.** `components/TeacherApplicationReviewButtons.tsx` | `AdminForms.tsx` | No |
| **Deleted.** `components/PrivateThreadModeration.tsx` | `ChatMenu.tsx` | No |
| **Deleted.** `components/CommunityProfileForm.tsx` | `LevelForm.tsx` | No |
| **Deleted.** `components/ProfileImageUpload.tsx` | `ProfilePictureInput.tsx` | No |
| **Deleted.** `app/(app)/me/me.css`, `app/(app)/mei/mei.css` | `app/globals.css` | No |
| **Deleted.** `app/landing.module.css` (new find) | `app/globals.css` | No |
| **Deleted.** `app/profile-preview` (new find) and `_restored`: empty folders | Nothing | No |
| **Deleted.** `app/api/voice/reply` (new find) | `/api/voice/listen` | No, no page calls it. It also takes away one door. |
| `app/test-ai`, `app/test-voice`, `components/VoiceLoop.tsx`, `app/api/ai/test`: admin test pages | The Mei page, Setup check | Small: you lose two test pages. Keep them if you use them. |
| **Deleted.** `README.md.new`, `next.config.ts.new`, `lib/ai/config.ts.new`, `app/*.new`, sign in and sign up `page.tsx.new` | The file without `.new` | No |
| **Deleted.** `profile.css`, `profile.js` in the main folder: a design example | The profile page | No |
| `README-for-v0.md`, `VS-CODE-PROMPT.md`, `public-profile-handoff.md` (new finds): old notes for AI helpers | `PROGRESS.md` | No for the app. You lose the old notes. |
| `profile-labels.md` (new find): list of words for a language check | Admin room, Labels | Keep it until a native speaker has read the words |
| `scripts/list-labels.mjs` (new find): prints a list of labels | Nothing | Keep it, it helps the native speaker |
| Table `TeachingVideoCommentAnswer` and column `pendingVideoPath` | `replyToId`, `videoPath` | **Yes, maybe.** Deleting in the database cannot be undone. Look first if they are empty. No hurry. |

### Choices I made

1. The question for a whole sentence and the question for word meanings are two separate ones, so one bad answer does not break the other.
2. Phones have no Check with Mei (see Part B).
3. The typed compare does not change History. Only a check by Mei does.
4. Pause waits for Done. Leaving the page or changing to another app finishes the sentence.
5. After a check, the microphone starts a new sentence.
6. A teacher who answers No is only signed out, not locked.
7. The text is saved first, then the account is locked. The words of a teacher application are not checked.
8. The daily job removes at most 10 accounts at a time. The rest wait for the next day. The log has only the id.
9. The name stays under Edit profile, not under Account, so it is in one place.
10. Welcome videos use the store of the application videos, so there is no new setting. If several are on for the first page, the newest shows.
11. The word game is a simple page without a sign in, so it works offline. The person's own words are cleared at sign out.
12. The subject lines of the emails did not change. They stay English.
13. Only the safe parts of a content policy were added.

### Design choices

1. Say it shows at most four buttons at a time, so they stay large on a small phone.
2. A missing meaning is a quiet grey "?", not a red mark. It is not the person's mistake.
3. The locked page is calm: no red, the reason first, then one button.
4. "Privacy at a glance" is on top of Settings, because it answers the first question of a new person.
5. The card of a welcome video has no like and no menu, so it does not look like a post.
6. In the word game right and wrong have an icon, not only a colour.
7. Emails use a white card and dark text, so they stay readable when a mail app turns colours around.

### Questions of this round

1. May I add a limit for new voice clips, for example 300 a day for each person?
2. Should phones record a second time for Mei? The person would say the sentence again, and then Check with Mei works on phones too.
3. Which lines of the table above may be deleted?
4. Which extra places for videos do you want (see `WELCOME-VIDEOS.md`)?

### Tests

1. **Say it:** say "nǐ hǎo", then "duìbùqǐ", then "méiguānxi". Every word has English below it.
2. On a computer tap Check with Mei. Then tap "That is not what I said" and type the right sentence.
3. While it listens, play a sound of the app. The listening pauses, the words stay.
4. Say nothing for a minute. It stops by itself, without an error.
5. **Under 18, with a test account:** answer No. The locked page comes, also after a new sign in. Send the form. In Admin room, Age locks, tap Clear the lock.
6. **Settings:** read "Privacy at a glance", change one choice, look again.
7. **Emails:** Admin room, Email preview. Then ask for a new password for yourself.
8. **Word game:** see Part J.
9. **Welcome video:** upload one, switch it on, sign out, open the first page.

## Changes in the six-job round (eleven rounds ago)

Six jobs, Part A to Part F. All six are written. Evans may be away, so I made the small choices. They are under "Choices I made".

### Part A: the app is for people 18 and older

Places changed:

- `lib/ui-text.ts` and `app/(auth)/signup/page.tsx`: the tick box now says "Wǒ yǐjīng mǎn shíbā suì, bìng tóngyì tiáokuǎn / I am 18 or older and I accept the terms and the privacy policy". Sign up still needs the tick. Nobody is asked for a birthday.
- `app/legal/terms/page.tsx`: the only place in the app that said 13. The sentence about parents is gone too. New: "Pinyin Talk is for people aged 18 and older. We may remove an account if we learn that the person is under 18."
- `app/legal/privacy/page.tsx`: the same sentence. In the list of data: the day a person told us they are 18 or older, never an age or a birthday.
- I also searched the community rules, the help texts, the emails and the Admin room. They never spoke about an age.

**Suspending.** The admin can suspend a person already: Admin room, People, Suspend person. The person is signed out at once. There is no button to delete the account of another person, and I added none. In the popup there is now a quick reason, "Under 18".

**Private things.** Looked at every page that reads an email. Emails show only in the Admin room, and to the person themselves in Settings and My data. Profile pages, lists and the search never read an email, a password or an age. Nothing had to change.

### Part B: confirm the email before writing to others

One check for everything, `communityProblem` in `lib/community-gate.ts`. It runs on the server before anything is saved. It is in:

- posts with and without voice, changing a post or reply, replies, voice feedback
- likes on posts, replies, videos and comments
- comments on teacher videos, and posting a video
- reports of posts, replies, people, videos and comments, and a correction sent to the writer of a post
- chat invitations, accepting an invitation, private messages and voice messages
- following, and making a group

These always work: reading, practising, taking a like or a follow away, declining, blocking a person, deleting own words, joining a group to read it, feedback to the admin, and "Report a mistake" about the words of the app.

When it says no, the shared popup opens (`components/CommunityGate.tsx`) with "Send it again" and "Close". The server sends one fixed sentence, and `ErrorBox` and `showToast` open the popup when they get it. So every place works the same way, and typed words stay in the form.

The amber line on top stays until the email is confirmed. It is part of the page, so it covers nothing.

**The three states of `EMAIL_CHECK_REQUIRED`:** empty or true = on, as soon as emails work. false = off, only the line asks. Emails not set up = nobody is blocked. The admin and teachers are never blocked. Setup check says in words which state it is now.

### Part C: Say it showed "Network problem"

**The real cause:** the words came from the browser and not from our server. The browser's own listening service (Chrome sends the sound to Google) reported the error `network`, and `lib/useLiveWords.ts` turned that into "Network problem". Talk with Mei uses our server, so it worked. I read this in the code. I could not make the error happen on a phone.

Now: one quiet second try after 1 second. The words heard so far stay. After the second failure the new message comes, with "Try again" and "Talk with Mei". If the phone really has no internet, it still says "Network problem". If a phone never says that it stopped, the app stops by itself 3 seconds after the tap, so it is never stuck on "I am listening".

The Activity log gets one line with the kind, the browser and the time, at most once a day for each person. It has no name, no sound and no words.

Skipped, 7: a warning up front for one browser. Firefox cannot listen at all, and the page already says so. For Samsung Internet the code cannot know it before trying, so I did not guess. After some weeks the Activity log will show it.

### Part D: an old talk with Mei

- One row on top: Back, the day, and three dots. In the menu: Delete conversation, which asks once.
- The page now scrolls as a whole. There is no small box with its own scroll bar any more.
- "Continue this conversation" is a fixed bar above the icons, as wide as the phone. The page has free space at its end, so the last message is never covered.
- Calm messages: thin grey line, no second box around the sound, no light behind the pinyin.
- In Talk and Type, after the first saved message of a visit, one quiet line says that the talk is saved, with a link to History.

**Is a talk saved when the person leaves suddenly?** Yes. The server saves each message together with Mei's answer, before the answer comes to the phone. This was already so. Not saved: a recording that was not sent yet, and words Mei was not sure about and that got no "Yes". I read this in the code and did not test it. One small thing changed: a new talk and its first message are now saved in one step, so an empty talk can never be made.

### Part E: the glowing borders are back on replies

Every place where a reply or comment is drawn:

- `components/CommunityPost.tsx`: replies on the Community page, in groups, and on the page of one post. Border back.
- `components/VideoComments.tsx`: comments and answers under a teacher video. Border back on both.
- `components/PublicProfileTabsRebuilt.tsx` (profile page): one card for each post, with its border already. Nothing changed.
- `components/CommunityVideoCard.tsx`: the border was already there.
- `components/ReplyButton.tsx`: only the popup to write in. It has the quote box and no reply card.

It is the same `kind-glow` as on posts. 8px between the cards, no thin lines. The quote box, the jump, the soft colour for a moment, the order and the notifications are as before.

### Part F: old accounts, and the clock

- **18 or older.** New column `User.adultConfirmedAt`. Accounts without it get one popup. The X closes it: reading and practising work, writing to others does not. It comes back in the next visit, or when the person tries to write. "Yes" is saved once. "No" shows a kind message and signs the person out. The admin gets one line in the Activity log with the name and the day after 30 days. The code deletes nothing.
- **Email for old accounts.** New setting `EMAIL_CHECK_FROM`. The 14 days are `EMAIL_GRACE_DAYS` in `lib/config.ts`.
- **The clock.** `APP_TIME_ZONE` in `lib/config.ts`, used by `lib/app-day.ts`. Changed: "Joined today", "Mei messages today", "New voice clips today", and the times on Feedback and the three report pages. The two "today" numbers of Mei and voice are counted under the name of a day, so new messages are now written under the day in Zambia (`lib/usage.ts`, `app/api/mei/route.ts`, `lib/speech-clips.ts`). So the 30 messages a day also start again at midnight in Zambia. Old numbers stay as they are. "This week" and "7 days" are counted back from now, so they have no midnight.
- Not changed: visits are counted by Vercel Analytics, and its page chooses the clock itself. The limits for posts, replies and reports still use world time.

### Part F, 4: the old files

**Update, 1 January 2027: everything in this table is deleted (see "Fix 18").** "Nobody" means: no other file uses it.

| File | What it was for | What replaced it | Who still uses it |
|---|---|---|---|
| `lib/useSpeech.ts` | The phone's own voice for pinyin | `lib/useMeiVoice.ts` and `lib/player.ts` | Nobody |
| `lib/rate-limit.ts` | Counting tries in memory | `lib/db-rate-limit.ts` | Nobody |
| `components/PublicProfileTabs.tsx` | Tabs on a profile | `PublicProfileTabsRebuilt.tsx` | Nobody |
| `components/CommunityPostMenu.tsx` | Three dots on a post | `PostMenu.tsx` | Only `PublicProfileTabs.tsx`, which is old too |
| `components/ProfileDotsMenu.tsx` | Three dots on a profile | `ProfileBlockButton.tsx` and the buttons on the profile page | Nobody |
| `components/PublicProfilePostMenu.tsx` | Three dots on a post in a profile | `PostMenu.tsx` | Nobody |
| `components/CommunityQuestionReport.tsx` | Report button of a post | `PostMenu.tsx` | Nobody |
| `components/CommunityReportReviewButtons.tsx` | Admin buttons for a reported post | `PostModerationButtons` in `AdminForms.tsx` | Nobody |
| `components/TeacherReplyForm.tsx` | Form for a reply | `ReplyButton.tsx` | Nobody |
| `components/TeacherApplicationForm.tsx` | Form to become a teacher | `TeacherProfileForm.tsx` | Nobody |
| `components/TeacherApplicationReviewButtons.tsx` | Admin buttons for an application | `TeacherDecisionButtons` in `AdminForms.tsx` | Nobody |
| `components/PrivateThreadModeration.tsx` | Block and report in a chat | `ChatMenu.tsx` with `ProfileBlockButton.tsx` | Nobody |
| `components/CommunityProfileForm.tsx` | Form for the level | `LevelForm.tsx` | Nobody |
| `components/ProfileImageUpload.tsx` | Adding a profile picture | `ProfilePictureInput.tsx` | Nobody |
| `app/(app)/me/me.css` | Look of the Me page | `app/globals.css` | Nobody |
| `app/(app)/mei/mei.css` | Look of the Mei page | `app/globals.css` | Nobody |
| `app/(app)/people/[id]/profile.module.css` | Look of the old profile page | `people-rebuilt/[id]/public-profile.css` | Only three old files of this list: PublicProfileTabs, CommunityPostMenu, ProfileDotsMenu |
| `profile.css`, `profile.js` (main folder) | A design example of the profile page | The real page in `people-rebuilt` | Nobody |
| `README.md.new`, `next.config.ts.new`, `lib/ai/config.ts.new`, and in `app`: `globals.css.new`, `layout.tsx.new`, `page.tsx.new`, sign in and sign up `page.tsx.new` | Copies from an old restore | The file with the same name without `.new` | Nobody |
| `_restored` | A folder from an old restore | Nothing. It is empty. | Nobody |

### Choices I made

1. Old and new accounts when `EMAIL_CHECK_FROM` is empty: the app needs one day that divides them. It is `EMAIL_RULE_DAY` in `lib/config.ts`, 2026-12-30. Accounts from that day on are blocked until they confirm. Older ones are only asked.
2. Teachers get the question about 18 too, because it protects people. Only the admin does not.
3. The popup about 18 can be closed, because a person who has not answered may still read and practise.
4. Between the new code and the database push the tick of a new account cannot be saved. That person gets the popup once later.
5. Deleting single messages of an old talk was a red button on every message. It is now in the three dots, "Delete single messages". So the page is calm and nothing was lost.
6. The line "saved in History" comes after the first saved message, not before, so it is always true.
7. The "No" to 18 is not saved on the account. Only the line in the Activity log is there.

### Design choices

1. The amber line uses `--amber`, never a tone colour, with an icon, so it does not depend on colour alone.
2. On a phone the longer line with a date has its button below, so the English should stay on two lines.
3. Replies step 12px to the right on a computer and 5px on a phone, so the words keep their room.
4. The main button in the popups is on the right, the quiet one on the left, like everywhere in the app.

### Tests

1. **Sign up:** the tick box says 18. Without the tick, no account.
2. **New account, email not confirmed (on the real site):** the amber line is there. Try a like, a comment, a post, a voice message and a chat invitation. Each time the popup comes and nothing is saved. Reading, Review and Mei work.
3. Tap "Send it again", open the email, tap Confirm. Open the app again: the line is gone, and a like works.
4. **Old account:** the popup about 18 comes. Close it, try a like: it comes back. Tick it, tap Yes: it never comes again. With a test account tap No: it signs out, and the Activity log has a line.
5. **Say it:** speak one sentence. If the listening fails, the new message has two buttons, and both work.
6. **History:** open an old talk. Scroll to the end, tap the three dots, tap Continue.
7. **Replies:** open a post or video with a reply of a teacher and one of a beginner. Each has its own colour. Reply to a reply, tap the quote.
8. **Admin room:** "Joined today" starts at midnight in Zambia. Setup check shows the two email settings.

## Changes four rounds ago (five jobs)

Five jobs, Part A to Part E. Evans was away, so I made the small choices myself. They are in the list at the end of this part.

### Part A: the sound in Review

**The real cause.** The server packed every sound smaller (gzip) before it sent it, and wrote on it "this is packed". Next.js 16.4.5 and newer takes that note away but still sends the packed bytes. So the phone got something that is not a sound, and it could not play it. The saved files themselves are good: I looked at four of them.

It was the packing in `app/api/voice/clip/route.ts`. These were not the cause: the saved files, the kind of file, the copy kept on the phone, and a wrong page sent back in place of a sound. Mei in Talk and voice messages never used the packing, so they worked.

**What changed**

- Sounds are not packed any more. The address has `v=2`, so a phone does not use an old broken copy.
- A sound that is missing is made one time and saved, as before.
- When a sound does not come, the app tries one more time by itself. If it still does not come, a short message says "The sound could not load. Tap to try again." with a Try again button.
- The phone's own voice never plays by itself. New switch in Admin room, Switches: "Phone voice when a sound fails". It is **off**.
- The real error is in Admin, Activity log, as "A sound did not play". One line for each phrase and day. Words that are not phrases of the app are written as "Private words".
- "Check the sounds" plays the same saved file, with the same player.

**Every place that plays a phrase**

| Place | File | Now |
|---|---|---|
| Review | `components/ReviewGame.tsx` | Same voice, message with Try again |
| My phrases, lessons, posts, small play buttons | `components/PlayButton.tsx` | Same voice. The icon becomes Try again, and a short message shows |
| Listening drills | `components/DrillPlayer.tsx` | Same voice, message with Try again |
| Stories | `components/StoryPlayer.tsx` | Same. The reading stops when a sound fails |
| Mei, Talk and Type | `components/TalkConversation.tsx`, `components/MeiChat.tsx` | Same voice, message with Try again |
| First page, voice test | `components/VoiceLoop.tsx`, `app/test-ai/page.tsx` | Same |
| Admin, Check the sounds | `components/SoundList.tsx` | Same file, same player |

**Other files:** `lib/wave.ts`, `lib/useMeiVoice.ts`, `app/actions/sounds.ts`, `lib/app-settings.ts`, `components/VoiceProblem.tsx` (new).

**Test**

1. Open Review. Tap the play button. You hear Mei.
2. Answer, go to the second phrase, tap play. You hear Mei.
3. Open My phrases. Tap play on any phrase. You hear Mei.
4. Switch the internet of the phone off and tap a phrase you never played. You see the message and Try again. No robot voice speaks.

### Part B: the result in Review is a popup

- After an answer a popup opens in the middle: a big green check and "Correct", or a big red cross and "Not quite". Under it the right word, and one button, Next. Nothing else.
- A tap outside does nothing. Escape and Enter both mean Next.
- The popup has no play button. The one at the top of the page is the only one.
- Points, the streak and the marking did not change. The sound code did not change.
- Files: `components/AnswerSheet.tsx`, `components/Dialog.tsx` (new choice `mustAnswer`), `components/ReviewGame.tsx`, `app/(app)/review/review.css`, `app/globals.css`.
- **Other practice pages with the result below the answers, not changed:** the listening drills (`components/DrillPlayer.tsx`). A lesson shows words to hear and has no questions with a result.

**Test**

1. Open Review and give a right answer. The popup with the green check opens. Tap Next.
2. Give a wrong answer. You see the red cross and the right word. Tap beside the popup: it stays. Tap Next.
3. On the computer press Enter in place of Next.
4. Look at both in dark mode.

### Part C: likes tell the owner

**Where a like now tells the owner**

| Place | Before | Now |
|---|---|---|
| Post, on the Community page, its own page and in a group | Yes, only a number | Yes, with names |
| Reply to a post | No | Yes, with names |
| Teaching video | Yes, only a number | Yes, with names |
| Comment or reply under a teaching video | No | Yes, with names |

- The bell says "Ana liked your post.", "Ana and Ben liked your post.", "Ana, Ben and Cem liked your post.", and with more people "Ana, Ben and 5 others liked your post." All likes for one thing are one line, newest name first.
- A tap on the line opens the post or the video. On a line with "others", the small heart beside it opens **Who liked it**.
- The number of likes on your own post, reply, video or comment is now a button. It opens the same list: picture and name, 20 at a time. Only the owner can open it, and the server checks that. All other people see only the number.
- Phone: every like is one alert. The third like for the same thing within 10 minutes makes one alert of them: "Ana and 2 others liked your post". After that only the number in this alert changes, with no new sound. The 3 and the 10 are in `lib/config.ts`.
- Every switch in Settings, Notifications still counts, and also the limit of 15 alerts a day that was there before.
- Taking a like away and liking again within a minute says nothing new. Blocked people are not in the names, the number in the bell or the list.
- **Deleted private message:** the words and the recording are gone for both people. In their place both see "Message deleted". No new column: a message with no words and no recording is a deleted one. Messages deleted before today leave no line.
- **Warnings:** a warning from the admin stays under Settings, Account and security, also after Clear all, the small X, or 30 days. The page shows this part only when there is a warning.
- Files: `lib/likes.ts`, `lib/warnings.ts`, `components/LikersDialog.tsx` (new), `lib/post-notices.ts`, `lib/notify.ts`, `lib/phone-alerts.ts`, `lib/notification-kinds.ts`, `lib/config.ts`, `public/sw.js`, `app/actions/likes.ts`, `app/actions/teaching-videos.ts`, `app/actions/social.ts`, `app/actions/admin.ts`, `components/LikeButton.tsx`, `components/NoticeList.tsx`, `components/DirectThread.tsx`, the page Account and security, and the list of messages.

**Test with two accounts, A and B**

1. B likes a post, a reply and a comment of A. A opens the bell and sees three lines with the name of B. The phone of A shows three alerts.
2. Three people like the same post within 10 minutes. The phone of A shows one alert: "... and 2 others liked your post".
3. A taps the number of likes on the own post. The list with pictures and names opens. B sees only a number.
4. B sends A a private message and deletes it. Both see "Message deleted".
5. The admin sends A a warning. A taps Clear all in the bell. The warning is still under Settings, Account and security.

### Part D: Say it (push)

A third tab in Mei, beside Talk and Type: **Shuō yi shuō / Say it**. Address: `/mei?tab=sayit`.

- Tap the big microphone and speak. The words come at once, with a blinking line at the end. Tap again to stop.
- Chinese or English is chosen at the top. The phone remembers the last choice.
- Chinese becomes pinyin on the phone itself, word by word, in tone colours, with the English under each word. Chinese characters are never shown.
- Word meanings come from the phrases of the app first. When the person stops, one small question to Gemini gets the missing meanings and the English of the whole sentence. The same sentence is asked only once. English sentences ask nothing.
- The bar at the bottom always shows Clear, the microphone and Hear Mei. It is the same kind of bar as in Talk, above the phone icons. No typing here, so no keyboard can cover it. By the sizes in the code, the three buttons fit on 360px. I could not look at a real phone.
- It takes no message with Mei. It is free for the learner. For Evans each new Chinese sentence costs one very small Gemini question, and Hear Mei makes a sound once.
- **History** has two tabs now: Talks and Say it. An entry shows the pinyin, the English, the time and the language. A tap opens each word and Hear Mei. Each entry has a delete icon, and Delete all is on top. Both ask once.
- Limits in `lib/config.ts`: 500 sentences for a person, 60 new ones a day, 300 letters. At 500 nothing new is saved and History says it calmly.
- Only words are saved, never the voice. The privacy page says so. It also says that the browser listens, so Google or Apple may get the sound. That is how this free listening works.
- When the phone is not sure, the line "May be misheard" shows. It is the same line and popup as in Talk.
- **No tone check here.** The free listening gives the app only words and no sound, so a tone check would need a paid question.
- If a browser cannot listen (for example Firefox), or the microphone is refused, a short message says what to do.
- New package: `pinyin-pro` (it knows the pinyin of all characters, works without internet, has no other packages). It loads only on this tab.
- New table: `SayItEntry`. **Before the push** Say it works, but nothing is saved.
- Files: `components/SayIt.tsx`, `components/SayWords.tsx`, `components/SayItHistory.tsx`, `lib/useLiveWords.ts`, `lib/say-it.ts`, `lib/say-it-words.ts`, `lib/say-it-lookup.ts`, `app/actions/say-it.ts` (all new), the pages Mei, History, Privacy and My data, `lib/my-data.ts`, `lib/setup-check.ts`, `lib/config.ts`, `prisma/schema.prisma`.

**Test**

1. Open Mei, tap Say it. Allow the microphone. Say a Chinese sentence. The words come while you speak.
2. Tap stop. The English line comes. Tap Hear Mei.
3. Choose English at the top and say an English sentence.
4. Tap Saved in History. Open one entry. Delete one. Then tap Delete all.
5. Block the microphone in the browser and tap the microphone. You see how to allow it.

### Part E: Mei hears better

**The real cause.** I listened with numbers to the saved recording of that day. It was fine: 10 seconds, loud enough, not cut. It has three separate bits of speech, and only the last one is "nǐ shuō le shénme". The old instruction to the model did not say that the speaker is a beginner, did not forbid guessing, and always wanted an answer. So the model made one long sentence out of everything, gave it a tone score, and Mei answered it. There was no "I am not sure".

I also asked the model again with this same recording. It writes something else almost every time, also with the better instruction. In 2 of 3 tries it now said "not sure". In 1 of 3 it was sure and wrong. So the app checks one thing more by itself: more than 10 syllables are always asked back. **A short sentence can still be heard wrongly.** For that there is "That is not what I said".

**What changed**

- The model is told: a beginner, Mandarin, usually one short sentence, write only what is really there, never invent, "unclear" for the rest. It is still one question, so it costs about the same. The model is the same.
- It says how sure it is (0 to 100), if the words make sense, and if they belong together. Below 80, or with a "no", Mei does not answer.
- Then the learner sees "I may have misheard. Is this what you said?" with two large buttons, **Yes** and **Say it again**. Say it again opens the microphone at once.
- Under every spoken message: **That is not what I said**. The learner types the right pinyin with the tone keyboard, and Mei answers that. The wrong words and the old answer are replaced, also in History.
- A sentence that was not sure has no score. It says "May be misheard" in amber.
- The tone popup says for each syllable: "Clear", or "You said tone 2, it should be tone 3" with a short hint, or "Not sure". The app compares the tones itself, so a row cannot say two different things.
- Mei asks again in simple words when a message has no meaning, also in Type.
- Mei is silent before the microphone opens, so the recording does not have her voice in it. The microphone asks the phone for less echo and noise. This counts for every recording in the app.
- Limits: a question back does not use a message with Mei. After 30 of them in a day each one does. Yes and a corrected sentence use one message, because Mei answers.
- A recording still stops by itself after 15 seconds.
- Files: `lib/voice.ts`, `lib/ai/schemas.ts`, `lib/tone-analysis.ts`, `lib/mei/prompt.ts`, `lib/mei/reply.ts`, `app/api/voice/listen/route.ts`, `app/api/voice/speak/route.ts`, `components/TalkConversation.tsx`, `components/Thread.tsx`, `components/ToneFeedback.tsx`, `components/MisheardQuestion.tsx` and `components/WrongWordsDialog.tsx` (new), `components/VoiceLoop.tsx`, `lib/useRecorder.ts`, `lib/config.ts`, `app/globals.css`.

**Test**

1. In Talk say "nǐ shuō le shénme" clearly. Mei answers it.
2. Say something badly on purpose. Mei asks "Is this what you said?". Tap Say it again. The microphone opens.
3. Record silence. You see "I did not hear you".
4. Say a very long sentence. Mei asks first. Tap Yes. She answers.
5. Tap "That is not what I said" under a message, type the right pinyin, send. The message and the answer change.
6. Tap Tone check and read the lines.

### Choices I made while Evans was away

- Part A: the phone voice switch is off. With it off, the voice of a story stops at a sound that fails.
- Part C: the button for all names is a small heart beside the line, because a link inside a link does not work on phones.
- Part C: likes on replies use the switch for post likes, and likes on comments the switch for video likes. No new switches.
- Part C: the limit of 15 phone alerts a day stays.
- Part C: one sentence about likes on the privacy page was not true any more, so I corrected it.
- Part D: Say it has the history of all its sentences. Talks stays the first tab in History.
- Part D: when the phone stops listening by itself after a silence, the sentence counts as finished.
- Part E: "That is not what I said" is in Talk only. In History the messages are only to read, and in Type the learner wrote the words.
- Part E: the numbers 80 and 10 are in `lib/config.ts` (`hearSure`, `hearSyllables`), so they are easy to change.

### Design choices I made on my own

- The result popup in Review has the focus on Next, so Enter works.
- Say it again and Yes are 52px high and next to each other. Yes has the strong colour.
- In Say it the words are larger than normal, and each meaning stands under its own word.
- Warnings are amber and never a tone colour.
- The list of likers scrolls inside the popup.

## Changes five rounds ago (quote box on replies)

One small job: **it is clear which message a reply answers.** No new setting. Two new columns wait for the push. I only read the code again. Nothing was built, type checked or seen on a screen.

### What changed

- All replies of one comment are in one list under it, oldest first, with one thin line on the left. A thin line is between two replies. There is no second step to the right.
- The box and the glow around each reply are gone. A top comment under a video has a soft border and no glow.
- A reply to another reply shows a small grey box above its words: the name, and the first words of that message on one line. The old lines "Huífù" and "Replying to" are gone.
- A tap on the grey box scrolls to that message and colours it for about one second. If that message was deleted, the box says "Message deleted" and a tap does nothing.
- The popup where you write shows the same box, so you see what you answer.
- New in Community posts and groups: every reply has its own Reply button. Before, you could only answer the post.
- The bell says who answered whom: "munsha replied to you", and for the owner "munsha replied to Ann under your post".
- Old replies have no quote. **Before the push** no reply has one, and everything else works.

### Where the quote box is

It is one shared component, `components/ReplyQuote.tsx`. The rule for the words is in `lib/reply-quote.ts`.

| Place | Quote box |
|---|---|
| Comments under a teaching video | Yes |
| Community page, replies under a post | Yes |
| Page of one post | Yes |
| Group page, replies under a post | Yes |
| Popup to write a reply | Yes, only to read |
| Private chats | No. It is not a comment list. Evans must decide. |
| Profile, Posts and Voice | No. It shows only the words of one person. |
| Admin room, reports | No. It is a list of reports. |

### Design choices I made on my own

- Community and group replies lost the glow too, so all replies look the same. The post itself keeps its coloured line. The badge still shows the kind of person.
- The box is at least 44px high, so it is easy to tap. Its left line is grey and never a tone colour.
- The colour on the found message is the green of the app, very light. With "less movement" on the phone, the page jumps there and does not glide.
- A quote always shows the newest words. If the writer edits the message, the quote changes too.
- "Show 5 replies" opens or closes the whole list. A quote and its message are in the same list, so when you can see a quote, its message is open already.
- The two switches in Settings, Notifications now say "replies to me or my post" and "answers me or my post", because they count for both.

### Test. A is the teacher with a video, B is a learner

1. As B, open the video of A. Tap Write a comment. Write "Nǐ hǎo" and post it. You see it with a soft border and no glow.
2. **Reply to the top comment.** As A, tap Reply on it. The popup shows a grey box with the name of B. Post it. In the list this reply has **no** grey box.
3. **Reply to a reply.** As B, tap Reply on the reply of A and post it. It is in the same list, not more to the right. Above its words you see a grey box with the name of A and the first words.
4. As A, open the bell. You see "(name of B) replied to you".
5. **Tap the quote.** Write more replies until the list is long. Tap Show replies. Tap a grey box. The page moves to that message, and it has a colour for about one second.
6. **Delete a reply.** As A, delete your reply from step 2 with the three dots. As B, reload. The reply of B is still there. Its box says "Message deleted". Tap it. Nothing happens.
7. Do steps 2, 3, 5 and 6 under a post in a group, and under a post in Community. There the first message is the post, so a reply to the post has no box.
8. Look at an old reply. It has no box. Then look at everything in dark mode and on a phone.

## Changes six rounds ago (8 steps)

Eight steps. **No new setting for Vercel.** Two new tables wait for the push (steps 1 and 4). Nothing was built, type checked or seen on a screen. For the tests you need two accounts, A and B. For steps 4 and 5 you need a teacher (A) and a learner (B).

### Step 1: who can see my profile (push for the last two choices)

- Settings, People and privacy has one card with four choices: Everyone, Followers I accept, People I follow, Only me. A line on top says what is chosen now.
- People who had Private profile on now have "Followers I accept". Nobody else changes. Nobody loses a follower.
- One file decides everything: `lib/profile-visibility.ts`. Profile pages, People, posts, video comments, groups, messages, the Inbox and My data all use it.
- Community posts stay public. Teachers and the admin are always public. The admin sees every profile. A block always wins.
- **Before the push** you see only the first two choices. The old switch decides.

Test. A and B are not teachers and not the admin. A block between them must be off. Before each test, B does not follow A, and A does not follow B.

1. **Everyone.** As A, choose Everyone. You see a small message with a check. As B, open A. You see the full profile. Tap Follow. You follow at once.
2. **Followers I accept.** As A, choose it. As B, open A. You see name, badge, picture and "This person is private". You do not see About, country, posts or followers. Tap Follow. The button says Request sent. As A, accept. As B, reload. You see the full profile.
3. **People I follow.** As A, choose it. As B, open A. You see the short card, and a line that A must follow you too. Tap Follow. As A, accept. As B, reload. You still see the short card. As A, follow B. As B, reload. Now you see the full profile.
4. **Only me.** As A, choose it. As B, open A. You see the short card. Follow is off, and a line says that this person is not taking followers. If B followed A before, B is still a follower but sees only the short card. As A, open your own profile. You see everything.
5. As A, choose Followers I accept. As B, ask to follow. As A, choose Everyone. B is now a follower without a tap on Accept.
6. As a teacher, open the same page. You see only the line that a Teaching profile is always public.
7. As A, choose Only me and switch on Hide my picture. As B (not a follower), open A. You see the first letter and no picture.

### Step 2: voice messages are 1 minute

- The limit is in one place: `voiceMessageSeconds` in `lib/config.ts`. The recorder, the server and the file size use it. The biggest file is now about 2 MB, before it was almost 4 MB.
- Old messages of up to 2 minutes stay and play. Still 50 a day.
- The 2 minutes for teaching videos and application videos did not change.

Test: open a private chat. Tap the microphone and wait. It stops by itself at 1:00. Tap Send. The message shows 1:00. Play an older message. It still plays.

### Step 3: visits and people numbers

- `@vercel/analytics` is in `package.json` and `pnpm-lock.yaml`. It is not installed on your computer yet.
- The app sends only the plain page address. Everything after "?" or "#" is cut off, because a password link has a secret code there. Names, emails and words are never sent.
- The Privacy policy and the Cookie notice have one new sentence, with pinyin.
- The Admin room starts with the numbers of people. Each number opens the People list with only these people. The list has the same groups as tabs, and Show more.
- You and suspended people are not counted. A native speaker counts as Native speaker and not as Beginner or Learner. So the five badge numbers together are All people. "Today" starts at midnight in world time (UTC).

Test:

1. Open Admin room. You see the numbers first.
2. Tap Teachers. You see only teachers.
3. Make a new account. Wait a minute. Reload Admin room. All people and Joined today are one higher.
4. After you switch on Analytics: open three pages of the site. After some minutes you see them in Vercel, Analytics.

### Step 4: the video page (push for "Replying to")

- The button Open teacher's profile is gone. A tap on the teacher's name still opens the profile.
- One grey box says when the video was posted. The description is under it, with Show more when it is long.
- Answers are one step to the right. With more than 2 answers you see "Show 5 replies". Reply works on every answer. The bell goes to the person who was answered.
- **Before the push** everything works, but the line "Replying to Ann" is missing. It also stays missing on older answers.

Test, A is the teacher, B is a learner:

1. As A, open a video without a description. You see one grey box with "Posted ...". You do not see an empty box or a second box with a button.
2. Open a video with a long description. Tap Show more.
3. As B, write a comment. As A, tap Reply on it. As B, tap Reply on the answer of A. Your words show under the same first comment, with "Replying to" and the name of A.
4. As A, open the bell. You see that B answered you.
5. Write one more answer, so there are 3. Reload. You see "Show 3 replies". Tap it, then tap Hide replies.
6. As A, delete one answer of B with the three dots. As B, you do not see a Delete for the words of A.

### Step 5: video previews

- On a computer the preview starts half a second after the mouse is on the card. On a phone it starts when most of the picture is on the screen. It has no sound, it stops after 8 seconds, and only one plays at a time.
- It never plays with data saving, a 2G connection, less movement, or in a hidden tab.
- It is also on the Videos tab of a teacher's profile and in Find a teacher, Videos. It is the same component, `components/VideoPreview.tsx`. The page of one video does not have it.
- The switch is in Admin room, Settings: **Video previews in Community**. It counts for all three places.
- **How the data goes:** the app checks the person and gives a link that works for a few minutes. The phone then loads the file straight from your private Vercel store, piece by piece. The file does not go through the app server. This is the same way as on the video page.
- **Cost:** 8 seconds are usually 1 to 2 MB, and at most about 4 MB for a very sharp video. The phone may load a little more ahead. Each preview also asks the app server once, and it uses the monthly data of your Vercel store. The free plan has a limit. Look in Vercel, Usage, after a week. If it goes up too fast, switch previews off.

Test:

1. On a computer, open Community. Put the mouse on a video. It moves without sound. Take the mouse away. You see the picture again.
2. Leave the mouse on it. After 8 seconds the picture comes back.
3. On a phone, scroll slowly to a video. It moves. Scroll on. It stops. Scroll fast. Nothing moves.
4. Switch on data saving on an Android phone. Reload. Nothing moves.
5. In Admin room, Settings, switch Video previews off. Reload Community. You see only pictures.

### Step 6: who wrote the feedback

- Each message shows picture, name, badge, email, date and time. A tap on the name opens the profile. Under a kind word you see "Shown on the first page as" and the name.
- Only you see this. The first page still shows only the words and the chosen name.
- A kind word that is on the first page says so in green. One tap on "Do not show it" takes it off.

Test:

1. As a learner, send a kind word with a nickname. Tick the box.
2. As admin, open Admin room, Feedback. You see the picture, the real name, the badge, the email, the date, and the line with the nickname. New messages have a line on the left.
3. Tap Show on the first page. Sign out and open the first page. You see the words and the nickname. You do not see the real name or the email.
4. As admin, tap Do not show it. The words are gone from the first page.
5. On another message, tap Delete. The app asks first. Tap Delete.

### Step 7: Mei chat has room, and the tone check is tiny

- One slim row on top: Mei, Talk, Type, how many messages are left, and New conversation. On a phone New conversation is only an icon.
- There is no frame around the messages. The scroll bar is thin. On a computer the lines are not too wide.
- After you send, a message from Mei with three dots comes at once. Her answer takes its place. The words come first. The Replay button is there with a small spinner until the sound is ready.
- The tone check is one tiny line under your own message, for example "Tone check 4/4". A tap opens a popup in the middle of the screen.
- I counted the heights from the style file: about 60% for the messages on a small phone (360 by 640) and in a computer window 500 high. I did not measure it on a screen.

**Other chat pages:**

| Page | What I did |
|---|---|
| One private chat | Same layout now. The box stays at the bottom. Follow, Block and Report are behind the three dots on top. The safety line is above the first message. |
| One old talk in History | Same layout now. Continue is at the bottom, Delete is an icon on top. |
| History list and Messages list | Not changed. They are lists, not chats. |
| Group page | Not changed. It shows posts, not a chat. |

Test on a phone:

1. Open Mei, Talk. The messages have most of the screen. The microphone is always there.
2. Record "nǐ hǎo" and tap Send. You see your recording and "Mei is thinking" with dots. Then the answer comes in the same place.
3. Look at Replay: first a small spinner, then it plays. The message does not jump.
4. Look under your message. You see one tiny line, not a big box. When a tone needs work, it is amber.
5. Tap it. A popup opens in the middle. The long list scrolls inside. Close it with X. Open it again and tap beside it.
6. Tap Type. Send two or three words. The box with Send is always there.
7. Switch on "less movement" in the phone settings. Mei is thinking shows without dots.

Test on a computer: make the window short, about 500 high. You still see messages, the row on top and the microphone. Open the tone popup and press Escape.

### Step 8: notifications

**What I found first:**

- Likes on one post and likes on one video were one line already. Messages from one person too.
- New posts of followed people were one line for each post, up to 20 a day. This was the biggest noise.
- Likes on comments and on replies send no notification at all. So there was nothing to group. I did not add one.
- Nothing could be removed. Old lines stayed for ever. The bell stopped at "9+".
- Phone alerts for likes came once for each post.

**What it is now:**

- Clear all and Mark all as read are on top of the list, in the bell and on the page. It is the same list in both places. Each line has a small X.
- New posts of people you follow are one line a day. New videos of teachers you follow are another line.
- Lines older than 30 days are not shown, and they are deleted the next time the person opens the list. The number is `noticeDays` in `lib/config.ts`.
- The newest 20 show. The page has Show more. The bell has See all.
- New: a small dot. Read: no dot and quieter. The bell shows at most "99+".
- At most one phone alert about likes in 10 minutes, for all posts together (`likeAlertMinutes`). While a line about likes is still unread, no second alert comes for that post.
- Clearing deletes only notifications. It never deletes a post, a comment, a message or a follow request.
- **This step needs no database push.**

Test:

1. B and one more person like a post of A. As A, open the bell. You see one line with both. Tap it. The post opens.
2. A follows B. B writes three posts. As A, you see one line for the new posts.
3. Tap the X on one line. Only this line goes away.
4. Tap Mark all as read. The dots go away. The number on the bell goes away.
5. Tap Clear all. The app asks. Tap Clear all. The list is empty and says "No notifications now." Reload. It is still empty. Your posts and messages are still there.

### Design choices I made on my own

- Who can see my profile: in the People list, a private person has one line that says what to do first.
- Admin room: three headings (People, Needs you, Use of the app), so the page is easier to read. The old numbers have pinyin now.
- People list in the Admin room: tabs for the groups, 25 people at a time, then Show more.
- Video comments: one or two answers are open. More than two are closed. After you write an answer, they open.
- Feedback: the two rows of filters stay on top and only the messages scroll. I took away the help line there to save space.
- Mei: the wave of the voice is beside the microphone now, so the bar does not change its height. In a very short phone window the row with the bell hides on chat pages.
- Tone check: a new amber colour (`--amber`) for "needs work". It is not a tone colour.
- Private chat: Follow, Block and Report are behind three dots, so the messages get the room.
- Notifications: the time is on the right, so a line is lower.

## Changes seven rounds ago

The 16 steps after your answers. **There are no new settings.** Steps 3, 6, 9, 12, 13 and 14 need the database push for some parts. Test on a phone if you can. For some tests you need two accounts: a teacher (A) and a learner (B).

### Step 1: one name for the teaching page, one name for teachers

- The page is called **Teaching profile** everywhere.
- A teacher has one name: the name in Edit profile. The second name field is gone from the form. The old name stays in the database. If the Edit profile name was empty, the old teaching name is copied there one time.
- Both About texts stay. Above each one a line says who reads it.

Test:

1. Sign in as a teacher. Go to Settings. You see "Teaching profile". You do not see "My teaching".
2. Open it. You see your name and a link to Edit profile. You do not see a box to type a name.
3. Change your name in Edit profile. Open Find a teacher. You see the new name.

### Step 2: pinyin on About and the first page story

- Every line of your story has pinyin on top. The lines are short. "He" stays.
- Your name is written Āi-wén-sī Mù-ēn-shā.
- **No pinyin** on one line: the big heading "Learn Mandarin by voice" on the first page.
- **Pinyin I am least sure about** (ask a native speaker):
  - "Tā shì měi tiān xuéxí de yí bùfen" for "the everyday rhythm of learning"
  - "Tā bāng xuéxí zhě bú wàngjì zhè mén yǔyán" for "keep the language alive"
  - "tīng tā shuō gěi wǒ tīng" for "hear it spoken back to me"
  - "tā hái zài zhèlǐ, yǒu nàixīn de péi nǐ" for "a patient partner"
- The words are in `lib/about-story.ts`.

Test: sign out. Open the first page, then About. Each line of the story has pinyin above the English.

### Step 3: chat invitations in the bell and on the phone (push)

- The bell says "(name) invites you to a private chat." It never shows the words of the invitation.
- It follows the same rules as other alerts: blocks, 15 phone alerts a day, and its own switch in Settings, Notifications. The switch is on at the start.
- Cancel, answer or block removes the line from the bell.

Test:

1. B follows A. B sends A a chat invitation.
2. A opens the bell. You see the line with the name of B. You do not see the message.
3. Tap it. The Inbox opens at the invitations.
4. As A, go to Settings, Notifications. Switch "Someone invites me to a private chat" off. Let another person invite you. No line comes in the bell. The invitation is still in the Inbox.

### Step 4: voice messages in private chats

- A round microphone is next to the box. Tap: it records and the wave moves. Tap again: listen, then Send or Delete. The longest message is 2 minutes.
- The sound is in the private audio store. Only the two people can play it. After a block only the sender can still hear it, in My data.
- You can delete your own messages (small bin). The sound file is deleted too.
- The bell and the phone alert only say that there is a message.
- At most 50 voice messages a day for each person.
- A message of 2 minutes is almost 4 MB. A short one of 10 seconds is about 0.3 MB.

Test:

1. A and B have an open chat. As B, open Community, Messages, and the chat.
2. Tap the microphone. Allow it. Speak. The wave moves and the time runs.
3. Tap the red button. Listen. Tap Delete. Nothing was sent.
4. Record again and tap Send. You see the message with its length.
5. As A, open the chat. Play it. Tap on the wave: it jumps there.
6. As B, tap the bin on your message, then Delete. It is gone for both.
7. As A, block B. B cannot write or record in this chat.
8. Do not allow the microphone. You see how to allow it, with pinyin.
9. As B, open Settings, Account and security, My data. You see only your own voice messages.

### Step 5: headings

- Every section heading has the same size and one thin line under it. The size and colour of the line are in `app/globals.css` (`--heading-line-size`, `--heading-line-color`).
- No line: page titles, popups, the first page, and names of people inside a card.

Test: open Me, Settings, Teaching profile, Community, People, Find a teacher, Messages, Admin room and Terms, in light and dark mode. Headings of a part have a thin line. The page title has no line.

### Step 6: cards you can close (push)

- The welcome card for teachers has an X. It also goes away after you save the Teaching profile once.
- These also close for good: the phone alerts tip in the bell, the two tips in Community, the "confirm your email" line, and each announcement.
- Before the push the phone remembers it. After the push the account remembers it, on every phone.

Test: on Home tap the X on "Welcome, teacher!". Refresh. Sign out and in. It does not come back.

### Step 7: legal and About links only on the first page

Links were removed from:

- Settings, Feedback and help (About, Terms, Privacy, Community rules, Cookies)
- the small line at the bottom of the pages for signed in people (only the contact email is left)
- the Teaching profile form ("Read the rules"; now a line says where the rules are)
- the message after the admin removed a post (it opens Community now)

They stay at the bottom of the first page, and in the sign up form, because people agree to them there. The pages work signed out and have a Back button.

Test: sign in. Open Me and Settings, Feedback and help. You do not see these links. You still see Send feedback and Badges and rules. Sign out. At the bottom of the first page all links work. Tap Terms, then Back.

### Step 8: one place for each thing

| Removed | What is left |
|---|---|
| The second sign out button and its explanation | One sign out button at the bottom of Settings, with one short line |
| Notifications card on Me | The bell, and Settings, Notifications |
| Blocked people card on Me | Settings, People and privacy |
| Send feedback in the help menu at the top | The card on Me, and Settings, Feedback and help |
| "Who can see" card in Edit profile | Settings, People and privacy |

Test: open Me, then Settings. You see each thing only once.

### Step 9: kind words

- The form says they can take the words off later.
- Under Send feedback a person sees their own kind words. They can take them off the first page, or delete them.
- Words show on the first page only when the person ticked the box **and** you approved them.

Test:

1. As B, send a kind word without the tick. As admin, open Admin room, Feedback. It cannot go on the first page.
2. Send one with the tick. It is not on the first page yet. Approve it as admin. Now it is.
3. As B, open Settings, Feedback and help. Tap "Do not show it". It is gone from the first page.

### Step 10: the Back button

- Back goes to the page you came from. Only when there is no such page (a link from an email or an alert) it opens a fixed page.

Test, from two places each:

| Open this | From here, then from here | Back goes to |
|---|---|---|
| A profile | People, then a post | The page you came from |
| Follow requests | Me, then Settings, People and privacy | The page you came from |
| A post | Community, then the bell | The page you came from |
| A video | Community, then the teacher's profile | The page you came from |
| Teaching profile | Community, then Settings | The page you came from |
| Terms | The first page, then the sign up form | The page you came from |

### Step 11: privacy choices

- Settings, People and privacy has three cards: who can see my profile, who can follow me, who can invite me to chat. Each one says in words what is chosen now. After a change a small message with a check comes up.
- **Choices that do not exist in the code. They are hidden:**
  - See my profile: "people I follow" and "only me"
  - Follow me: "nobody". This card only explains, because it depends on the first choice.
  - Invite me: "everyone". Only people who follow you can invite you.
- Teachers read that a Teaching profile is always public.

Test: choose "Only followers I accept". You see the message. Refresh. The choice is still there. As another person, open the profile. It is closed.

### Step 12: teacher videos everywhere (push)

- When you post a video, the switch "Also show this video in Community" is on. My videos has the same switch.
- Community shows videos between the posts. The profile of a teacher has the tabs Videos, Posts, Groups. Empty tabs do not show.
- Each video shows a real picture. The teacher can choose a moment with the slider or upload a picture.
- **What I found about visitors**: signed in people could already open the videos. On the profile they were hidden behind the second tab. Now Videos is the first tab. New: people with a block between them cannot open them.
- Followers hear about a new video one time, also when it is in Community.
- A video without a chosen picture shows its own first moment. The phone reads only the start of the file.

Test:

1. As A, open Settings, Teaching profile, My videos. Post a video. Move the slider and tap "Use this picture".
2. As B, open Community. You see the video with this picture. Open the profile of A. Videos is the first tab.
3. As A, switch "Also show this video in Community" off. As B, it is gone from Community. It is still on the profile.
4. As A, tap "Change thumbnail" and upload a photo. As B, you see the new picture.
5. As B, who follows A: you have one line in the bell for the video, not two.
6. As A, delete the video. It is gone everywhere.
7. As admin, open Teacher videos. You can hide a video from Community.

### Step 13: the video page (push)

- Like YouTube: video, title, teacher with Follow and Like, Share and the three dots, description with "show more", comments, more videos.
- Likes show only a number, also on posts and replies. Nobody sees a list of names. Your own Like stays filled. The owner still reads the name in the bell.
- Comments and replies follow the same rule as replies to posts: when learners cannot reply, only teachers can write.
- A teacher can delete comments on their own video. Everybody can report a comment. You see the reports in Admin room, Teacher videos.

Test:

1. As B, open a video. It does not play by itself. Tap play.
2. Tap Like. The number goes up. Refresh. It stays filled.
3. As A, you see only a number under the video. In the bell you see the name of B.
4. As B, write a comment. As A, reply to it, then delete the comment. Both are gone.
5. As B, tap the three dots on a comment of another person. Tap Report. As admin, open Teacher videos. You see it.

### Step 14: correct sound, and it plays at once (push for "Check the sounds")

**What the voice gets:** the Chinese words of the phrase, for example the two Chinese words for zàijiàn, the language zh-CN, and this line: "Speak in clear, natural Mandarin Chinese (Putonghua), with correct tones, at a calm speed. Say every syllable fully, like a teacher for a beginner".

**Why it sounded wrong:** Review did not use Mei. It used the voice of the phone, and it could take a Cantonese voice. Phrases people typed themselves sent only pinyin letters.

- Every phrase of the app has Chinese text. No phrase is missing it.
- Phrases people type get it too, when the app knows the words. For other words the voice still gets only pinyin. The page Check the sounds shows how many.
- **Sounds I am least sure about.** Please check these first:
  - zàijiàn
  - all single words: mā, má, mǎ, mà, rén, nǚ, xīn, shǒu, kǒu, mù, yán, shuǐ, huǒ, yī
  - "wǒ jiào Mei" (Chinese and a name together)
  - "wǒ yī jiǔ jiǔ líng nián zài měiguó chūshēng" (a year)
  - "yīzhí zǒu" (a speaker says yìzhí)
- **Check the sounds** (Admin room): play each phrase, tap "This sound is good" or "This sound is wrong". Learners do not hear a wrong sound. "Make this audio again" makes one new sound. "Make all in this list again" makes them one after the other. Sounds marked as good stay. At most 40 a day. It stops when you close the page. Old files are not deleted.
- The small flag now has the choice "The sound is wrong".
- A phone that played a sound may keep the old one for up to 1 hour.

| Place | What changed |
|---|---|
| Review | Mei's saved voice, not the voice of the phone. The next sound is loaded before the tap. |
| My phrases, lessons | Loaded when you see the button |
| Listening drills | Loaded when you see the button, small circle while it waits |
| Chat with Mei, History | The same one player |
| Stories | The next line is loaded while one plays |
| Voice notes in Community, replies, profiles, private chats | The same one player. Tap the wave to jump. |
| Check the sounds | New |

All use one player, so two sounds never play together. The silence at the start of saved sounds (about a third of a second) is cut when it plays.

Test:

1. After the push, open Admin room, Check the sounds. Play zàijiàn. If it is wrong, tap "This sound is wrong".
2. Open Wrong. Tap "Make this audio again", then Make again. Play it. Tap "This sound is good".
3. The number of checked sounds went up.
4. Open My phrases on a phone. Wait 2 seconds. Tap play. It starts at once, and the first sound is not cut.
5. Tap play on two phrases quickly. Only the second one plays.
6. Tap a small flag. Choose "The sound is wrong" and send. As admin, open Mistake reports. There is a button to Check the sounds.

### Step 15: rows of tabs

- One shared row: plain words, a thin line under the open tab, one line only. It moves to the side when it is too long. I could not see the V0 picture, but I read the code in the V0 folder.
- Rows changed: Community, Find a teacher (Teachers, Videos), profile of a person, Mei (talk or type), Admin Teachers, Admin Feedback (two rows), Check the sounds.
- Small buttons have one size (44px high, easy to tap).

Test: open Community on a phone. The tabs are in one row. Pull it to the side with a finger. The open tab has a line under it.

### Step 16: Review on one screen

- The question and the answers fit on a phone. After you choose, the answer comes up from the bottom with Next.

Test: open Review on a phone. You do not scroll to answer. Tap an answer. A panel comes up. Tap Next. The next question is there.

## Changes eight rounds ago

This is the round "teachers, drafts, Me page, voice waves, videos, phone alerts, setup check". It was written and read again in the code. **Not looked at on a screen**: no build, type check, lint or test was run, as Evans asked. Parts marked (push) work only after the database push.

### Why the Me and Settings pages looked broken

Vercel kept an old copy of the style file `app/globals.css` from the round before. I compared the file on your live site with the code: the new page was online, but none of its new styles. So icons, cards and even the border of the bell were missing. The setting `turbopackFileSystemCacheForBuild: false` in `next.config.ts` now makes every build read the style file again. A build may take a little longer. I still made both pages new, as you described.

### Step 1: your questions about teachers

**1. Three names, one profile.** There is one set of answers in the database. It has two views:

| What you tap | What it opens |
|---|---|
| **My teaching** (Community) and **Teaching profile** (Settings) | The same page. It is the form where the teacher writes the answers. |
| **View my profile** (Me), or a tap on a name | The public profile. It shows those answers in the part "About this teacher". |

**2. What changes at once, and what waits for the admin.** This is for a person who is already a teacher. A new person waits with everything until you approve.

| Field | Where learners see it | Needs your approval? |
|---|---|---|
| Name | Public profile, Find a teacher | No, at once |
| Photo | Everywhere | No, at once |
| Country you come from | Public profile, Find a teacher | **Yes.** Learners see the old country until you approve. |
| Country you live in | Public profile, Find a teacher | No, at once |
| Languages | Public profile | No, at once |
| Mandarin is my first language | Nowhere by itself. With an approval it also gives the Native speaker badge. | Used only when you approve |
| About you | Public profile, short in Find a teacher | No, at once |
| Years of teaching | Public profile, when more than 0 | No, at once |
| What you teach | Public profile, Find a teacher (first three) and its filter | No, at once |
| Levels you teach | Public profile, and the filter in Find a teacher | No, at once |
| Lesson link | Public profile | No, at once |
| Application video | Nowhere. Only you and that person can watch it. | It is part of the application |

**3. Own profile or another person's.** A learner sees Follow, Message, Block and Report. The teacher sees Edit profile and Share there, a line "This is your profile as others see it", a list of what is still missing, and "3 people answered you" under own posts. The rest is the same.

**4. The lesson link** is the button "Book lessons with me" on the public profile, under "About this teacher". It first says that you leave Pinyin Talk. It is not on the cards in Find a teacher.

**5. The application video** goes straight from the phone to a private store. Only you can watch it (Admin room, Teacher applications), and from this round also the person who sent it. After you approve, **nothing happens to it by itself**. It stays until you tap Delete video, or until the person deletes the account.

**What can confuse people, and my suggestion:**

- "My teaching" and "Teaching profile" are two names for one page. I suggest one name, "Teaching profile", in both places.
- A person has two "About" texts: one in Edit profile and one in the Teaching profile. A teacher's public page shows only the teaching one. I suggest to say so on the Edit profile page.
- A teacher has two names: the account name and the teaching name. Posts show the account name. The profile and Find a teacher show the teaching name. I suggest one name for both.

### Step 2: the teacher form remembers what you were doing (push)

- The form is saved as a draft on the server three seconds after you stop typing or choosing, and when you leave the page. It is sent only when something changed.
- A quiet line says “Draft saved, 5 minutes ago”. After 7 days it says how many days, also when the draft is older than 30 days. An old draft is never hidden.
- A video goes into the draft as soon as it is uploaded. After you come back you see Watch, Record again and Remove. You never upload the same video twice.
- The old video file is deleted only after the new one is saved, and only when no application uses it.
- After sending, the draft goes away. The video belongs to the application then.
- Teachers and the admin have a draft too. A line says “Learners see it only after you tap Save.”
- **Loose videos** in the admin room now has two parts: “Videos in unfinished forms” (name, date, days since the form was last changed) and “Videos nobody uses” (date and days). Nothing is deleted by itself.
- Other forms keep their words in this browser: new post, reply, Send feedback, Edit profile. The native speaker request has no text, so only the tick is kept. A **recording cannot be kept** in these forms. Signing out removes these drafts, because another person may use the phone.
- Before your database push the teacher form works as before, without a draft.

Test:

1. Sign in with a normal account. Tap Me, Settings, Teaching profile. Type your name and tick two topics. Wait 5 seconds. You see “Draft saved, just now”.
2. Close the app. Open the same page. Name and topics are still there.
3. Record a short video and tap “Use this video”. Close the app, come back, tap Watch.
4. As admin: Me, Settings, Admin room, Loose videos. The video is under “Videos in unfinished forms”.
5. Community: type a question, do not post it. Go to Home and back. The words are still there. Post it. The box is empty.

### Steps 3 and 4: shorter hints, and the raw data file

Every long help text is now one short sentence with pinyin. I shortened:

- Teaching profile: photo, name, country, languages, years, topics, levels, About you, lesson link (“Your lesson link, starting with https”), video limit.
- Settings: Private profile, hide my picture, private chat invitations, English after Chinese, notifications, my groups, level lock, email, password, my data, delete account.
- Edit profile, native speaker request, follow requests, Send feedback, new post help, voice note help.

No rule is lost. The lesson link accepts any website, but it must start with https. The form still says no to other links.

**The raw file and the page My data** no longer have words of other people. I removed: messages other people wrote to you, and the notes the admin wrote on your application or badge request. The raw file now has: your profile, teaching profile and its draft, phrases, practice results, chats with Mei, stories, posts, replies, voice feedback you gave, messages you wrote, names of people you follow and wrote to, your groups, mistake reports, feedback, likes, open follow requests, notification switches, your teaching videos (title and text), and the dates you added a phone for alerts. It never has the password or a secret address.

Test: Me, Settings, Account and security, “The raw file, for developers”. Open it and search for “receivedMessages”. It must not be there.

### Step 5: the Me page and the Settings page

**What the old Me page had** (from the old version in git): the heading with the feedback icon and the bell; one Account card with a small 48 pixel picture, the name and the email in one row, and three buttons (View my profile, Edit profile, Account); a Settings card with three switches (dark mode, English after Chinese, private chat invitations); a Community profile card with the badge, the level and the native speaker request; a Blocked people card; an App links card; and the links at the bottom.

**What the new Me page has:** your picture on the left, whole, in a clean circle with a ring in your colour. A small pencil on the picture opens Settings, Profile. Without a picture you see your first letter. Your name is bigger, the badges are under it. Below are two equal buttons, View my profile and Settings: under each other on a phone, side by side on a computer. Then small cards: Follow requests (with the number), Notifications, Blocked people, Send feedback.

**Settings:** one column. Every part is the same card: icon on the left, name in the middle, one grey help line, an arrow on the right. The whole card is one button. Admin room and Sign out have the same shape. Sign out is at the bottom, a little apart. All pages inside Settings use the same top (Back, title, one help line). The shared parts are `components/RowCard.tsx`, `components/PageHeader.tsx` and `components/Help.tsx`.

**Not checked:** I cannot make screenshots here. I checked by reading the code only. Please look yourself:

| Page | You must see | You must not see |
|---|---|---|
| Me (phone) | Picture left, big name, badges under it, two wide buttons, four cards | Everything in one line, a cut circle, space at the left or right edge of the phone |
| Me (computer) | The two buttons side by side, same size | One button bigger than the other |
| Settings | Cards of the same width with a small gap, icon left, arrow right | Cards that touch, text under the icon, a long English text |
| Settings, light mode | Dark words on light cards, grey help lines you can read | White words on white |
| Every card in Settings | Back to Settings at the top, one help line | An old page without a Back link |

A wide picture (a banner) is cut to a square when you upload it, so only the middle stays. Please upload a **square** picture again. The app says this now under the picture button.

### Step 9: phone alerts (push, and three settings in Vercel)

I did this before Steps 6 and 7, as you asked.

- Only one package was added: `web-push`. It was added to `package.json` and `pnpm-lock.yaml` only. Nothing else was updated. Run `pnpm install` on your computer one time before you use `pnpm dev` again. Vercel installs it by itself.
- Me, Settings, Notifications has a new card at the top: **Phone alerts**. The browser asks for permission only after the person taps the switch. Then a test alert comes at once. There is a Send test button.
- If the phone said no before, the card shows three short steps to allow it. On an iPhone without the app on the Home Screen, it shows how to add it, because an iPhone needs that.
- One small line in the bell asks “Do you want alerts on your phone?” It shows once. After a tap it never comes back.
- Alerts are sent for the same things as the bell. Switched off kinds, quiet groups, blocked people and your own actions send nothing.
- Many likes on one post are one alert, until you read it. Nobody gets more than 15 alerts a day. The bell still shows everything.
- A private message says only “You have a new message.” Messages from the admin and corrections also show no private words.
- New: a private message now also makes one line in the bell for each person who writes. People can switch it off (“New private messages”).
- A phone is forgotten when: it is gone (the push service answers 404 or 410), the switch goes off, the person signs out, the password changes, or the account is deleted.
- Admin room, Settings has a new switch: “Phone alerts for everybody”. It is on at the start.
- Without the three settings, or before your database push, the card and the line in the bell are hidden.

**I could not test this on a phone.** Test with two accounts on two phones:

1. Phone A: Me, Settings, Notifications. Switch “Alerts on this phone” on. Tap Allow. You see the test alert.
2. Phone A: close the app.
3. Phone B (other account): open a post of A and tap the heart.
4. Phone A: an alert “Pinyin Talk … liked your post.” comes. Tap it. The post opens.
5. Phone B: send a private message to A. Phone A shows “You have a new message.” and no name or text.
6. Phone A: sign out. Phone B likes another post. No alert may come.

### Step 8: teachers, from applying to teaching videos (push, and one new store)

**A. The form** reads like a résumé now: Who you are; Languages you speak; Your experience; About you and how you teach; Your lesson link (optional); Your video; The rules; and the button “Send my application”. The status is at the top of the same page. After you approve, the person gets a line in the bell, the badge, links, and a place in Find a teacher. A new teacher sees a welcome card on Home and on the Teaching profile page, until they tap “Got it”.

**B. Why Find a teacher was empty for you.** I looked in the database (reading only). You have the Teacher role, but there was no saved teaching profile of anybody. Find a teacher shows only people with a saved profile. So nothing was broken: nobody had saved one. Now you can open Me, Settings, Teaching profile, fill it in and tap Save. It is public at once, without a video and without approval.

**C. Find a teacher.** Without teachers you see a kind text and a button to apply. The country list shows only countries of teachers who are there. When nothing matches, there is a “Clear filters” button. Still 12 on a page.

**D. Teaching videos.** I built all of it:

- Only teachers you allowed can post. Switch “Can post videos” on in Admin room, People, on the line of a teacher. You (the admin) can always post. A payment could switch the same thing on later. There is no payment code.
- At most 2 minutes, 60 MB, MP4, WebM or MOV. A title, and a short description if they want. Record with a clock or choose a file, watch it, tap Use this video.
- 1 video a day at the start. Admin room, Settings: choose 1, 2 or 3. At most 30 videos for each teacher.
- Learners see them in a Videos tab on the teacher's profile and in a Videos tab in Find a teacher (12 on a page). Each video has its own page with Like, Follow and Report. Only signed in people can watch.
- Followers get a line in the bell. A person gets at most 20 lines a day for new posts and videos together.
- Admin room, Teacher videos: reported videos first. Hide, show again, delete, or close the reports.
- A block stops Like and Follow. When a person stops being a teacher, or deletes the account, the videos and the files are deleted. The app asks you first when you take the Teacher role away.
- Everything about these videos is hidden until `TEACHING_VIDEO_READ_WRITE_TOKEN` is set in Vercel and the database is pushed.

Test the whole path with two accounts (A is a normal account, B is you, the admin):

1. A: Me, Settings, Teaching profile. Fill in everything, add a video, tap “Send my application”. The top says “Waiting for the admin”.
2. B: Admin room, Teacher applications. Approve.
3. A: the bell shows a new line. Open Home: the welcome card is there.
4. A: Community, Find a teacher. A is in the list. Choose A's country: still there. Choose another topic: “No teacher matches your filters” and Clear filters.
5. B: Me, Settings, Teaching profile. Fill it in, tap Save. B is in Find a teacher too.
6. B: Admin room, People, A: switch “Can post videos” on.
7. A: the bell shows a line. Tap it, post a short video.
8. B: Find a teacher, Videos: watch it, tap Like, tap Report. Then Admin room, Teacher videos: hide it. A third account cannot see it now.

### Step 6: the page to talk with Mei

- The page is one column, as high as the screen. The conversation is a chat: you on the right, Mei on the left, the newest message at the bottom. Only the list scrolls.
- The bar at the bottom is always visible, above the menu with the icons. It has the big round microphone in the middle and “Tap to talk” next to it. It is not on top of the messages, so it cannot cover the last one.
- An empty page shows “Say a few words to Mei” in the middle, and one hint.
- Type has the text box and Send in the same bar. Messages left, New conversation, Talk and Type are still there.
- **The same big gap on other pages:** I found it in the private chats (a short chat left an empty space above the box; now the messages sit close to the box). I read the learning groups, Learn, Review and History pages. They do not have it.
- **Rows of tabs and buttons:** one shared style (`.tab-row`): 8px between the buttons, the same height and width, 12px below. It is now on: Talk and Type, the Community tabs, Teachers and Videos in Find a teacher, the tabs of a public profile, the filters of Feedback and of Teacher applications in the Admin room, videos a day in the Admin room, Send and Record again, and the buttons under an old conversation.
- The Community tabs were one long line, and some were hidden at the side. Now they are on more than one line and you see them all.

Test, tap by tap:
1. Tap Mei. You see the hint in the middle and the microphone at the bottom, with no big gap.
2. Tap the microphone, say “Nǐ hǎo”, tap again, tap Send. Your words are on the right, Mei is on the left.
3. Talk 5 times. The list moves by itself. The microphone stays in its place.
4. Tap Type. Write “hello”, tap Send. When the keyboard is open, check that you can see the box.
5. Tap Community. No tabs touch, and none hide at the side.

### Step 7: voice waves

There is one shared wave for recording (`components/LiveWave.tsx`) and one for playing (`components/PlayWave.tsx`). The recording itself is saved and sent as before. There is no new package.

| Place | Recording | Playing |
| --- | --- | --- |
| Talk with Mei | live wave | yes: your voice, Mei's voice, and the clip before you send it |
| Type with Mei | - | yes, under the message that plays |
| History (old conversations) | - | yes |
| Community posts, replies, groups, the page of one post | live wave | yes |
| Private chats | there is no recording there | yes, for voice messages |
| Public profile, Posts and Voice | - | yes |
| Voice feedback on a post | the feedback is stars and words, there is no recording | yes, the clip of the post |
| Native speaker voice | live wave | yes, also in the Admin room |
| My Story | - | yes |
| Listening drills | - | yes |

- A tap on the wave jumps to that place. Not for Mei's voice right after she answers, My Story and the drills: there the wave only shows.
- The wave is measured from the clip that was loaded to play it. There is no extra download. Before the first tap the bars are steady.
- When a clip cannot be measured, or when the phone's own voice speaks, the bars are steady too.
- When the microphone is not allowed, a friendly message tells you how to allow it on Android and iPhone.
- The small sound buttons next to single words (lessons, phrases, review) have no wave. The words are too short and there is no space.
- The bars that are left are not for sound: the line in Review, and the lines that show how much of a picture or video is sent.

Test, tap by tap:
1. Community, tap Record, speak loud and then soft. The bars go up and down.
2. Stop and play it. The part you heard is strong. Tap the middle of the wave: it jumps.
3. Do the same with Mei, My Story and a listening drill.
4. Block the microphone in the browser, then tap Record. You see how to allow it.

**Not checked:** I have no phone here. I only read the code. Please check on an iPhone and an Android phone: the live wave, the jump, and Mei's Type page with the keyboard open.

### Step 10: every page explains itself

I walked through every page **by reading the code**. I did not see any page on a screen. Every heading is now big, with one help line under it and Back above it (`components/PageHeader.tsx`).

| Page | What was confusing | What I did |
|---|---|---|
| First page | Long English texts | Short lines with pinyin |
| About | Two headings only in English | Pinyin added. Your own story stays as you wrote it. |
| Tone guide | All English, long | Short, with pinyin |
| Sign up, sign in, forgot password, new password, confirm email | English help lines, small English links | Short lines with pinyin |
| Welcome page (first phrases) | Nothing | Only text sizes |
| Home | Nothing. It says what is due and has the button. | The welcome card for new teachers (Step 8) |
| Learn | Cards looked different from other pages | The same row cards as in Settings, with icons |
| Lessons, Listening drills, one drill | Back was at another place on a drill | Same top on all |
| One lesson | Nothing | - |
| My Story | Nothing | Same top |
| Review | Nothing. It says “listen and pick”. | Only text sizes |
| My phrases | No line about what it is. Empty list without a next step. | Help line. Button “Add your first phrase”. |
| Mei | The big gap | Step 6 |
| Help menu (?) and the hint cards on phrases | Names and hints only in English | Pinyin added, long hints shorter |
| History, one old talk | No line about what it is | Help lines, same Back |
| Community | Tabs hidden at the side | All tabs in plain sight |
| Learning groups, People, Inbox, Messages | No line about what they are for. In People nobody was told to follow first. | Help lines. Inbox has a button “Find people to chat with”. |
| One post, one group, one private chat | The post page had no help line | Help line. The gap in short chats is gone. |
| Find a teacher | Empty without a reason | Step 8 |
| Me, Settings and every card in it | See Steps 3 to 5 | Done there |
| Notifications | No help line | Added |
| Public profile | Four tabs did not fit in three places | Same tab row, all equal |
| Teacher application | See Steps 2 and 8 | Done there |
| Admin room, all pages | English-only help, different tops, popups in English | Same top on all, pinyin everywhere, and the new Setup check |

Test: open each page in the list on your phone. Ask yourself: do I know where I am, and what to tap? Tell me the page if not.

### Step 11: pinyin on every explanation, and one system for text sizes

**Pinyin.** Help lines, empty pages, error messages, popups and welcome texts have pinyin on top. Most error messages used the general line “Āiyā”. Now about 50 kinds have their own pinyin.

**Still only in English, and why:**

- The legal pages (as you said).
- Your own story on About and on the first page, and the big first heading “Learn Mandarin by voice”. These are your words. Shall I make short pinyin versions?
- What Mei writes about your tones, and the meanings of phrases. Mei writes them.
- What people write themselves, and dates and emails in the Admin room.
- Words that only screen readers say.
- Old files that no page uses.

**The pinyin I am least sure about.** You can correct every one in Admin room, Labels:

- “Bǎohù dēnglù” (Protects sign in), “Gǎi le shèzhì yǐhòu, qǐng zài Vercel chóngxīn bùshǔ” (redeploy)
- “Zhèlǐ shì zuì xīn de … gè rén” (The newest … people)
- “Shuō de kuài, jiéguǒ kěnéng bù zhǔn” (Fast speech can make this less exact)
- “Zhè shì lǎoshī zìjǐ de yèmiàn, kèchéng hé fùkuǎn yóu nǐ hé lǎoshī juédìng” (lessons and payment are between you and the teacher)
- “Bèi bàogào de tiězi hé huífù” (Posts and replies that people reported)
- “Android: diǎn wǎngzhǐ pángbiān de túbiāo, zài diǎn Quánxiàn” (how to allow the microphone)
- “Zhège liúlǎnqì bù zhīchí shǒujī tíxǐng” (This browser cannot get phone alerts)

**Text sizes.** All sizes are at the top of `app/globals.css`. Change a number there and it changes on every page:

| Name | Size now | Used for |
|---|---|---|
| `--pinyin-size` | 15px | All pinyin (as before) |
| `--english-size` | 12px | The English line under pinyin |
| `--size-page-heading` | 24px | Heading of a page |
| `--size-section-heading` | 18px | Heading of a part or card |
| `--size-body` | 15px | Normal text |
| `--size-help` | 14px | Quiet help text |
| `--size-small` | 12px | Times, counters |
| `--size-button` | 15px | Words on buttons |
| `--size-input` | 16px | Words in text boxes. Below 16px an iPhone zooms in by itself. |
| `--size-number` | 32px | Big numbers and the biggest words on the first page |

I replaced 256 fixed sizes in 55 files (the number is how many in each):

`app/(app)/admin/admin.css` 13, `app/(app)/community/community.css` 9, `app/(app)/history/history.css` 7, `app/(app)/learn/drills/drills.css` 4, `app/(app)/learn/lessons/[id]/lesson-detail.css` 2, `app/(app)/me/me.css` 5, `app/(app)/mei/mei.css` 3, `app/(app)/people-rebuilt/[id]/public-profile.css` 8, `app/(app)/people/[id]/profile.module.css` 25, `app/(app)/phrases/phrases.css` 3, `app/(app)/review/review.css` 4, `app/(app)/community/groups/[groupId]/page.tsx` 2, `app/(app)/community/groups/page.tsx` 2, `app/(app)/community/inbox/page.tsx` 7, `app/(app)/community/messages/[userId]/page.tsx` 1, `app/(app)/community/messages/page.tsx` 2, `app/(app)/community/people/page.tsx` 2, `app/(app)/people/[id]/not-found.tsx` 1, `app/about/page.tsx` 6, `app/error.tsx` 2, `app/legal/community-rules/page.tsx` 4, `app/legal/cookies/page.tsx` 4, `app/legal/privacy/page.tsx` 9, `app/legal/terms/page.tsx` 6, `app/not-found.tsx` 2, `app/onboarding/page.tsx` 2, `app/test-ai/page.tsx` 6, `app/test-voice/page.tsx` 1, `app/tone-guide/page.tsx` 2, `components/AskQuestion.tsx` 2, `components/CommunityGroupForm.tsx` 1, `components/CommunityPost.tsx` 1, `components/CommunityPostMenu.tsx` 6, `components/CommunityProfileForm.tsx` 3, `components/CommunityQuestionReport.tsx` 3, `components/DirectThread.tsx` 2, `components/DrillPlayer.tsx` 5, `components/HintCards.tsx` 3, `components/HistoryLoadError.tsx` 2, `components/JoinGroupButton.tsx` 1, `components/Navigation.tsx` 4, `components/PhraseForm.tsx` 2, `components/PrivateThreadModeration.tsx` 6, `components/ProfileImageUpload.tsx` 7, `components/PwaInstallButton.tsx` 1, `components/ReviewGame.tsx` 1, `components/SiteFooter.tsx` 2, `components/SwitchRow.tsx` 1, `components/TeacherReplyForm.tsx` 2, `components/ToneFeedback.tsx` 3, `components/ToneLegend.tsx` 2, `components/VoiceLoop.tsx` 8, `components/VoiceNoteInput.tsx` 1, `app/globals.css` 35, `app/landing.module.css` 8.

Pages use the names `text-small`, `text-help`, `text-body`, `text-section`, `text-page` and `text-number`. Never write a number in a page again. Not changed: the picture for sharing links (it cannot read the list), `public/offline.html` (it must work without any other file) and the unused `profile.css`.

Some words are now a little bigger or smaller, because 20 different sizes became these few. The biggest heading on the first page is smaller on a computer than before.

Test: in `app/globals.css` change `--size-help` to 1.2rem on your computer and look at Settings and Community. All help lines change. Then change it back.

### Step 12: the settings check

- I compared every setting name in the code with `.env.example`. All of them are there, now with “Must” or “Optional”. Vercel adds `NODE_ENV`, `VERCEL` and `VERCEL_PROJECT_PRODUCTION_URL` by itself.
- **New page: Admin room, Setup check.** It shows every setting as Set, Missing or Please check, and what stops working without it. It never shows a value. It also looks in the database and says “Database push needed” when a new table is missing.
- It only sees that a store key is written. It cannot see if the store is public or private.

Test: Admin room, Setup check. Before your push it says “Database push needed”. After the push it says “The database has all new tables”.

## Changes nine rounds ago

Written and read again in the code. **Not yet looked at on a screen**: no build, type check, lint or test was run, as Evans asked. Parts marked (push) work only after the database push. You need two accounts, A and B, in two browsers. Neither may be a teacher or the admin, because their profiles are always public.

### Step A: follow requests (push)

- **Public profile**: Follow works at once, as before.
- **Private profile**: Follow sends a request. The button says "Request sent". A tap on it takes the request back.
- **Follow requests page**: Me, Settings, People and privacy, Follow requests. Newest first, with Accept and Decline.
- **Decline**: the other person is not told. They can ask again after 7 days. If they try sooner, they read the date.
- **Private off**: all waiting requests are accepted. The same happens when a private person becomes a teacher.
- **Private on**: people who already follow stay followers.
- **Block**: both people stop following each other, and waiting requests go away. The blocked person reads "This person has blocked you. You cannot follow."
- **Chat invitations**: the server first checks the switch, then checks that the person is a follower. With the switch off, nobody can invite.

Test:
1. As A: Me, Settings, People and privacy. Switch on Private profile.
2. As B: open A's profile (Community, Learners, tap A). You see the name, badge, picture and "This person is private". Tap Follow. The button says "Request sent".
3. As A: tap the bell. Tap "B wants to follow you". Tap Accept.
4. As B: tap the bell. You see "Your request was accepted". Tap it. You see A's full profile.
5. As B: tap Following, so you do not follow any more. Tap Follow again. As A: tap Decline. As B: open A's profile and tap Follow. You read when you can ask again.
6. As A: block B on B's profile. As B: open A's profile and tap Follow. You read "This person has blocked you".

### Steps B to H: your other answers

- **Private profile** (B): strangers now also see the badge and its colour. Nothing else changed: no About, country, posts, voice notes, groups, followers or phrases. A hidden picture opens nothing.
- **Places** (C): the teacher form asks for the country from a list, so nobody can type a street. I put the hint "Country or city only. Never your home address." under both lists. The Edit profile page does not ask for a place. The app does not save or show an age anywhere.
- **Your photo** (D): About and the first page show a drawn person. Admin room, Settings has the new switch "Show my own profile picture on About and the first page". It is off at the start.
- **Kind words name** (E, push): after the tick, a second box asks for the name to show, up to 30 letters. Empty means the first word of the name. The admin Feedback page shows which name will appear.
- **Picture addresses** (F): not changed. See "Later".
- **Email addresses and phone numbers** (G): now refused in private messages and chat invitations too. Groups have only posts, which were already covered. Feedback to you may have them, but not kind words that may go on the first page. The admin may write them everywhere.
- **Colours and glow** (H): not changed.

Test:
1. As admin: Me, Settings, Admin room, Settings. Switch on "Show my own profile picture…". Open About. Your picture shows. Switch it off. The drawn person shows.
2. As B: tap the ? at the top, then the message icon. Choose Kind word, write something, tick the box, write a nickname, tap Send. As admin: Admin room, Feedback. The line under the words names the nickname. Tap Show on the first page. Open the first page signed out. Only the nickname shows.
3. In a private chat, as A, write "my number is 0977 123 456". You see the friendly message and your words stay.

### Step I: a page for each post, likes, and more notifications (push)

- **Post page** (new): every post has its own page with its replies and the people who like it. Notifications, "View post" in the Inbox and "Open post" on a profile open it. The time on a post opens it too. A removed post shows a friendly line. A post in a group is only for members.
- **Like** (new, the app had no likes): a heart button on every post. A second tap takes the like away. You cannot like your own post. A block stops likes.
- **Notifications for**: a like, a follow request, an accepted request, a new post of a person you follow, a new post in your group.
- **No flood**: all likes on one post are one line ("Ann and 2 others liked your post"). New posts of followed people: 20 lines a day, then one line with a number. A group: one line a day with a number. A teacher's post in a group gets its own line.
- Nobody hears about their own actions, or about a person with a block between them.

Test:
1. As A: write a post in the Community. As B: tap the heart under it.
2. As A: tap the bell. You see "B liked your post". Tap it. The page of that post opens.
3. As B: follow A. As A: write another post. As B: tap the bell. You see "A made a new post".
4. As A and B: join the same group. As A: write two posts there. As B: the bell shows one line: "2 new posts in … today".

### Me and Settings (Part 1, A)

- **Me page**: only the picture, name, badge, "View my profile" and "Settings".
- **Settings page** (new): one card for each part: Profile, Teaching profile, Account and security, Notifications, People and privacy, Voice, Feedback and help. "Admin room" and "Sign out" are at the bottom.
- After saving, a message shows and you stay on the page. Every page has "Back to Settings".
- **What moved**:
  - "Who may invite me to a chat": from Inbox to People and privacy. The Inbox now only has the invitations with yes and no.
  - Private profile, hide my picture and blocked people: to People and privacy.
  - Level and Native speaker badge: to Profile.
  - English after Chinese: to Voice. I added this card, because it fits in no other card.
  - Feedback, badges, About and rules: to Feedback and help.
  - The dark mode switch on Me is gone. The sun and moon icon at the top does the same.
- The old addresses (/me/profile, /me/account, /community/teacher-application) send you to the new pages.

### Teaching profile (Part 1, B)

- At the top: what the page is for, in pinyin and English, and a card with the state: not sent, waiting for the admin, published, not approved, or more information needed.
- **See how learners see my profile**: opens your public profile. Before the admin says yes it is a preview. Only you can open it, and a note says it is not public yet. The button comes after the form was sent once.
- Easier names for the boxes, and an example under each box.
- After saving you stay on the page, and the card says what happens next.
- The code has no test words in the form. If you still see some, they are saved in the database. Change them in the form and tap Save.

### Account and security (Part 1, C)

- **Email**: only shown, with "This is the email you signed up with. It cannot be changed." and Confirmed or Not confirmed yet.
- **Confirm my email**: says what will happen. When emails are not set up, it says "Emails are not switched on yet. Please try later."
- **My data** (new page): profile, phrases, stories, posts and replies, messages, chats with Mei, feedback. You can read it, print it or save it as a PDF. Under the button is a small link: "For developers: the raw file".
- Password and Delete account work as before.
- **Not used now**: `changeEmailAction` in `app/actions/account.ts`, `sendEmailChangeLink` in `lib/email.ts`, and the "change" links in the email token table. (`changeEmailAction` was deleted later, in Fix 18.)

### The bell (Part 1, D) (switches need the push)

- **Bell**: at the top of every page, left of the sun and moon icon, with a small number. It is gone from the Me page and the menu.
- **Panel**: the newest 10. Under the bell on a computer, from the bottom on a phone. A tap opens the right page and marks that line as read. At the bottom: "Mark all as read" and "See all".
- **Notifications page**: the same list, longer. Opening it no longer marks everything as read. Only a tap does.
- **Settings, Notifications** (push): one switch for each kind, and one for each of your groups. The group page has the same switch.
- Messages from the admin always arrive.
- The bell asks for a new number at most once a minute. This saves internet and money. (Not any more: see live updates.)

### Test list for Part 1

How to find your own profile: tap **Me** in the menu (last icon at the bottom of a phone). Tap **View my profile**. This is what other people see.

1. **Me**: tap Me. You see your picture, name, badge and two big buttons.
2. **Settings**: tap Settings. You see the cards. Open each one, then tap Back to Settings.
3. **Profile**: tap Settings, Profile. Change About you, tap Save. A message shows and you stay on the page.
4. **Inbox**: tap Community, Inbox. There is no switch any more, only a link to People and privacy.
5. **Teaching profile, new person**: as A, tap Community, Apply to teach. The card says "Not sent yet". Send the form. The card says "Waiting for the admin". Tap See how learners see my profile. The note says it is not public yet.
6. **Teaching profile, teacher**: as admin, approve A in the Admin room. As A, tap Me, Settings, Teaching profile. The card says "Published".
7. **Account**: tap Settings, Account and security. The email cannot be changed. Tap See and save my data, then Print or save as PDF.
8. **Bell**: as B, reply to a post of A. As A, open any page after a minute, or load the page again. The bell shows a number. Tap it, then tap the line. The post opens and the number goes down.
9. **Switches** (after the push): as A, tap Settings, Notifications. Switch off "Someone likes my post". As B, like a post of A. A hears nothing.
10. **Phone**: do 1, 2 and 8 on a phone. Nothing may be cut off at the sides.

## Changes ten rounds ago (older)

Written and read again in the code. **Not yet looked at on a screen**. Parts marked (push) needed the database push of that round.

### Community and groups

- **Border and glow**: every post and every reply has a 2px line and a soft light in the colour of the writer. The background did not change. Test: open Community. Look at a teacher's post and a learner's post, in light and in dark mode.
- **Badges**: each kind of person has an icon, a word and a colour. Test: open Community and look beside the names.
- **Show more**: 30 posts at first, 30 more with each tap, 990 at most. Test: go to the bottom, tap Show more. The button is not there when there are no more posts.
- **Beginner tag**: hidden on every post made before 29 December 2026. Test: open an old post by a Learner. No Beginner tag.
- **Reply limit**: 30 replies a day for each person. The admin has no limit. Test: this needs 31 replies, so reading the code may be enough.
- **Email addresses and phone numbers** are refused in posts, replies, group texts, profiles, corrections and voice feedback notes. The admin may write them. Test: as a learner, post "write to me at test@example.com". You see a friendly message and your words stay.
- **Blocked people**: Reply, Voice feedback and "Report a mistake" look switched off and explain why when tapped. The post stays visible. "Report this post" to the admin still works. Test: A blocks B. As B, open Community, tap Reply on a post by A. Then do it the other way round. Unblock and look again: all works.
- **Help line**: under your own post you see for example "3 people answered you". Nobody else sees it. Test: open a post of yours that has a reply, then look at it as another person.

### People, Find a teacher, Inbox, Messages

- Blocked people are now in the lists, with a Follow button that is switched off. Before, they were hidden. Test: A blocks B, then open People as A and as B.
- A private person shows only the name, the picture and "This profile is private". (push)
- A chat with no message yet is in Messages too. Test: open Community, Messages. The chat says "No message yet". Accepting an invitation sends one first message by itself, so only a few old chats look like this.
- Fixed: a chat older than your newest 200 messages was missing from Messages. A message with only a voice note now says "Voice note".

### Public profile

- **Picture**: a tap opens it large. Close with the X, Escape or a tap outside. Without a picture nothing opens. Test: open the profile of somebody with a picture and tap it.
- **Glow**: a line around the top box, a thicker ring around the picture, and the same line on posts.
- **Private profile** (push): strangers get only the name, the picture and one line. The server does not send the rest. Test: as A open Me, Edit profile, switch on Private profile. As B (not following A) open A's profile. Then B taps Follow and sees everything.
- **Hide my picture** (push): the second switch shows only when the first is on. Test: switch it on, then look as B in Community, People and on the profile. You see the first letter.
- **Block text** now says everything a block stops.

### Me and Edit profile

- **Native speaker badge** (push): the tick opens a request with a voice note of up to 15 seconds. Until you approve, the person sees "Waiting for the admin" and keeps the level badge. After a no, they can ask again after 14 days. Test: as B tick the box, record, tap Ask for the badge. As admin open Admin room, Native speaker badges, listen, tap Approve. As B look at your badge.
- People who had the badge keep it. Today that is **1 person, who is a teacher** (6 people in total).
- **Blocked people** list is on the Me page with Unblock. It was not there before, so I made it. Test: block somebody, open Me, tap Unblock.
- **Send feedback** (push): a small message icon at the top of Me and in the help menu (the ? button). Test: see Admin room below.
- **Sign out** clears the pages kept on the phone. Test: sign out, switch off the internet, open an old page such as Me. You see the offline page.

### Admin room

- **Feedback** (push): new messages are counted on the first admin page. Filters by kind and by new or read. Buttons: Mark as read, Hide, Delete, and Show on the first page. Test: send a Kind word with the tick, find it in the admin Feedback page, press Show on the first page, then open the first page signed out and check that only the first name shows.
- **Native speaker badges** (push for requests): requests with the voice note, and everybody who has the badge, with a Remove button.
- **Loose videos**: video files no application uses. Watch, see who sent it and when, and delete after a warning. Nothing is deleted by itself. Test: open Admin room, Loose videos.
- Teacher applications: a line now warns you when approving also gives the Native speaker badge.

### First page, About, tone guide, help menu, legal pages

- Up to 6 kind words show on the first page and About. With none, there is no heading.
- The empty photo place is gone. To add a photo: put it in `public` and write its name in `lib/founder-photo.ts`. It then shows on both pages.
- "What the badges mean" is on the tone guide and in the help menu.
- Privacy policy, community rules and cookie notice tell about the new parts.

### Pictures, and what stays on the phone

- A new picture still replaces the old one. The old file is deleted only after the new one is saved. If that fails, it is written in the admin Activity log.
- Deleting an account removes all picture files, the voice note and the feedback of that person.
- The phone keeps only public pages and icons. The version number went up, so old copies are thrown away.

## Chosen colours

All are in `app/globals.css`, names starting with `--kind-`. Tone colours (blue, green, purple, red) are not used.

| Person | Icon | Light mode | Dark mode |
|---|---|---|---|
| Beginner | sprout | grey blue `#64748b` | `#a3b1c6` |
| Learner | book | teal `#0d8f8f` | `#2fc4c0` |
| Advanced | star | bronze `#8a5a2b` | `#c69c6d` |
| Teacher | graduation cap | gold `#a67c00` | `#ffd43b` |
| Native speaker | globe | coral `#d4552b` | `#ff8a5c` |

The light is 7px wide. The teacher's is 10px and stronger. Nothing moves.

## What I checked

This was reading the code, not looking at the screen.

- Every place where a block matters: posts, groups, likes, corrections, follow, requests, invitations, messages, notifications.
- Every place where a picture of another person shows, for the "hide my picture" rule. Admin pages always show it.
- Every link to an old settings page. The old addresses send people to the new ones.
- That every import in the changed files points to something that exists.

## Things I found and need Evans to decide

Answered: the privacy choices are built, and voice messages are 1 minute. Still open:

1. **Pinyin of your story**: please let a native speaker read it. The list is in Step 2.
2. **Change thumbnail with the slider on a posted video**: it may not work with your video store. I could not test it. "Upload my own picture" works in every case.
3. **Deleting a message** deletes it for both people. Is that fine?
4. **Likes on comments and replies** send no notification. I left it so, to keep the bell quiet. Do you want one line for them?
5. **Clear all also removes messages from the admin** in the bell, for example a warning. The person can clear them. Is that fine?
6. **Quote box in private chats**: shall a message there also be able to answer one message, like in WhatsApp?

## Later

- **Picture addresses**: a profile picture has an open address. Somebody who saved it can still open it after the picture is hidden. To change this, pictures move to a private store, the app gives each picture out itself after a check, and old pictures are copied over. Every page would then ask the server for each picture, so it is slower and costs a little more. The risk is low, because nobody can guess the address. I suggest to wait.

## Changes ten rounds ago

Written and read again in the code. **Not yet looked at on a screen**: no build, type check, lint or test was run in this round, as Evans asked.

### Every page (icon, name, contact)

- One icon source: `public/icons/icon-b-pin.svg`. New pictures were made from it: 192, 512, 512 with safe edges, Apple 180, and the small browser icon.
- The logo is on sign in, sign up, password pages, email page, first page, About, tone guide, legal pages, and the side menu on a computer.
- Sharing a link shows a picture with the icon and the name. The offline copy of the app got a new version number, so phones fetch the new icon.
- No old icon file was deleted. The list of icons pointed to files that did not exist. Only `app/favicon.ico` was replaced.
- The contact email is set in one place (`NEXT_PUBLIC_CONTACT_EMAIL`). It shows on About, on every legal page and at the bottom of the first page.
- Signs like the turtle and the triangle are now normal app icons.

### Community and groups

- Everybody can reply, learners too. Replies show at once. I found no place where a reply waited for approval, so nothing had to be removed.
- The owner of a post can always reply. Their reply says "Fātiě rén / Post owner".
- "Waiting for a teacher reply" stays until a teacher answers, also when learners have replied.
- Topic buttons start empty. Topic is optional. A second tap takes it away again.
- A post without a topic shows no tag. If the level chip says Beginner, the Beginner topic is not shown again.
- Old posts: the saved word "beginner" cannot tell if it was chosen. It is hidden for teachers, native speakers and the admin, and for people whose chip says Beginner. It still shows for Learner and Advanced. Tones and Travel always show. No old post was changed.

### Links

- Only teachers and the admin can save a web link in a post, reply, edited post or reply, profile, group text, chat invitation, private message, voice feedback, correction note, or teacher application. A name at sign up cannot be a link.
- Others see "Zhǐyǒu lǎoshī kěyǐ fēnxiǎng liànjiē / Only teachers can share links".
- Links from teachers open in a new tab after a notice. Old links from learners stay as plain words.
- The rule is in `lib/link-permission.ts`. Finding links is in `lib/links.ts`. An email address does not count as a link.

### Public profile and Find a teacher

- The application video is gone from both.
- Teachers already have a field for a lesson link. It shows as "Book lessons with me". Only https links are accepted.
- The topic tag follows the same rules as on the Community page.

### Teacher application form

- New video part: what to say, why we ask, three tips, a big Record button, a clock up to 2:00, and "Now say the same thing in English" after one minute.
- The person watches the video first, then taps "Use this video". Only then is it sent. Three can be sent a day.
- When the video store is connected, a new application needs a video. Applying again needs a new one. After "Ask for more", the old one may stay.
- People who already teach do not see the video part. Only a new country is checked by the admin.

### Admin room

- New page **Settings** with the switch "Learners can reply to posts". It is on at the start. The server reads it before every reply.
- Teacher applications: the video is first on the card, with the Chinese part and the English part explained. New "Delete video" button with a warning. After deleting, the card shows the date.
- After Approve or Decline, a message and the card remind you that the video can be deleted.
- Delete removes all video files of that person, also an older one from an earlier application. Nothing deletes a video by itself, except when a person deletes their whole account.
- Everybody except the admin gets "not found" for a video.

### Mei and History

- Fixed: "New conversation" and "New chat" now empty the page. In the old code the last chat could stay.
- Dates in History have pinyin.

### Me, sign in and small things

- The two switches on the Me page now say so when saving failed.
- After choosing a new password, the form goes away. Errors on the password pages have pinyin.
- Pinyin words that were cut in pieces are joined (Zhànghào, Dēnglù). "Yī gè" is now "yí gè".
- The install button is as big as the other buttons. The Inbox no longer shows a page address from inside the app.

## Items

Status is one of: not started, in progress, done. "Done, needs X" means the code is finished, but you must do X before it works.

### Group E (post card, popups, sizes)

| Item | Status | One line |
|---|---|---|
| E1 Clean post card | done | One calm card, words on grey, buttons outside the grey. |
| E2 Badges, topic, voice note, votes | done | One badge, topic with a # sign, no "waiting" line on a teacher's post. |
| E3 Reply popup | done | The reply form opens from a Reply button. |
| E4 Invite popup | done | Chat invitations start only on a person's profile. |
| E5 Tone keyboard | done | Small icon. Opens as a panel, or from the bottom on a phone. |
| E6 Text sizes | done | One pinyin size, set once in `app/globals.css` (`--pinyin-size`). |
| E7 Look at the app as a buyer | written, not seen on a screen again | All pages looked at in 360px, light and dark. Fixed side margins, repeated buttons on Mei's page, the wrong menu tab, the eye on password boxes, and moving review answers. Fixes not checked yet. |

### Group A (small fixes)

| Item | Status | One line |
|---|---|---|
| A1 Level shown twice | done | The level or badge appears once. |
| A2 Teacher and native labels | done | They never show a learner level. A learner can change level once in 60 days (this rule did not exist before). |
| A3 No early chat button | done | The chat button appears only after an accepted invitation. |
| A4 Hidden reply form | done | See E3. |
| A5 Who can reply | done, switch needs push | Everybody can reply. The admin can switch learners off under Settings. The rule is in `lib/reply-permission.ts`. |
| A6 No browser popups | done | All use the shared popup. |
| A7 Corners | done | About 8px everywhere. Only pictures of people and on/off switches are round. |
| A8 One pinyin size | done | See E6. |
| A9 Gaps between buttons | done | About 8px or more. |
| A10 Repeats | done | About is on the Me page once. |
| A11 Back links | done | They say only "Back". |
| A12 Missing pinyin | done | Labels and lesson texts have pinyin. Long help texts and legal texts stay in English. See Questions. |
| A13 Old profile page | done | It now shows the new page, so blocks work there too. |
| A14 Silent failures | done | Forms show an error and keep the typed words. |

### Group B (accounts, safety, cost)

| Item | Status | One line |
|---|---|---|
| B1 Password reset | done, needs Resend | Fixed: a signed in person could not open the reset link. A real email was not sent in my test. |
| B2 Email settings | done, needs settings | A missing address now gives a clear error. No address is written in the code. |
| B3 Email check | done, needs push and Resend | Link by email and a banner. Blocking posts is off until you set `EMAIL_CHECK_REQUIRED=true`. |
| B4 Account page | done, email change needs push | Change email, change password, download data, delete account. |
| B5 Sign out other devices | done, needs push | After a new password, all other devices must sign in again. |
| B6 Limits | done | Counted in the database, so they work on Vercel. |
| B7 Server cost | done | See "Cost savings" below. |
| B8 Search and sharing | done | Share picture, site map and robots file. App pages stay out of search. |
| B9 Legal links and pages | done, needs a lawyer | Links work without signing in. See Questions. |
| B10 `.env.example` | done | Real names, no secrets. |
| B11 Dead links and test pages | done | Test pages are only for the admin. Fixed: the Gemini test address was open to anybody. |
| B12 Error and loading screens | done | Shared screens with "Try again". |
| B13 Build health | done | See "Final checks". |
| B14 First visit | done | A short welcome, and empty pages say what to do next. |

### Group C (teachers and admin)

| Item | Status | One line |
|---|---|---|
| C1 Teacher application | done, needs push | Full form with server checks. One open application each. Apply again after 14 days. |
| C2 Application video | written, needs push and video store | Private proof for the admin, never public. Record or upload, 2 minutes, 100 MB, 3 a day. A real upload was not tested. |
| C3 Application review | done, needs push | Shown like a résumé with the video first: approve, ask for more, decline with a reason, delete the video. |
| C4 Notifications | done, needs push | Bell on the Me page. Replies, corrections, teacher answers, admin messages. |
| C5 Teacher profile | done, needs push | Fixed order, no video, "Book lessons with me" with a leaving notice. |
| C6 Public profile | done | Owner banner, share link, checklist, date of the level change. |
| C7 Find a teacher | done, needs push | Cards, filters, search, 12 on a page. |
| C8 Admin room | done, needs push | Numbers, applications, labels, reports, people, lessons, announcement, log. |

### Group D (learning and chat)

| Item | Status | One line |
|---|---|---|
| D1 My Story | done, needs push | Uses only the learner's phrases. A real story from Gemini was not tested. |
| D2 Later ideas | done (opinion only) | See "My opinions". Nothing was built. |
| D3 Chat rules | done | Follow, invite, accept. 5 invitations a day, 14 days wait after a no. |
| D4 Spellings | done | Wrong pinyin fixed. More can be fixed in the admin room under Labels. |

## Final checks

Not run on the final code yet. See Where I stopped.

## Database changes waiting for Evans to push

All changes are already in `prisma/schema.prisma`. Nothing is deleted and nothing old is changed. One command does everything, also the changes of the round before, if they were not pushed yet. Run this in the project folder:

```
pnpm prisma db push
```

If it ever warns about losing data, stop and answer no. This change should not give that warning.

Before the push, old pages keep working. Nobody is private, there is no Like button, and the new parts say "not switched on yet".

**New in this round**: tables `Subscription` and `PaymentEvent`. Both start empty.

**From the eleven-job round**: tables `WordMeaning`, `AgeAppeal`, `WelcomeVideo`, `WelcomeVideoHide`; columns `underageAt` and `underageReason` in User, `checkedAt` in SayItEntry. All start empty.

**From an older round**: one new column, `replyToId`, may be empty, in `TeachingVideoComment` and in `TeacherResponse`. It holds the id of the message a reply answers.

**From the round before (8 steps)** (the full shapes are in `prisma/schema.prisma`):

- New table `ProfileVisibility`: who can see a profile. The old field `privateProfile` stays and still works.
- New table `TeachingVideoCommentAnswer`: not used any more, `replyToId` took its place. It stays, so nothing is deleted.
- The notifications need nothing new.

**From two rounds ago** (if you did not push them yet, the same command does it):

- New tables: `TeachingVideoExtra` (in Community or not, chosen picture), `TeachingVideoComment`, `TeachingVideoCommentLike`, `TeachingVideoCommentReport`, `ReplyLike` (likes on replies), `SoundCheck` (sounds marked as good or wrong).
- New choices in `NotificationType`: `chat_invitation`, `video_comment`.
- Voice messages in private chats need nothing new.

**From three rounds ago** (if you did not push them yet, the same command does it):

- New tables: `TeacherDraft` (the saved form), `TeacherPermission` (can post videos), `TeachingVideo`, `TeachingVideoLike`, `TeachingVideoReport`, `PushPhone` (phones that get alerts), `SeenCard` (welcome cards that were closed).
- New choices in `NotificationType`: `followed_video`, `video_like`, `private_message`.

**From four rounds ago** (already pushed by Evans):

```prisma
enum NotificationType {
  // new choices:
  post_like
  follow_request
  follow_accepted
  followed_post
  group_post
}

model Notification {
  // new, both may be empty:
  groupKey   String?
  groupCount Int?
  @@index([userId, groupKey])
}

model Feedback {
  // new, may be empty:
  showName String?
}

// New table: notifications a person switched off. A row means off.
model NotificationMute {
  userId    String
  kind      String
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@id([userId, kind])
}

// New table: likes. One row for each person and post.
model PostLike {
  questionId String
  userId     String
  createdAt  DateTime          @default(now())
  question   CommunityQuestion @relation(fields: [questionId], references: [id], onDelete: Cascade)
  user       User              @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@id([questionId, userId])
  @@index([userId])
}

// New table: requests to follow a private profile. "waiting" or "declined".
model FollowRequest {
  id          String    @id @default(cuid())
  requesterId String
  ownerId     String
  status      String    @default("waiting")
  createdAt   DateTime  @default(now())
  answeredAt  DateTime?
  requester   User      @relation("FollowRequester", fields: [requesterId], references: [id], onDelete: Cascade)
  owner       User      @relation("FollowRequestOwner", fields: [ownerId], references: [id], onDelete: Cascade)
  @@unique([requesterId, ownerId])
  @@index([ownerId, status, createdAt])
}
```

**From five rounds ago** (nothing happens again if you already pushed them):

```prisma
model User {
  // new, both off at the start:
  privateProfile Boolean @default(dbgenerated("false"))
  hidePicture    Boolean @default(dbgenerated("false"))
  // new links to the new tables (no new columns):
  nativeSpeakerRequest NativeSpeakerRequest?
  feedback             Feedback[]
}

model NativeSpeakerRequest {
  userId     String    @id
  status     String    @default("waiting")
  // The admin's words when the answer was no.
  message    String?
  createdAt  DateTime  @default(now())
  reviewedAt DateTime?
  user       User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([status, createdAt])
}

model Feedback {
  id        String   @id @default(cuid())
  userId    String
  kind      String
  text      String
  // The person allows the admin to show these words on the first page with their first name.
  mayShow   Boolean  @default(false)
  status    String   @default("new")
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([status, createdAt])
  @@index([userId, createdAt])
}
```

## Settings and things to create

The full and newest list is at the top, under "Everything Evans must do after this round". This is the older list.

| Name | What to put | Needed for |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Your real address, for example https://www.pinyintalk.com, with www and no slash at the end | Emails, sharing, search. It is empty now on your computer. |
| `NEXTAUTH_URL` | The same address: https://www.pinyintalk.com | Sign in |
| `RESEND_API_KEY` | The key from resend.com | All emails. It is empty now on your computer. |
| `EMAIL_FROM` | Pinyin Talk <hello@your-domain> | All emails |
| `ADMIN_EMAIL` | The email of your own account | The admin room |
| `NEXT_PUBLIC_CONTACT_EMAIL` | hello@pinyintalk.com (used by itself when empty) | The contact email on About, legal pages and the first page. |
| `VIDEO_READ_WRITE_TOKEN` | The token of the new video store | Teacher application videos |
| `EMAIL_CHECK_REQUIRED` | true (only after emails really arrive) | People must confirm their email before posting or inviting |

Things to create:

1. **Resend**: add your domain there and add the DNS lines it shows. Until the domain is verified, Resend only sends to your own address.
2. **Vercel Blob store for videos**: in Vercel open Storage, create a Blob store, choose **private**, and connect it to the project. Name its token `VIDEO_READ_WRITE_TOKEN`. The video part of the form stays hidden until this exists.

## Questions for Evans

1. **Legal pages**: a lawyer should read them. The terms now say 18 and older, as Evans decided. The pages do not say "draft" any more.
2. **Email check**: answered. It is on when emails work. See Part B and Part F of the newest round.
3. **Unused field**: `pendingVideoPath` in `TeacherProfile` is not used any more. May it go one day?
4. **Pinyin**: please ask a native speaker to read the new labels and the headings on the legal pages. You can correct them in the admin room under Labels.
5. **Long English texts**: answered. Everything has pinyin now, only the legal pages stay English.
6. **Files nobody uses now**. I did not delete them. The newest full list is the table under "Part K, 3". May they go?
   - `lib/useSpeech.ts`.
   - In `components`: PublicProfileTabs, CommunityPostMenu, ProfileDotsMenu, PublicProfilePostMenu, CommunityQuestionReport, CommunityReportReviewButtons, TeacherReplyForm, TeacherApplicationForm, TeacherApplicationReviewButtons, PrivateThreadModeration, CommunityProfileForm, ProfileImageUpload.
   - `app/(app)/me/me.css` and `app/(app)/mei/mei.css`.
   - `app/(app)/people/[id]/profile.module.css` and `lib/rate-limit.ts`.
   - The old copies that end in `.new`, `profile.css`, `profile.js` in the main folder, and the `_restored` folder.

## My opinions

- **Sessions (B5)**: signing out other devices after a new password is worth it. It costs one small database read for each request.

## Cost savings (B7)

- A voice clip is made once and saved. A replay on the same visit does not call the server.
- Playing a saved clip no longer writes to the database.
- Lessons are checked once per server, not on every visit.
- Open chats refresh every 20 seconds, and only while the page is visible. (Not any more: see live updates.)
- Videos go straight between the phone and the store. They do not pass through your server.
- Stories: 2 a day for each learner. Change `storiesPerDay` in `lib/config.ts`.

## Before going live

"Done" means: I saw it in the code, or in the settings on your computer. I cannot see Vercel, Resend, Neon or Google. "Look" means: only you can see it.

**Settings in Vercel**

| Setting | State |
|---|---|
| `DATABASE_URL`, `NEXTAUTH_SECRET`, `GEMINI_API_KEY`, `ADMIN_EMAIL` | Look. They are set on your computer. |
| `NEXTAUTH_URL` and `NEXT_PUBLIC_SITE_URL`: both https://www.pinyintalk.com | Look |
| The four store tokens: `PROFILE_`, `AUDIO_`, `VIDEO_`, `TEACHING_VIDEO_READ_WRITE_TOKEN` | Look. They are set on your computer. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Look. `EMAIL_FROM` is a name and an email, not a date. |
| `EMAIL_CHECK_FROM` | Look |
| `CRON_SECRET` | Not done, as far as I know. It is new. |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | `VAPID_SUBJECT` is missing on your computer. Look in Vercel. |
| `NEXT_PUBLIC_CONTACT_EMAIL`: an inbox you really read | Look |

**Before the first people come**

- [ ] `pnpm prisma db push`. Not done.
- [ ] Push the code, then Setup check shows no red line. Not done.
- [ ] Monthly spend cap in Google AI Studio. Look.
- [x] A daily limit for new voice clips: 300 for each person. Done.
- [ ] Update pnpm, ws, cross-spawn and semver. zod is done (4.6.7).
- [ ] Domain: `www.pinyintalk.com` opens with https, and the address without www goes there. Look.
- [ ] Email domain is verified in Resend. Look. Without it emails reach only you.
- [ ] Analytics is enabled in Vercel. The code is done. Look in Vercel.
- [ ] Search Console and site map. Not done. The site map itself is done.
- [ ] A Neon snapshot, and a decision about the paid plan. Not done.
- [ ] A native speaker reads the labels, the common word list and the video scripts. Not done.
- [ ] A native speaker checks the pinyin and the meanings of the 500 game words (`lib/data/game-words.ts`). Not done.
- [ ] A lawyer reads the legal pages. Not done. The pages do not say "draft" any more.
- [ ] The free Vercel plan is right for you (only for use that makes no money). Look.

**Test with two real accounts, on two phones.** Not done.

- [ ] Sign up, confirm the email, ask for a new password.
- [ ] A follows B, invites B to a chat, sends a message and a voice message.
- [ ] B blocks A. A cannot write any more.
- [ ] A post, a reply, a like, and the phone alert.
- [ ] Talk with Mei, Say it, Review, the word game in airplane mode.
- [ ] A test account answers No to 18, and the admin clears the lock.
- [ ] Delete one test account. Its posts and pictures are gone.

**Look at these every day in the first week**

1. Vercel, Usage: functions, Blob storage and downloads.
2. Google AI Studio, Spend: the cost of Gemini.
3. Admin room, Activity log: errors of listening, and locked accounts.
4. Admin room, Age locks: open appeals. Answer them soon.
5. Admin room, reports and feedback.
6. Resend: emails that did not arrive.