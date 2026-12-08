# Pinyin Talk

## 1. What the app is

Pinyin Talk is a mobile first web app for self taught Mandarin learners. Learners save phrases, hear them spoken, practise with spaced repetition, talk to an AI partner called Mei, and share in a small community.

All Chinese on screen is shown in pinyin with tone marks, never in Chinese characters. The pinyin appears on top and the English appears below in a smaller line.

## 2. Technology and warning for V0

- The real app uses Next.js with the App Router, TypeScript, Tailwind CSS, NextAuth for sign in, and Prisma with a Neon Postgres database.
- The app uses pnpm only.
- V0 may use tools such as Drizzle or Better Auth. Do not replace Prisma with Drizzle and do not replace NextAuth.
- V0 should treat sign in and data as already existing. Design each page as a clean visual component that receives typed props.
- V0 may use placeholder data with the same general shape as the Prisma models. Real Prisma queries, server actions, API routes and authentication stay in this app.
- Do not expose database credentials, API keys or environment variable values in designs.

## 3. Folder map

```text
welingo/
├── app/                         # Next.js App Router pages and server routes
│   ├── page.tsx                 # Public landing page
│   ├── layout.tsx               # Root layout and global metadata
│   ├── globals.css              # Shared colours, pairs, controls and responsive styles
│   ├── not-found.tsx            # Global not-found state
│   ├── error.tsx                # Global error state
│   ├── loading.tsx              # Global loading state
│   ├── (auth)/                  # Signed-out authentication pages
│   │   ├── layout.tsx           # Auth page layout
│   │   ├── signin/page.tsx      # Sign-in form
│   │   └── signup/page.tsx      # Sign-up form and terms checkbox
│   ├── (app)/                   # Signed-in application pages
│   │   ├── layout.tsx           # Sidebar, top navigation on mobile, topbar and footer
│   │   ├── dashboard/page.tsx   # Home summary and practice shortcuts
│   │   ├── learn/page.tsx       # Learn hub
│   │   ├── review/page.tsx      # Spaced-repetition game
│   │   ├── phrases/page.tsx     # Saved phrase library
│   │   ├── mei/page.tsx         # Text or voice conversation with Mei
│   │   ├── history/page.tsx     # Saved Mei conversation list
│   │   ├── history/[id]/page.tsx # One saved conversation
│   │   ├── learn/lessons/page.tsx # Lesson catalogue
│   │   ├── learn/lessons/[id]/page.tsx # One lesson
│   │   ├── learn/drills/page.tsx # Listening drill catalogue
│   │   ├── learn/drills/[id]/page.tsx # One listening drill
│   │   ├── me/page.tsx          # Account and app settings
│   │   ├── people/[id]/page.tsx # Public or self visitor profile
│   │   ├── community/page.tsx   # Main community feed
│   │   ├── community/people/page.tsx # Community member directory
│   │   ├── community/groups/page.tsx # Group list
│   │   ├── community/groups/[groupId]/page.tsx # One group
│   │   ├── community/messages/page.tsx # Private chat thread list
│   │   ├── community/messages/[userId]/page.tsx # One private chat
│   │   ├── community/inbox/page.tsx # Invitations and post corrections
│   │   ├── community/teacher-application/page.tsx # Teacher application
│   │   └── admin/
│   │       ├── reports/page.tsx # App mistake report review
│   │       ├── teachers/page.tsx # Teacher application review
│   │       └── community-reports/page.tsx # Post and reply report review
│   ├── actions/                 # Typed Next.js server actions
│   ├── api/                     # NextAuth, Mei, voice and community APIs
│   ├── about/page.tsx           # About Pinyin Talk
│   ├── onboarding/page.tsx      # First phrase setup after sign-up
│   ├── tone-guide/page.tsx      # Mandarin tone guide
│   ├── test-ai/page.tsx         # AI and normal/slow voice test page
│   ├── test-voice/page.tsx      # Voice loop test page
│   ├── manifest.ts              # Web app manifest
│   ├── robots.ts                # Search crawler rules
│   ├── sitemap.ts               # Sitemap
│   └── legal/
│       ├── privacy/page.tsx     # Draft privacy policy
│       ├── terms/page.tsx       # Draft terms of use
│       ├── cookies/page.tsx     # Draft cookie notice
│       └── community-rules/page.tsx # Draft community rules
├── components/                  # Shared UI and interactive components
├── lib/                         # Auth, Prisma, voice, AI, SRS and text helpers
│   ├── ai/                      # AI model and schema configuration
│   ├── data/                    # Starter phrases, hints and lesson data
│   └── mei/                     # Mei prompt and reply helpers
├── prisma/
│   └── schema.prisma            # PostgreSQL Prisma models
└── public/
    ├── sw.js                     # PWA service worker
    └── offline.html              # PWA offline page
```

