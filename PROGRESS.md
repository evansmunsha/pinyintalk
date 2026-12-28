# Pinyin Talk progress

Read this first in every new session. The code is the truth. This file says what is done and what is left.

## Where I stopped

All code is written. A browser test of the main steps passed for 23 of 27 steps. The other 4 look like mistakes in the test, but I have not run it again to prove that.

After that test I fixed the problems I saw at phone size (see E7). **Those last fixes are not checked yet**: no type check, lint, build or browser test has run since.

Evans cancelled the Next.js update. The app is still on 16.4.0, and `package.json` and `pnpm-lock.yaml` were not changed by it. 16.4.0 has a critical security problem that is fixed from 16.4.1. The last build made all pages, but ended with an error because of this.

Next: decide on the Next.js update, then type check, lint, build, and the browser test again.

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
| E7 Look at the app as a buyer | in progress | All pages looked at in 360px, light and dark. Fixed side margins, repeated buttons on Mei's page, the wrong menu tab, the eye on password boxes, and moving review answers. Fixes not checked yet. |

### Group A (small fixes)

| Item | Status | One line |
|---|---|---|
| A1 Level shown twice | done | The level or badge appears once. |
| A2 Teacher and native labels | done | They never show a learner level. A learner can change level once in 60 days (this rule did not exist before). |
| A3 No early chat button | done | The chat button appears only after an accepted invitation. |
| A4 Hidden reply form | done | See E3. |
| A5 Who can reply | done | One place: `lib/reply-permission.ts`. Learners are off. One line on the Community page says it. |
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
| C2 Intro video | done, needs push and video store | Record or upload. Up to 2 minutes and 100 MB. 3 uploads a day. A real upload was not tested. |
| C3 Application review | done, needs push | Shown like a résumé: approve, ask for more, decline with a reason. |
| C4 Notifications | done, needs push | Bell on the Me page. Replies, corrections, teacher answers, admin messages. |
| C5 Teacher profile | done, needs push | Fixed order, video on tap, "Book lessons with me" with a leaving notice. |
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
// only after the admin approves (publishedAt). Changes to country and video wait in the pending fields.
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
  videoPath        String?
  pendingCountry   String?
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
| `VIDEO_READ_WRITE_TOKEN` | The token of the new video store | Teacher videos |
| `EMAIL_CHECK_REQUIRED` | true (only after emails really arrive) | People must confirm their email before posting or inviting |

Things to create:

1. **Resend**: add your domain there and add the DNS lines it shows. Until the domain is verified, Resend only sends to your own address.
2. **Vercel Blob store for videos**: in Vercel open Storage, create a Blob store, choose **private**, and connect it to the project. Name its token ` VIDEO_READ_WRITE_TOKEN`. The video part of the form stays hidden until this exists.

## Questions for Evans

1. **Legal pages**: a lawyer should read them. Is hello@pinyintalk.app your real address? The terms say people must be 13 or older. Is that what you want? The pages still say they are a draft.
2. **Email check**: the safest start is a banner only. Shall posting need a confirmed email later? Then set `EMAIL_CHECK_REQUIRED=true`.
3. **Learners replying**: they cannot reply to other people's posts. To change it, set `LEARNERS_CAN_REPLY` to true in `lib/reply-permission.ts`.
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
