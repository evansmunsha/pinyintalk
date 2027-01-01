# Final check before real people come

Date: 1 January 2027. I read the code. I did not open the app in a browser or on a phone.

**43 problems found. 13 fixed. 30 not fixed** (2 High, 13 Medium, 15 Low). No database push is needed.

## Not fixed: High

| # | What is wrong | Where | What Evans must decide |
|---|---|---|---|
| 1 | The free Neon plan can go back only 6 hours. A mistake you see the next day cannot be undone. | Neon, not the code | Pay for the Launch plan (history up to 7 days), or make a snapshot by hand every day. |
| 2 | The free Neon plan has 100 compute hours a month, about 400 hours awake. While one page is open on a screen, the live check keeps Neon awake. A month has about 730 hours. When the hours are used up, the whole app stops. | `lib/live-rules.ts:5-15` | Pay for Neon, or make the numbers bigger. `QUIET_SECONDS` at 360 or more lets Neon sleep when nobody touches the page. |

## Not fixed: Medium

| # | What is wrong | Where | What Evans must decide |
|---|---|---|---|
| 3 | In a new talk with Mei, typed words that are not sent, the tone result and the "New phrase" card can disappear. It happens when the page refreshes after the first answer, for example after "Add to my phrases". The talk itself is safe. I saw this in the code only. | `app/(app)/mei/page.tsx:70` and `:83`, `app/actions/phrases.ts:49` | Yes to a small rebuild of how the chat remembers itself. Do this one first. |
| 4 | Posts, replies and the profile of a suspended person stay visible. Only their videos and their card in Find a teacher go away. | `lib/community-posts.ts:13-26`, `app/(app)/community/people/page.tsx:23` | Hide everything of a suspended person, or leave it. |
| 5 | In Review an answer is lost without a word when the internet stops. The game goes on, but the phrase is not counted. | `components/ReviewGame.tsx:106` | Show a message, or send the answer again later. |
| 6 | The admin cannot hear a reported voice note of a group when the admin is not in the group. | `app/api/community/audio/[kind]/[id]/route.ts:37` | May the admin hear these voice notes? |
| 7 | A person can join a group but cannot leave it. They can only switch off its notifications. | `app/actions/community-groups.ts:42` | Add a "Leave group" button. |
| 8 | There is no limit for how many phrases one person saves, or how many groups a teacher makes. Review reads all phrases each time. | `app/actions/phrases.ts:27`, `app/(app)/review/page.tsx:34`, `app/actions/community-groups.ts:13` | Choose numbers, for example 2,000 phrases and 5 groups a day. |
| 9 | The privacy page says nothing about phone alerts (the address of the phone is saved), and does not name Vercel and Neon. | `app/legal/privacy/page.tsx` | Add the lines, with advice. |
| 10 | The terms do not say which country's law counts. | `app/legal/terms/page.tsx` | Choose, with advice. |
| 11 | The free Vercel plan is only for use that makes no money. | Vercel | Change to Pro before you switch on payments. |
| 12 | The free Resend plan sends 100 emails a day. After that, new people get no confirm email, and a forgotten password gets no email. | Resend | Look at it on the first days. Pay when it gets close. |
| 13 | Some packages have known problems (pnpm, ws, cross-spawn, semver). None is an open door that I can see. | `package.json` | A separate round to update them. |
| 14 | There is no full rule for which scripts may run. It would be a second wall. It is not a hole. | `lib/security-headers.ts` | Add it later, with tests. |
| 15 | No native speaker has read the pinyin and the word meanings. | `lib/data/common-words.ts`, Admin room, Labels | Find a person. |

## Not fixed: Low

| # | What is wrong | Where | What Evans must decide |
|---|---|---|---|
| 16 | People shows only the newest 50 persons. There is no search and no "Show more". | `app/(app)/community/people/page.tsx:25` | Add it when there are more than 50 people. |
| 17 | An old answer of Mei without a saved Chinese sound and English sound has no Replay button. | `components/Thread.tsx:84` | Leave it, or make the sound at the first tap. |
| 18 | The 30 messages a day are checked before and counted after. Many questions in the same second can go a little over. | `app/api/mei/route.ts`, `app/api/voice/listen/route.ts` | Nothing now. |
| 19 | Each "Continue" in Say it uses one of the 60 sentences a day, also for the same sentence. | `app/actions/say-it.ts:44` | Leave it, or count a sentence once. |
| 20 | Four buttons (block, unblock, chat invitations, report a chat) have no own message when the server has a problem. | `app/actions/social.ts:245-287` | Nothing. A later small job. |
| 21 | Sign up says when an email already has an account. So somebody can test one email. It is limited. | `app/actions/auth.ts:117` | Leave it. Changing it confuses honest people. |
| 22 | Easy passwords with 8 letters are accepted. | `app/actions/auth.ts` | Refuse the 100 most common ones later. |
| 23 | A password link opened two times in the same second could work two times. | `app/actions/auth.ts` | A later small job. |
| 24 | Groups of a locked account (under 18) still show in the list, and the numbers count locked people. | `app/(app)/community/groups/page.tsx:18` | Hide them, or leave them. |
| 25 | Nobody uses these files: `CommunityProfileForm`, `CommunityQuestionReport`, `CommunityReportReviewButtons`, `PrivateThreadModeration`, `ProfileDotsMenu`, `ProfileImageUpload`, `PublicProfilePostMenu`, `PublicProfileTabs`, `TeacherApplicationForm`, `TeacherApplicationReviewButtons`, `TeacherReplyForm`, `V0Pair.module.css` (all in `components`), `lib/rate-limit.ts`, `lib/useSpeech.ts`, `app/(app)/me/me.css`, `app/(app)/mei/mei.css`, `app/landing.module.css`, `profile.css`, `profile.js`, and 8 files that end in `.new`. | See the names | May they be deleted? |
| 26 | Code that nobody uses: `changeEmailAction`, `rateLimitWindow`, `audioExists`, `transcribe`, `newVideoPath`, `TONE_COLORS_LIGHT`, `TONE_COLORS_DARK`, two `CONFIRM_DELETE_` labels, and about 45 old labels. `/api/voice/reply` is used by no page. | `app/actions/account.ts`, `lib/storage.ts`, `lib/voice.ts`, `lib/video.ts`, `lib/tone-colors.ts`, `lib/ui-text.ts` | May it be deleted? |
| 27 | The same code stands in three routes that send sound. Two folders, `people` and `people-rebuilt`, are for one page. | `app/api/community/audio`, `app/api/community/messages`, `app/api/files` | A later clean-up round. |
| 28 | Some files are much bigger than the others: `globals.css` (3,527 lines), the profile page (504), `AdminForms.tsx` (400), `WelcomeVideoAdmin.tsx` (339), `SayIt.tsx` (310). | `app`, `components` | Nothing now. |
| 29 | Some code writes times and counts into the server log. There are no names or words in them. | `lib/voice.ts:79` and `:140`, `lib/speech-clips.ts:159`, `app/api/voice/listen/route.ts` | Leave it. It helps to see problems. |
| 30 | `PROGRESS.md` is very long, and some headings say the wrong age ("one round ago" stands two times). | `PROGRESS.md` | Shorten it in a clean-up round. |