## 4. Data models

`User` stores account identity, password, profile fields, learning preferences, role and chat settings. It owns phrases, Mei usage, sessions, community posts, follows, messages, reports, blocks and teacher applications.

`Phrase` stores one learner phrase in pinyin, its English meaning, optional note and hidden speech text. It belongs to a `User` and tracks the spaced repetition interval and review counts.

`MeiUsage` stores one Mei message count for a user on one date. It is used to enforce the daily message limit.

`Lesson` stores an active lesson title, description, level, theme, objectives and vocabulary JSON. It can contain listening drills and user practice sessions.

`Session` stores a learner practice or AI session, its status and lesson, practice counts and tone accuracy. It belongs to a `User` and can have messages and answers.

`Message` stores text and optional audio or tone feedback inside a practice `Session`.

`ListeningDrill` stores listening practice text and pinyin, optional audio and duration. It belongs optionally to a `Lesson` and has questions.

`Question` stores a listening-drill question, ordered answer options and the correct option index. It belongs to a `ListeningDrill` and can have learner answers.

`Answer` stores one learner answer to a listening-drill question inside a practice session. It belongs to the `User`, `Session` and `Question`.

`CommunityQuestion` stores a community post, pinyin or English text, meaning, level, status and optional voice note. It belongs to a `User` and optionally a `CommunityGroup`; it can have teacher responses and voice feedback.

`TeacherResponse` stores a teacher reply to a community question. It contains English text, optional pinyin example and voice note, and links to the teacher if they are a registered user.

`TeacherApplication` stores a learner's application note and review status. It links to the applicant and optional reviewer.

`CommunityGroup` stores a learning group name, description and owner. It has members and community posts.

`CommunityGroupMember` links a `User` to a `CommunityGroup`. A group and user pair is unique.

`CommunityVoiceFeedback` stores one voice-rating and optional comment for a community post. It belongs to a `User` and `CommunityQuestion`; each user may vote once.

`CommunityContentReport` stores an admin report for a community question or teacher response. It has a reporter, optional note and open, fixed or rejected status.

`Conversation` stores one saved Mei voice or text conversation for a learner.

`ConversationTurn` stores one turn in a saved conversation. It contains heard pinyin and English, Mei's pinyin and English reply, and optional audio paths.

`SpeechClip` caches generated speech by text and language.

`GeminiVoiceUsage` stores global daily Gemini voice usage and an optional blocked-until time.

`Follow` is a unique follower-to-following link between two users.

`DirectMessage` stores a text or voice message between two users. It also records when a recipient reads it.

`DirectMessageInvitation` stores a private-chat request, message and pending, accepted or declined status. It links one sender to one recipient.

`UserBlock` stores a user-to-user block. A pair is unique.

`UserReport` stores a report that a user made against another user for private-chat misuse. It also has an open status for admin review.

`MistakeReport` stores a flag-a-mistake report. `targetType` is `app_label` or `post_owner`, and `targetOwnerId` records the owner receiving a post correction.

Important rules:

- Private chat requires an accepted invitation. A user must follow the recipient before sending an invitation.
- One user can send five new private-chat invitations per day.
- One user can send ten mistake reports per day.
- Mei allows 30 messages per learner per day.
- A listening or phrase review batch contains up to 20 items.
- Spaced repetition doubles 1, 2, 4, 8, 16 and 30 days after correct answers, and resets to one day after a wrong answer.
- Community roles are beginner, learner, advanced or teacher.
- The admin account is the email configured in `ADMIN_EMAIL`. Teacher applications are approved or rejected only by that admin.

