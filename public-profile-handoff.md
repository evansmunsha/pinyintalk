You are taking over a coding session for Evans on his app called Pinyin Talk. Read every word before touching any file.

About Evans
Evans is not a code expert. Use very simple English and short sentences. He uses pnpm only, never npm or npx. He tests in production on Vercel, not locally. He will run any database commands himself — never run prisma db push or pnpm dev yourself.

What the app is
Pinyin Talk is a mobile-first Next.js App Router web app for self-taught Mandarin learners. All Chinese on screen is shown as pinyin with tone marks, never Chinese characters. Pinyin is coloured by tone: first tone blue, second green, third purple, fourth red, neutral grey. The shared component that shows pinyin on top and English below is called Pair (in components/pair.tsx) and Bi (in components/Bi.tsx, which wraps Pair). Every visible label uses Bi or Pair.

Technology
Next.js App Router, TypeScript, Tailwind CSS v4, NextAuth for sign in, Prisma with Neon Postgres
Tailwind v4 uses @import "tailwindcss" in globals.css — no tailwind.config.js
IMPORTANT: Tailwind v4 wraps utilities in @layer utilities. Plain class selectors in globals.css like .bg-white override Tailwind BUT inline style props always win over everything. When you need a colour that must not be overridden, use inline style={{ background: "var(--css-variable)" }} not a Tailwind class
The app folder is c:\Users\Evans Munsha\welingo
A read-only V0 design reference is at c:\Users\Evans Munsha\Downloads\project (1) — never edit it
Pages are under app, shared components under components, server actions under app/actions, data under prisma and lib
CSS variables (defined in app/globals.css)
Light mode: --bg #f1f2f5, --card #f8f9fb, --raised #e5e7eb, --line #d7dbe3, --text #111827, --muted #4b5563, --green #166534, --blue #1d4ed8, --purple #7e22ce, --red #b91c1c, --post-bg #edeef1, --post-border #c9cdd5

Dark mode (on :root[data-theme="dark"]): --bg #11161c, --card #1d2731, --raised #25323b, --line #3b4b56, --text #f2f5f5, --post-bg #232b34, --post-border #4a5564

The pt- prefixed variables (--pt-card, --pt-line etc) mirror the same values and are used in CSS module files.

Admin check
All admin pages use isMistakeReportAdmin(userId) from lib/admin.ts. It reads the environment variable ADMIN_EMAIL, compares it to the signed-in user's email. Normal users get a 404. Evans is the only admin.

What was done in this session (do not redo any of this)
Bio moved into the identity card on the public profile page (app/(app)/people/[id]/page.tsx). It sits below the level badge and above the stats row, using styles.profileBio from profile.module.css.

Three-dots menu added to the public profile page. A new component ProfileDotsMenu (components/ProfileDotsMenu.tsx) uses blockUserAction and reportPrivateThreadAction from app/actions/social.ts. It is hidden when viewing your own profile. CSS classes are in profile.module.css: dotsMenu, dotsTrigger, dotsPanel, dotsOptions, dotsStack, dotsAction, dotsField, dotsRow, dotsError.

View my profile / Edit profile links added. The Me page (app/(app)/me/page.tsx) passes userId to MeShell (components/MeShell.tsx). MeShell shows a green View my profile button at the top of the Account card linking to /people/[userId]. The public profile page shows a green Edit profile button linking to /me when the owner views their own profile, using the ownerEditLink CSS class in profile.module.css.

Admin section added to Me page. MeShell imports GraduationCap, FileWarning, ShieldAlert from lucide-react and shows three admin links inside the isAdmin block: /admin/teachers (Laoshi shenqing / Teacher applications), /admin/reports (Cuowu baogao / Mistake reports), /admin/community-reports (Shequ baogao / Community post reports). Normal users see nothing.

Post grey backgrounds added. Two CSS variables added to globals.css: --post-bg and --post-border (light and dark values listed above). These are used with inline style props in: components/CommunityPost.tsx (outer article and reply sub-cards), components/DirectThread.tsx (message bubbles and input), components/AskQuestion.tsx (textareas). The community textarea in app/(app)/community/community.css also uses them. Profile page post cards use them via .postCard in profile.module.css. Reply cards are indented 1rem with a 3px grey left border. Teacher reply cards have the same indent with a 3px green left border. The old "Teacher reply" label text was removed from CommunityPost.tsx — the CommunityRoleBadge already shows the Laoshi badge.