## Fixed in this round

| # | How serious | What was wrong | Where |
|---|---|---|---|
| 31 | Medium | Say it cut "méi guānxi" into three signs. Now it is one phrase, "no problem". The cause: the server joined only names. Now it also joins common words. | `lib/say-it-sentence.ts:60` |
| 32 | Medium | "tiào guò" said "jump / pass". Now it says "to skip". The word was not in the list. | `lib/data/common-words.ts` |
| 33 | Medium | "wǒmen" said "our / plural" and "shénme" said "what / suffix". Now "we, us" and "what". Small words like de, le, ma and me have a short, plain meaning. | `lib/data/common-words.ts:34`, `lib/say-it-sentence.ts` |
| 34 | Medium | The name Mei showed as "may". Between Chinese words it is always "Mei" now. In an English sentence "may" stays. | `lib/say-it-words.ts:59` |
| 35 | Medium | Recordings where Mei hears nothing cost money but were never counted for the day. After 30 in a day each one now takes a message, like words she is not sure about. | `app/api/voice/listen/route.ts:82` |
| 36 | Low | "Hear Mei again, slowly" did nothing in an old talk that was just opened. Now it shows only when it works. | `components/TalkConversation.tsx:252` |
| 37 | Low | In dark mode without a saved choice, amber lines and switches used the colours of light mode. | `app/globals.css:638` |
| 38 | Low | A problem with a profile picture told people to "Check Vercel Logs". Now the words are for normal people. | `app/api/profile/image/route.ts:100` and `:114` |
| 39 | Low | On sign up the pinyin said "Kāishǐ ba" (let's start) over "Create your account". Now "Chuàngjiàn zhànghào". | `app/(auth)/signup/page.tsx` |
| 40 | Low | Wrong tone marks in 10 places, for example "Yì cì" (now "Yí cì"), "bùyào" (now "búyào") and "yī biàn" (now "yí biàn"). | `app/page.tsx:140`, `app/(app)/learn/page.tsx`, `lib/ui-text.ts:83`, `:104`, `:144`, `:163`, `components/AskQuestion.tsx:112`, `components/VoiceNoteInput.tsx:61`, two legal pages |
| 41 | Low | Two comments in the code were wrong. | `app/about/page.tsx:29`, `components/PhrasesShell.tsx` |
| 42 | Low | One import was not used. | `lib/story.ts` |
| 43 | Low | The saved list of labels was old. I made it again with the project's own script. Each build does the same. | `lib/data/label-list.json` |

## What is most likely to run out first

1. **Neon compute hours**: 100 a month. See number 2.
2. **Gemini**: each person may make 300 new sounds and 30 talks a day. Set a monthly limit in Google AI Studio, page Spend.
3. **Vercel function calls**: 1,000,000 a month. One open chat uses about 720 an hour, the Community about 360.

On a day with many new people, Resend (100 emails a day) can be first.

## Looked at, no problem found

- **Plans and payments while off**: no page, link, email or live answer shows them. The addresses say "not found". No secret key goes to the browser.
- **Rights**: every action and route checks the sign in. Admin pages are only for the admin. Files open only for people who may see them. Blocks stop messages, follows, likes and replies. They do not hide posts, as the rules say.
- **Live updates**: one question at a time, every timer is cleared, it stops in a hidden tab and waits longer after errors. Number 3 is the only place where a refresh can lose words.
- **Sound**: a new sound stops the old one. It also stops when you leave the page or the phone sleeps.
- **Accounts**: I found no dead end.
- **Google**: no private page is in the site map. Setup check lists every setting of `.env.example`.

## What I could not check

- How it looks on a real phone at 360px. I read the style files and found nothing that is cut, but that is not the same as looking.
- Your settings in Vercel, Neon, Resend and Google.