## 5. Every page

### Landing page

- Route: `/`, `app/page.tsx`.
- Who can see it: signed-out visitors and signed-in users.
- What it shows, top to bottom: navigation brand and account links, hero, Mei preview, feature cards, story, closing call to action and footer.
- Controls: brand and footer links navigate home or to legal and tone pages. Sign-in navigates to `/signin`. Get started navigates to `/signup`. The preview Talk and Type controls are visual examples.
- States: no special loading or empty state. It includes structured metadata and schema data.

### Sign in

- Route: `/signin`, `app/(auth)/signin/page.tsx`.
- Who can see it: signed-out visitors.
- What it shows: brand, welcome card, email field, password field and account creation link.
- Controls: submit runs `signInAction`. Pending disables fields and changes the button. Success redirects to `/dashboard`. Invalid credentials show an alert. Create an account navigates to `/signup`.
- States: validation errors and pending state.

### Sign up

- Route: `/signup`, `app/(auth)/signup/page.tsx`.
- Who can see it: signed-out visitors.
- What it shows: brand, account card, name with tone keyboard, email, password, password guidance, required terms checkbox and sign-in prompt.
- Controls: submit runs `signUpAction`. Pending disables the form. Success signs in and redirects to `/onboarding`. Duplicate email or validation errors show an inline alert. Terms and privacy links open their legal pages.
- States: validation, pending and success redirect.

### Onboarding

- Route: `/onboarding`, `app/onboarding/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: onboarding heading, add-phrase form and starter phrase cards.
- Controls: add phrase saves to the learner; starter cards add one starter; continue or skip navigates to `/dashboard`. No phrase shows Skip. Existing phrases show Continue.
- States: duplicate starters are disabled and action errors appear inline.

### Dashboard

- Route: `/dashboard`, `app/(app)/dashboard/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: greeting, due-review count or empty phrase callout, start review and my phrases buttons.
- Controls: empty phrase cards navigate to onboarding. Start review navigates to `/review`. My phrases navigates to `/phrases`.
- States: no phrases has a dedicated card; otherwise due phrases are counted.

### Learn hub

- Route: `/learn`, `app/(app)/learn/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: lessons, listening drills, review and my phrases cards.
- Controls: cards navigate to `/learn/lessons`, `/learn/drills`, `/review` or `/phrases`.
- States: no separate loading or empty state.

### Lessons catalogue

- Route: `/learn/lessons`, `app/(app)/learn/lessons/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: active lesson cards in configured order.
- Controls: each card opens `/learn/lessons/[id]`.
- States: empty catalogue shows no lessons.

### Lesson detail

- Route: `/learn/lessons/[id]`, `app/(app)/learn/lessons/[id]/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: back link, lesson title, description, objectives, vocabulary and related listening drills.
- Controls: back returns to the catalogue. Vocabulary controls play and save. Related drill cards open `/learn/drills/[id]`.
- States: unknown or inactive lesson returns not found.

### Drills catalogue

- Route: `/learn/drills`, `app/(app)/learn/drills/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: listening drill cards.
- Controls: each card opens `/learn/drills/[id]`.
- States: no dedicated empty state.

### Listening drill

- Route: `/learn/drills/[id]`, `app/(app)/learn/drills/[id]/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: back link, drill title and player.
- Controls: play or slow play clips, answer ordered multiple-choice questions and submit. Correct answers are revealed after submission.
- States: unknown drill returns not found.

### Saved phrases

- Route: `/phrases`, `app/(app)/phrases/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: add-phrase disclosure, search and phrase cards with play, edit and delete controls.
- Controls: add saves a phrase. Search filters pinyin or English. Play speaks the phrase. Edit saves or cancels. Delete confirms in the browser and deletes.
- States: no phrases links to onboarding. No search match shows no-match text.

### Review

