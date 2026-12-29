# Pinyin Talk progress

Read this first in every new session. The code is the truth. This file says what is done and what is left.

## Where I stopped

The code of the "next round" (6 parts) is written and read again. Nothing was built, type checked, linted or tested in that round, because Evans tests on Vercel. The first Vercel build may show an error. Then fix only that error.

Next.js: the last commit by Evans ("done") has Next.js 16.4.6 in `package.json` and in `pnpm-lock.yaml`, and both files agree. So Vercel uses 16.4.6, which has the security fix. On this computer 16.4.0 is still installed. `pnpm install` brings it up to date. Do not run it without asking Evans.

Next: Evans pushes the database and the code, tests on Vercel, and answers the list under "Things I found and need Evans to decide".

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
- **Two level fields exist** on a person: `role` (beginner, learner, advanced, teacher) and `proficiencyLevel`. The Me page only changes `role`. `role` is the one shown.
- **Teachers**: the answers live in the `TeacherProfile` table. Learners see them only after the admin approves.
- **Labels can be corrected** in the admin room. The words in the code are used when there is no correction.
- **Signed in checks**: every request also checks that the account is not suspended or deleted (`lib/account-state.ts`).

## Changes in this round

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

## What I checked, page by page

This was reading the code, not looking at the screen.

| Page | What I looked for |
|---|---|
| First page, About, tone guide, legal pages | Logo, contact email, words, links |
| Sign in, sign up, forgot and new password, confirm email | Logo, errors, words |
| Home, Learn, Lessons, Listening drills, Review, My phrases, My Story | Empty states, buttons, words |
| Mei (talk and type), History, one conversation | New conversation, errors, dates |
| Community, groups, one group | Replies, topics, links, empty states |
| People, Find a teacher, public profile (Posts, Voice, Groups) | Topics, links, no video |
| Inbox, Messages, one chat | Links, dates. Topics are not shown there |
| Teacher application | Video part, notices |
| Me, Edit profile, Account, Notifications | Switches, errors |
| Admin: all pages | Admin check on every page, video, Settings |

## Things I found and need Evans to decide

1. **Blocked people (Community)**: a blocked person still sees your posts there and can reply. This matters more now that learners can reply. I suggest hiding both ways.
2. **No limit on replies (Community)**: posts have a daily limit, replies do not. Someone could fill the page. I suggest 30 replies a day.
3. **Native speaker tick (Me page)**: anybody can tick it and get the badge. I suggest that you approve it first.
4. **Offline copies (all signed in pages)**: the phone keeps copies of pages. On a shared phone, the next person could see them without internet. I suggest keeping only public pages.
5. **New chats (Messages)**: a chat with no message yet is only in the Inbox, not in Messages. People may think it is missing. I suggest showing it in both.
6. **Email addresses**: learners can still write an email address in a post. The rules say not to share contact details. I suggest blocking that too.
7. **Old topic tags (Community)**: posts by Learner and Advanced people may still show an old Beginner tag nobody chose. I suggest hiding it on all old posts.
8. **About and first page**: the text says "he" and "his" about you, and there is an empty place for a photo. Is that right? Please send a photo or I can take the empty place out.
9. **Only 30 posts (Community)**: older posts cannot be opened from there. I suggest a "Show more" button when there are more posts.
10. **Videos sent but no application**: if a person sends a video and never sends the form, it stays in the store and no card shows it. I suggest a small list for the admin.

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

Nothing is deleted and nothing old is changed. The change is already in `prisma/schema.prisma`. To put it in the database, run this in the project folder:

```
pnpm prisma db push
```

If it ever warns about losing data, stop and answer no. This change should not give that warning.

Do this before or right after you put the new code online. Before the push, old pages keep working and the new parts say "soon" or "not switched on yet".

New in this round: the table `AppSetting`, and the field `videoDeletedAt` in `TeacherProfile`. The field `pendingVideoPath` is not used any more. It stays until Evans decides.

Until the push, learners can reply (the switch counts as on) and the switch cannot be changed.

**Small additions to what exists**

```prisma
enum TeacherApplicationStatus {
  // new:
  more_information
}

enum NotificationType {
  // new:
  post_reply
  mistake_report
  admin_message
}

model Notification {
  // new:
  link String?
}

model User {
  // new links to the new tables (no new columns):
  emailVerification EmailVerification?
  emailTokens       EmailToken[]
  accountState      AccountState?
  teacherProfile    TeacherProfile?
  stories           Story[]
}
```

**New tables**

