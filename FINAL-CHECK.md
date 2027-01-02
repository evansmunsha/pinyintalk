# Final check before real people come

Date: 1 January 2027. I read the code. I did not open the app in a browser or on a phone.

**47 problems found. 19 fixed. 28 not fixed** (2 High, 10 Medium, 16 Low). Numbers 44 to 47 are new, from the round "Fix 19" (2 January 2027). Numbers 3, 5, 7 and 8 were fixed later the same day, in the round "Fix 17". Numbers 25 and 26 were fixed in the round "Fix 18". No database push is needed.

## Fixed in the round "Fix 17" (1 January 2027)

| # | Was | What was wrong | What happens now | Where |
|---|---|---|---|---|
| 3 | Medium | In a new talk with Mei, a refresh after the first answer could remove typed words, the tone result and the "New phrase" card. | The page knows that it is still the same talk. Everything stays. | `components/KeepChat.tsx`, `app/(app)/mei/page.tsx` |
| 5 | Medium | In Review an answer was lost without a word when the internet stopped. | The answer is kept on the page, a calm line says so, and it is sent again by itself. It is never counted twice. | `lib/useKeptAnswers.ts`, `app/actions/phrases.ts` |
| 7 | Medium | A person could not leave a group. | There is a "Leave group" button. Posts stay. | `components/JoinGroupButton.tsx`, `app/actions/community-groups.ts` |
| 8 | Medium | No limit for phrases and groups. | 2,000 phrases for one person, 5 groups a day and 30 in all. The admin has no limit. | `lib/config.ts`, `lib/phrase-limit.ts` |

## Fixed in the round "Fix 18" (1 January 2027)

| # | Was | What was wrong | What happens now |
|---|---|---|---|
| 25 | Low | Old files that nobody uses. | 29 files and 2 empty folders are deleted. The names are in `PROGRESS.md`, "Fix 18". |
| 26 | Low | Old code and labels that nobody uses. | Deleted: 7 pieces of code, 2 `CONFIRM_DELETE_` texts, 53 labels and the route `/api/voice/reply`. `sendEmailChangeLink` stayed, because `lib/email-check.ts` still uses it. |

## Not fixed: High

| # | What is wrong | Where | What Evans must decide |
|---|---|---|---|
| 1 | The free Neon plan can go back only 6 hours. A mistake you see the next day cannot be undone. | Neon, not the code | Pay for the Launch plan (history up to 7 days), or make a snapshot by hand every day. |
| 2 | The free Neon plan has 100 compute hours a month, about 400 hours awake. While one page is open on a screen, the live check keeps Neon awake. A month has about 730 hours. When the hours are used up, the whole app stops. | `lib/live-rules.ts:5-15` | Pay for Neon, or make the numbers bigger. `QUIET_SECONDS` at 360 or more lets Neon sleep when nobody touches the page. |

## Not fixed: Medium

| # | What is wrong | Where | What Evans must decide |
|---|---|---|---|
| 4 | Posts, replies and the profile of a suspended person stay visible. Only their videos and their card in Find a teacher go away. | `lib/community-posts.ts:13-26`, `app/(app)/community/people/page.tsx:23` | Hide everything of a suspended person, or leave it. |
| 6 | The admin cannot hear a reported voice note of a group when the admin is not in the group. | `app/api/community/audio/[kind]/[id]/route.ts:37` | May the admin hear these voice notes? |
| 9 | The privacy page says nothing about phone alerts (the address of the phone is saved), and does not name Vercel and Neon. | `app/legal/privacy/page.tsx` | Add the lines, with advice. |
| 10 | The terms do not say which country's law counts. | `app/legal/terms/page.tsx` | Choose, with advice. |
| 11 | The free Vercel plan is only for use that makes no money. | Vercel | Change to Pro before you switch on payments. |
| 12 | The free Resend plan sends 100 emails a day. After that, new people get no confirm email, and a forgotten password gets no email. Follow emails may use at most 40 of the 100. | Resend | Look at it on the first days. Pay when it gets close. |
| 13 | Some packages have known problems (pnpm, ws, cross-spawn, semver). None is an open door that I can see. | `package.json` | A separate round to update them. |
| 14 | There is no full rule for which scripts may run. It would be a second wall. It is not a hole. | `lib/security-headers.ts` | Add it later, with tests. |
| 15 | No native speaker has read the pinyin and the word meanings. | `lib/data/common-words.ts`, `lib/data/game-words.ts` (500 words), Admin room, Labels | Find a person. |
| 47 | When the owner of a group deletes the account, the group goes away, but the posts of the other members stay. They then show in the public community, also the ones written only for the group. Quizzes are hidden. | `prisma/schema.prisma`, `CommunityQuestion.group` | Hide these posts (I would), or delete them with the group. |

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
| 27 | The same code stands in three routes that send sound. Two folders, `people` and `people-rebuilt`, are for one page. | `app/api/community/audio`, `app/api/community/messages`, `app/api/files` | A later clean-up round. |
| 28 | Some files are much bigger than the others: `globals.css` (3,527 lines), the profile page (504), `AdminForms.tsx` (400), `WelcomeVideoAdmin.tsx` (339), `SayIt.tsx` (310). | `app`, `components` | Nothing now. |
| 29 | Some code writes times and counts into the server log. There are no names or words in them. | `lib/voice.ts:79` and `:140`, `lib/speech-clips.ts:159`, `app/api/voice/listen/route.ts` | Leave it. It helps to see problems. |
| 44 | A normal follow of an open profile makes no bell line and no phone alert. Only follow requests do. So the new email is the only sign. | `app/actions/social.ts` | Add a bell line, or leave it. |
| 45 | Somebody who makes a new account from a shared group link goes to Home after the first questions, not to the group. | `lib/return-path.ts`, `app/onboarding` | Keep the address through sign up, in a later small job. |
| 46 | A teacher cannot close or delete a group. | `app/actions/community-groups.ts` | Decide what happens with the posts, then add it. |
| 30 | `PROGRESS.md` is very long, and some old headings say the wrong age. | `PROGRESS.md` | Shorten it in a clean-up round. |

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
- **Live updates**: one question at a time, every timer is cleared, it stops in a hidden tab and waits longer after errors. Number 3 was the only place where a refresh could lose words. It is fixed.
- **Sound**: a new sound stops the old one. It also stops when you leave the page or the phone sleeps.
- **Accounts**: I found no dead end.
- **Google**: no private page is in the site map. Setup check lists every setting of `.env.example`.

## What I could not check

- How it looks on a real phone at 360px. I read the style files and found nothing that is cut, but that is not the same as looking.
- Your settings in Vercel, Neon, Resend and Google.