Admin home dashboard built. A new page at app/(app)/admin/page.tsx queries four live counts: pending teacher applications, open mistake reports, open community content reports, open user reports. Shows them as a 2x2 grid of linked cards. Cards with count above zero get a green border and green number. CSS added to app/(app)/admin/admin.css under the admin-home-grid classes.

Teacher applications page upgraded. Three filter tabs (Pending, Approved, Declined) via ?filter= search param. Full application details shown: note, studyExperience, teachingExperience, languages, teachingTopics, lessonLinks (clickable). Reviewer name and date shown on approved/declined cards. Decline reason shown on declined cards. The action reviewTeacherApplicationAction in app/actions/community-roles.ts now accepts an optional reviewMessage, stores it, and creates a Notification row for the applicant on both approve and reject. TeacherApplicationReviewButtons (components/TeacherApplicationReviewButtons.tsx) has three views: idle, approving (confirm step), rejecting (textarea for reason). Files changed: app/actions/community-roles.ts, components/TeacherApplicationReviewButtons.tsx, app/(app)/admin/teachers/page.tsx, app/(app)/admin/admin.css.

What still needs to be done — do these in order
Task A1 — Level badge shows twice on the public profile page (no schema change needed)
On another person's profile page (app/(app)/people/[id]/page.tsx), the level (e.g. Beginner) appears twice: once from CommunityRoleBadge and once from the profileMeta/metaItem block that wraps it in a Bi label. The V0 design shows it only once — the version inside the identity card below the badges row, with pinyin on top and English below, inside a small pill. Remove the duplicate. Check the whole page for any other repeated items (role badge, level in About section) and remove any repeat, unless V0 shows it twice. Tell Evans exactly what you removed.

The identity card structure in page.tsx is: UserAvatar, h1 profileName, profilePinyin span, badges div (CommunityRoleBadge), profileMeta div with metaItem (this is where the duplicate level appears with a Bi label), profileBio p, stats div, profileActions div. Remove the profileMeta/metaItem block. The CommunityRoleBadge already shows the role. The level badge (Beginner, Learner etc) from PROFILE_LEVELS should stay — but it currently appears as both the CommunityRoleBadge pill AND as a separate Bi label in profileMeta. Keep the profileMeta/metaItem only if it shows something different from the badge. Read the page carefully before cutting anything.

Also check: the About card has a static row "Xuéxí Zhōngwén / Learning Mandarin" that is not in the V0 design's About section. The V0 About section shows: Hui shuo / Speaks (language), Xuexi zhong / Learning (Mandarin), Jiaru shijian / Member since, Lianxu xuexi / Current streak, Yi xue duanyu / Phrases learned. The static "Learning Mandarin" row in your real About card does not match V0 — it should be replaced with a proper "Xuexi zhong / Learning" row that shows "Zhongwen / Mandarin" as the value on the right, like the other rows. This matches V0 exactly.

Task A2 — Corner rounding and pinyin text size (no schema change needed)
Part 1 — Corners: Every button and box that holds pinyin on top and English below must have 8px rounded corners (border-radius: 8px). Find every place that uses rounded-full, rounded-xl, rounded-2xl, or large border-radius values on buttons, badges, tabs and cards. Change them to 8px. Do this across the whole app but only change shape, nothing else. The files most likely to have rounded-full or rounded-xl are: components/CommunityPost.tsx, components/AskQuestion.tsx, components/CommunityRoleBadge.tsx, components/UserProfileLink.tsx, app/(app)/community/community.css, app/globals.css, components/DirectThread.tsx. Check all of them. Do not change text colours, sizes, or layout.

Part 2 — Pinyin size: In components/pair.tsx, the pinyin span currently has text-[1.05em]. Reduce it to text-[0.95em]. This makes the pinyin line slightly smaller everywhere at once. The English line (text-[0.72em]) stays exactly as it is. Tell Evans the old value (1.05em) and the new value (0.95em).

Task B — Label manager (REQUIRES a schema change — do not start this until Evans confirms he has run the db push)
This is the most important new feature. The goal: every visible label (menu names, button names, headings) has a stable key stored in the database. When a learner flags a label, the report records