- Route: `/review`, `app/(app)/review/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: due phrase quiz or completion/empty state.
- Controls: play normal or slow speech, choose a meaning, reveal answer and hint, next moves forward, practise again reloads review and done goes to dashboard.
- States: no due cards show nothing-due. No phrases links to onboarding. Wrong items return once in the session.

### Mei

- Route: `/mei`, `app/(app)/mei/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: Talk/Type tabs, remaining messages, new chat, conversation history and a message composer or microphone.
- Controls: Talk and Type tabs open or preserve conversations. New chat opens a new URL. Type sends text to `/api/mei`, plays Mei's reply and can add a suggested phrase. Help toggles English explanation. Voice records, previews, re-records and sends.
- States: loading, network error, microphone blocked, microphone failed, voice fallback, save-failed, remaining zero and empty conversation.

### History

- Route: `/history`, `app/(app)/history/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: only this learner's conversations, newest first.
- Controls: each card opens `/history/[id]`. Empty history links to `/mei`.
- States: empty, loading detail, timeout and load error.

### History detail

- Route: `/history/[id]`, `app/(app)/history/[id]/page.tsx`.
- Who can see it: signed-in learner who owns the conversation.
- What it shows: back link, date and saved learner/Mei turns.
- Controls: back returns to history. Turn controls replay saved audio.
- States: other users' conversations are not returned. Missing IDs show not found.

### Settings and account

- Route: `/me`, `app/(app)/me/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: account name and email, profile image, theme switch, English display setting, community role, private chat setting and app links.
- Controls: upload profile image, switch theme, toggle English after Chinese, update role/native-speaker profile, enable chat invitations, open About and sign out. Admin users see admin links.
- States: missing user data falls back safely. Sign out redirects to `/`.

### Public profile

- Route: `/people/[id]`, `app/(app)/people/[id]/page.tsx`.
- Who can see it: signed-in learner viewing another person or their own profile.
- What it shows: back link, avatar, name, role, level, post/follower/following stats, optional chat and follow actions, about details, teacher summary and Posts, Voice and Learning groups tabs.
- Controls: post stat opens Posts. Follower details can expand. Chat privately opens or sends an invitation. Follow toggles. Tabs support mouse and arrow keys. Post three dots edit/delete for the owner or report for a visitor.
- States: not found, loading, profile error, empty posts, empty voice, empty groups and no owner-only actions.

### Community feed

- Route: `/community`, `app/(app)/community/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: community links, role, question form and latest posts.
- Controls: People, Messages, Inbox, Groups and Teacher application navigate to their pages. Ask posts text or voice. Teacher users can reply.
- States: no posts shows an empty callout. A pending invitation badge appears. Only the teacher role can reply.

### People

- Route: `/community/people`, `app/(app)/community/people/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: up to fifty other users with avatar, name, role and follower/following count.
- Controls: name opens profile. Follow toggles. Accepted chat opens thread. Otherwise chat opens an invitation form.
- States: no people and blocked or disabled invitation errors.

### Learning groups

- Route: `/community/groups`, `app/(app)/community/groups/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: group cards and create-group form for teachers.
- Controls: open group, join or leave. Teachers can create a named group with description.
- States: no groups.

### Group detail

- Route: `/community/groups/[groupId]`, `app/(app)/community/groups/[groupId]/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: group name, description, owner, join control and, for members, question form and posts.
- Controls: join or leave and post as in the main community feed.
- States: non-members cannot see posts or add a question. Unknown groups return not found.

### Messages

- Route: `/community/messages`, `app/(app)/community/messages/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: accepted private chat threads with role, unread badge and last message.
- Controls: name or message button opens the thread. Empty state links to People.
- States: blocked partners and empty threads are excluded.

### Private message thread

- Route: `/community/messages/[userId]`, `app/(app)/community/messages/[userId]/page.tsx`.
- Who can see it: signed-in learners with accepted invitations and no block.
- What it shows: partner, follow control, block/report controls, safety notice and messages.
- Controls: follow toggles. Block immediately blocks. Report sends a user report. The accepted thread refreshes every ten seconds and sends text.
- States: self thread and unknown user return not found. Pending, blocked and not-yet-accepted invitations show status panels.

### Inbox

- Route: `/community/inbox`, `app/(app)/community/inbox/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: chat invitation setting, post corrections, pending invitations and accepted chats.
- Controls: toggle invitations. Corrections link to a post anchor. Accept or decline invitations. Accepted chats open threads.
- States: each section has empty copy.