```prisma
// ---------- Accounts ----------

// Exists only when the person proved this email address is theirs.
// If the address on User is different, the new address still needs checking.
model EmailVerification {
  userId     String   @id
  email      String
  verifiedAt DateTime @default(now())
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

// One-time links for checking an email ("verify") or changing it ("change").
// Only the hash of the link is stored, like password reset links.
model EmailToken {
  id        String    @id @default(cuid())
  userId    String
  purpose   String
  email     String
  tokenHash String    @unique
  expiresAt DateTime
  usedAt    DateTime?
  createdAt DateTime  @default(now())
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, purpose])
}

// Suspension by the admin, and "sign out everywhere" after a password change.
// A sign in made before sessionsValidAfter is no longer accepted.
model AccountState {
  userId             String    @id
  suspendedAt        DateTime?
  suspendReason      String?
  sessionsValidAfter DateTime?
  updatedAt          DateTime  @updatedAt
  user               User      @relation(fields: [userId], references: [id], onDelete: Cascade)
}

// ---------- Teachers ----------

// A teacher's answers. They are kept between applications and shown on the profile
// only after the admin approves (publishedAt). A new country waits in pendingCountry until the admin agrees.
// The application video is private to the admin. It is never published.
model TeacherProfile {
  userId           String    @id
  displayName      String
  country          String
  livingIn         String?
  // A list of { name, level }.
  languages        Json
  nativeMandarin   Boolean   @default(false)
  bio              String
  yearsTeaching    Int       @default(0)
  topics           String[]  @default([])
  levelsTaught     String[]  @default([])
  lessonUrl        String?
  // The place of the application video in the private video store. Only the admin can watch it.
  videoPath        String?
  // When the admin deleted the application video. Empty when there is a video, or never was one.
  videoDeletedAt   DateTime?
  pendingCountry   String?
  // Not used any more. Kept so that no data is lost.
  pendingVideoPath String?
  rulesAgreedAt    DateTime
  publishedAt      DateTime?
  createdAt        DateTime  @default(now())
  updatedAt        DateTime  @updatedAt
  user             User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([publishedAt])
}

// ---------- My Story ----------

// A short story made only from the learner's own saved phrases. Private to that learner.
model Story {
  id        String   @id @default(cuid())
  userId    String
  // A list of { pinyin, english, speech }. "speech" is hidden text used only for audio. Never render it.
  lines     Json
  saved     Boolean  @default(false)
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, createdAt])
}

// ---------- Admin room ----------

// A corrected label. The words in the code are used when there is no row here.
model LabelOverride {
  key       String   @id
  py        String
  en        String
  updatedAt DateTime @updatedAt
}

// Every label change, so the admin can undo it.
model LabelChange {
  id        String   @id @default(cuid())
  key       String
  oldPy     String
  oldEn     String
  newPy     String
  newEn     String
  createdAt DateTime @default(now())

  @@index([key, createdAt])
}

// A short message shown at the top of the app while it is active.
model Announcement {
  id        String   @id @default(cuid())
  py        String
  en        String
  active    Boolean  @default(true)
  createdAt DateTime @default(now())

  @@index([active, createdAt])
}

// Switches the admin can change in the app under Settings, for example "learnersCanReply" = "on".
// Without a row, the default in lib/app-settings.ts is used.
model AppSetting {
  key       String   @id
  value     String
  updatedAt DateTime @updatedAt
}

// What the admin did and when.
model AdminLog {
  id        String   @id @default(cuid())
  action    String
  detail    String
  createdAt DateTime @default(now())

  @@index([createdAt])
}
```

## Settings and things to create

Put these in Vercel under Settings, Environment Variables. Then deploy again.

| Name | What to put | Needed for |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Your real address, for example https://pinyintalk.com, no slash at the end | Emails, sharing, search. It is empty now on your computer. |
| `NEXTAUTH_URL` | The same address | Sign in |
| `RESEND_API_KEY` | The key from resend.com | All emails. It is empty now on your computer. |
| `EMAIL_FROM` | Pinyin Talk <hello@your-domain> | All emails |
| `ADMIN_EMAIL` | The email of your own account | The admin room |
| `NEXT_PUBLIC_CONTACT_EMAIL` | hello@pinyintalk.com (used by itself when empty) | The contact email on About, legal pages and the first page. **New in this round.** |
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
   - In `components`: PublicProfileTabs, CommunityPostMenu, ProfileDotsMenu, PublicProfilePostMenu, CommunityQuestionReport, CommunityReportReviewButtons, TeacherReplyForm, TeacherApplicationForm, TeacherApplicationReviewButtons, PrivateThreadModeration, CommunityProfileForm, ProfileImageUpload, EnglishAfterToggle.
   - `app/(app)/people/[id]/profile.module.css` and `lib/rate-limit.ts`.
   - The old copies that end in `.new`, `profile.css`, `profile.js` in the main folder, and the `_restored` folder.
7. **Privacy choices for profiles**. My idea is three switches, all "on" at the start: show my followers, show how many phrases I know, show me in the people list. Do you want them? Not built.

## My opinions

- **Native speakers (D2)**: today anybody can tick "I am a native Mandarin speaker". I would keep the tick box, but show the badge only after you approve it, with one short voice note as proof. It is a small job, because the application page can be reused. Do it when strangers start to join.
- **Sessions (B5)**: signing out other devices after a new password is worth it. It costs one small database read for each request.

## Cost savings (B7)

- A voice clip is made once and saved. A replay on the same visit does not call the server.
- Playing a saved clip no longer writes to the database.
- Lessons are checked once per server, not on every visit.
- Open chats refresh every 20 seconds, and only while the page is visible.
- Videos go straight between the phone and the store. They do not pass through your server.
- Stories: 2 a day for each learner. Change `storiesPerDay` in `lib/config.ts`.
