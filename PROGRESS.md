# Pinyin Talk progress

Read this first in every new session. The code is the truth. This file says what is done and what is left.

## Where I stopped

The code of the round "Evans's answers" (follow requests, likes, page for one post, Settings, teaching profile, account, bell) is written and read again. Nothing was built, type checked, linted or tested, because Evans tests on Vercel. If the Vercel build shows an error, fix only that error. Nothing is committed yet.

Next.js: `package.json` and `pnpm-lock.yaml` say 16.4.6. On this computer 16.4.0 is still installed. Do not run `pnpm install` without asking Evans.

Next: Evans pushes the database, then the code, tests on Vercel with the test lists below, and answers the list under "Things I found and need Evans to decide".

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
- **Labels can be corrected** in the admin room. The words in the code are used when there is no correction.
- **Signed in checks**: every request also checks that the account is not suspended or deleted (`lib/account-state.ts`).

## Changes in this round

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
- **Not used now**: `changeEmailAction` in `app/actions/account.ts`, `sendEmailChangeLink` in `lib/email.ts`, and the "change" links in the email token table. Nothing was deleted.

### The bell (Part 1, D) (switches need the push)

- **Bell**: at the top of every page, left of the sun and moon icon, with a small number. It is gone from the Me page and the menu.
- **Panel**: the newest 10. Under the bell on a computer, from the bottom on a phone. A tap opens the right page and marks that line as read. At the bottom: "Mark all as read" and "See all".
- **Notifications page**: the same list, longer. Opening it no longer marks everything as read. Only a tap does.
- **Settings, Notifications** (push): one switch for each kind, and one for each of your groups. The group page has the same switch.
- Messages from the admin always arrive.
- The bell asks for a new number at most once a minute. This saves internet and money.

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

## Changes in the round before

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

1. **Colours and glow**: please look at the table under "Chosen colours". Do you like them?
2. **Messages on the phone when the app is closed** (push messages): not built. It needs two secret keys, a table for the phones, and new code in the part of the app that works in the background. Each person must say yes on their phone. On an iPhone it works only after the app is put on the home screen. The service itself is free. I suggest to wait until people use the bell every week, and then start with replies and follow requests only.
3. **The raw file for developers** also has the messages other people wrote to you. The readable page has only your own words. I suggest to take the others out of the raw file too. Shall I?
4. **Who likes a post**: every signed in person who can read the post can see the names. Is that fine?
5. **Asking to follow again**: after a "no", a person can ask again after 7 days, and is not told about the "no". Is 7 days right?

## Later

- **Picture addresses**: a profile picture has an open address. Somebody who saved it can still open it after the picture is hidden. To change this, pictures move to a private store, the app gives each picture out itself after a check, and old pictures are copied over. Every page would then ask the server for each picture, so it is slower and costs a little more. The risk is low, because nobody can guess the address. I suggest to wait.

## Changes two rounds ago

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

**New in this round:**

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

**From the round before** (nothing happens again if you already pushed them):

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

Put these in Vercel under Settings, Environment Variables. Then deploy again.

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

1. **Legal pages**: a lawyer should read them. The terms say people must be 13 or older. Is that what you want? The pages still say they are a draft.
2. **Email check**: the safest start is a banner only. Shall posting need a confirmed email later? Then set `EMAIL_CHECK_REQUIRED=true`.
3. **Unused field**: `pendingVideoPath` in `TeacherProfile` is not used any more. May it go one day?
4. **Pinyin**: please ask a native speaker to read the new labels and the headings on the legal pages. You can correct them in the admin room under Labels.
5. **Long English texts** (legal pages, help lines, admin pages): they have no full pinyin. I did not guess long translations. Is English alone fine there?
6. **Files nobody uses now**. I did not delete them. May I?
   - In `components`: PublicProfileTabs, CommunityPostMenu, ProfileDotsMenu, PublicProfilePostMenu, CommunityQuestionReport, CommunityReportReviewButtons, TeacherReplyForm, TeacherApplicationForm, TeacherApplicationReviewButtons, PrivateThreadModeration, CommunityProfileForm, ProfileImageUpload.
   - `app/(app)/me/me.css`.
   - `app/(app)/people/[id]/profile.module.css` and `lib/rate-limit.ts`.
   - The old copies that end in `.new`, `profile.css`, `profile.js` in the main folder, and the `_restored` folder.

## My opinions

- **Sessions (B5)**: signing out other devices after a new password is worth it. It costs one small database read for each request.

## Cost savings (B7)

- A voice clip is made once and saved. A replay on the same visit does not call the server.
- Playing a saved clip no longer writes to the database.
- Lessons are checked once per server, not on every visit.
- Open chats refresh every 20 seconds, and only while the page is visible.
- Videos go straight between the phone and the store. They do not pass through your server.
- Stories: 2 a day for each learner. Change `storiesPerDay` in `lib/config.ts`.