### Teacher application

- Route: `/community/teacher-application`, `app/(app)/community/teacher-application/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: application form or current status.
- Controls: submit a note. Pending, approved or rejected status is shown.
- States: existing application status replaces duplicate submission.

### Admin: mistake reports

- Route: `/admin/reports`, `app/(app)/admin/reports/page.tsx`.
- Who can see it: only the account whose email matches `ADMIN_EMAIL`.
- What it shows: open app-label mistake reports with reporter, page, date, exact text and note.
- Controls: mark fixed or rejected.
- States: no open reports. Other users get not found.

### Admin: teacher applications

- Route: `/admin/teachers`, `app/(app)/admin/teachers/page.tsx`.
- Who can see it: only the admin account.
- What it shows: pending teacher applications and applicant details.
- Controls: approve or reject.
- States: no pending applications. Other users get not found.

### Admin: community reports

- Route: `/admin/community-reports`, `app/(app)/admin/community-reports/page.tsx`.
- Who can see it: only the admin account.
- What it shows: open reports for community posts or replies, reporter, content and note.
- Controls: fixed or rejected review actions.
- States: no open reports. Other users get not found.

### About

- Route: `/about`, `app/about/page.tsx`.
- Who can see it: anyone.
- What it shows: creator heading, photo placeholder, story and intended audience.
- States: no interactive form or dynamic loading.

### Tone guide

- Route: `/tone-guide`, `app/tone-guide/page.tsx`.
- Who can see it: anyone.
- What it shows: first-to-fourth tone examples and explanation of pinyin and practice.
- Controls: Home links to `/`. Start learning links to `/signup`.
- States: no dynamic loading or empty state.

### Privacy

- Route: `/legal/privacy`, `app/legal/privacy/page.tsx`.
- Who can see it: anyone.
- What it shows: draft privacy overview, data collection, storage, third-party services, retention and choices.
- States: static page marked as a draft.

### Terms

- Route: `/legal/terms`, `app/legal/terms/page.tsx`.
- Who can see it: anyone.
- What it shows: draft purpose, use rules, responsibility and service-change copy.
- States: static page marked as a draft.

### Cookies

- Route: `/legal/cookies`, `app/legal/cookies/page.tsx`.
- Who can see it: anyone.
- What it shows: draft explanation of cookies or browser storage and why they are used.
- States: static page marked as a draft.

### Community rules

- Route: `/legal/community-rules`, `app/legal/community-rules/page.tsx`.
- Who can see it: anyone.
- What it shows: respect and safety rules plus reporting and moderation copy.
- States: static page marked as a draft.

### AI test

- Route: `/test-ai`, `app/test-ai/page.tsx`.
- Who can see it: anyone unless restricted by deployment.
- What it shows: test prompt, AI reply, error and normal/slow voice examples.
- Controls: run calls `/api/ai/test`. Normal and slow buttons play a sample.
- States: loading, API error, network error and voice fallback.

### Voice test

- Route: `/test-voice`, `app/test-voice/page.tsx`.
- Who can see it: anyone unless restricted by deployment.
- What it shows: a small voice loop headed for a conversation with Mei.
- Controls: uses recording and voice loop behavior.
- States: microphone, replay and network states are handled by the component.

## 6. Shared pieces

### Pair

`Pair`, `Bi` and `V0Pair` show pinyin first and English second. The shared layout stacks pinyin over English and supports start, centre or end alignment. `Pinyin` adds tone colours and optional mistake flags.

### Tone colours

- First tone is blue.
- Second tone is green.
- Third tone is purple.
- Fourth tone is red.
- Neutral pinyin is grey.

### Tone keyboard

The tone keyboard opens below pinyin text fields. It has vowel buttons, five choices per vowel and backspace. Insertions respect the text cursor and restore it after insertion. It remembers whether it was opened.
Every pinyin input and editable pinyin field must include the tone keyboard, except email and password fields.

### Tiny flag report

The small flag opens one shared mistake popup used for app labels and content text. It asks for the exact wrong text and a short correction or explanation.

- App labels go to the admin mistake list as `app_label`.
- Text inside a learner post or teacher reply goes to the post owner as `post_owner`.
- Reports are limited to ten per user per UTC day.

### Three dots post menu

For a visitor, the three dots menu offers report post, report note, send and cancel. For an owner, it offers edit and delete. Owner edits update pinyin text and meaning. Delete removes the question or response.

### Navigation

The authenticated app uses a left sidebar on desktop and top navigation on mobile. Links are Home, Learn, Mei, Community, History and Me. Community shows a pending invitation badge.

### Topbar and footer

The authenticated topbar contains theme, PWA install and tone legend controls. The footer contains About, Privacy, Terms, Community rules and Cookie links, plus the draft review warning.

### Dark mode

The theme switch saves light or dark in browser storage. It follows the system preference until the user chooses explicitly.

### Popups and panels

Mistake reports use a modal. Profile details, post menus and editing use inline panels or disclosures. Private-chat invitation forms and report forms stay inside cards or panels.

## 7. Main flows

1. Sign-up and onboarding: enter name, email and password, accept terms, submit, receive an account and signed-in session, then add or skip starter phrases on onboarding.
2. Add a phrase: open phrases or onboarding, type pinyin and English, or tap a starter card. The server saves the review date.
3. Review a phrase: due phrases load in batches of twenty, speech plays, the learner chooses English, feedback appears and the server updates the SRS interval.
4. Talk to Mei: choose Talk or Type, send a recording or text, receive pinyin and English reply, listen again, add a suggested phrase and continue the saved conversation.
5. Follow someone: open People or a public profile and tap Follow. Blocks prevent following.
6. Send a private-chat invitation: follow the person, open Chat privately or their profile, enter a message and send. The recipient accepts or declines in Inbox. Five invitations per day are allowed.
7. Post a community question: enter pinyin or English and a level, optionally record a voice note, then post.
8. Reply as a teacher: a teacher sees the reply form, can add English text, pinyin example and voice note, then submits.
9. Report a word mistake: tap the tiny flag, enter the wrong text and correction, then submit. Post owner reports go to the owner's inbox.
10. Report a post: open the three dots menu, choose Report this post, enter a short note and submit. Admins review it in the community report list.

## 8. Design rules

- Pinyin is always on top and English is directly below in every label.
- Every pinyin input and editable pinyin field must include the tone keyboard, except email and password fields.
- Use the shared Pair or Bi behavior for every bilingual label.
- Use first-tone blue, second-tone green, third-tone purple, fourth-tone red and neutral grey.
- Support light and dark mode.
- Make every tappable control at least 44 pixels high.
- Design phone first at 360 pixels wide.
- Use one font and a consistent set of text sizes across the app.
- Buttons, cards, inputs and tabs share one look: visible border or shadow, stable radius and clear gap or padding.
- Do not use Chinese characters in visible UI. Hidden speech text and audio data are allowed.
- Keep server logic and route behavior even when the visual design changes.

## 9. Gaps between design and code

No V0 screenshots or design files are currently shared with this README.

### In the code but not in a supplied design

- Landing, sign-in, sign-up and onboarding.
- Dashboard, Learn, Review and saved Phrases.
- Mei text mode, Mei voice mode and conversation History.
- Account settings, PWA install, theme switch and profile image upload.
- Public profiles with posts, voice, groups, stats and connection disclosures.
- Community feed, people directory, learning groups and private chat.
- Chat invitation limits, block, report and Inbox.
- Teacher applications and teacher reply form.
- Admin mistake reports, teacher applications and community report review.
- Shared mistake-report modal, three dots menu and tone keyboard.
- Test AI, test voice, About and legal pages.

### In the design but not in the code

Waiting for V0 screenshots. Mark each item in this list as "to be built" only after reviewing the design.

No design-specific missing features can be identified yet.

Please send the V0 screenshots or design page files for each page you want matched.
