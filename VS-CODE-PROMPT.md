# Prompt for your VS Code AI — public profile

Paste everything below into a new AI chat in VS Code. Attach the design reference folder and `profile-labels.md` if the AI cannot see them. This task is only the public profile; the other pages in the folder provide visual context and must not be redesigned in this task.

---

This is the Pinyin Talk project in the `welingo` folder. Use pnpm only. Do not delete existing code or features, continue any earlier task, change the Me page layout, or touch profile image upload. Do only the public profile task below. Stop when finished, tell me how to test it, and wait. Do not commit, push, or deploy without my approval.

## Step A — look first, change nothing

Inspect the real code, routes, data model, permissions, existing components, styles and handlers. Tell me briefly in plain language:

1. Whether a page for viewing another person already exists, and where.
2. How community posts currently show a person's name and picture.
3. Which database fields a person has, and what existing privacy, relationship, invitation, blocking, audio and reporting mechanisms are available.
4. What you will build and any missing capability that affects the task.

Then **stop and wait for my reply**. Do not change files, create migrations, install dependencies, or implement Step B until I approve. Do not assume sample data or demo behavior is real.

## Design context for later, not part of this task

The attached `handoff.md` contains the complete designs for the other pages. Do not implement the following now; preserve them as context for a separate task that I will explicitly approve later:

- Shared shell: compact dark blue-charcoal surfaces, subtle borders, system sans, pinyin over English, per-syllable tone colours, content-sized actions and separate tiny report flags. Desktop has a narrow sidebar and restrained content width; on phones show all six navigation destinations in a two-column header without horizontal swiping. Keep real navigation, handlers and accessible touch targets.
- Home: a compact due-today card with Start review and My phrases actions.
- Learn: compact responsive tiles. My phrases: title and Add, search and tone keyboard, then phrase cards with existing audio, edit, delete and reporting. Review: progress, large play button and full-width answers. Listening: real audio, questions, choices, feedback and transcript.
- Talk with Mei: left-aligned Talk, Type and New conversation controls with separate flags; user messages on the right and Mei on the left. Keep playback, slow controls and audio state for each playable message, as well as recording, typing, sending, quota and all existing behavior.
- Community: `community.html` is the approved reference. Use the compact heading and Ask action, horizontal tabs, question composer and recent-question feed, with a narrow right rail on desktop and stacked content on phones. Preserve all real categories, recording, playback, replies and reports.
- History: compact conversation cards and message detail with existing playback and controls. Me/settings: compact grouped settings cards, but leave that page untouched during this public-profile task.
- Landing: `landing.html` and the landing section in `handoff.md` show the revised desktop hero with illustrative Mei conversation, three feature cards, full original story and existing closing/footer; stack on mobile. Preserve real copy, routes, reports and controls. Never present mock audio or sample data as live.

For any future redesign, `handoff.md` has screen-by-screen details, styling measurements and existing-content safeguards. Obtain my explicit approval before beginning it; never replace a working application with the prototype.

## Step B — only after my approval

Create a separate public profile page at a suitable path such as `/people/[id]`, using existing routes and conventions where possible. Keep the existing Me page as the place to edit my own profile. Connect a person's name and picture in existing posts, replies, comments, group member lists, learner lists, teacher lists and inbox items to that person's public profile, wherever those surfaces actually exist. Tapping my own name opens my public view with Edit linking to Me. Preserve all existing features, controls, audio, settings, content and behavior.

### Use the approved design

Use the public profile in `index.html` and its `profile.css` as the primary visual reference, with `community.html`, `landing.html` and `handoff.md` as references for the rest of the compact Pinyin Talk design. The design is a prototype: its content, selection controls and simulated actions are not production data or requirements to create fake functionality. The profile is the only implementation task now; do not redesign the other screens or Me page.

The feel is calm, kind, compact and mobile-first, not a loud social network. Soft grey backgrounds and slightly lighter bordered rounded cards in light mode; deep grey/blue-charcoal surfaces in dark mode, never pure black. On desktop, use two columns: approximately one-third for the profile header, actions and About card (sticky where practical), with tabs and lists in the wider column. On a 360px phone, stack the same content in this order: back/menu, header, actions, About, tabs and list. Wrap long names and biographies without clipping or horizontal page overflow. Keep 44px minimum mobile action targets, grey outlined secondary buttons, and one filled accent action per area. Put hints/rules behind a small accessible question-mark pop-up rather than large paragraphs. Use quiet loading feedback; do not reload the whole page for actions.

### Concrete visual measurements and implementation example

Use these as targets matching the approved profile, not rigid sizes that clip content. Adapt to the existing app's theme and components, without changing the Me page or global styles for other routes:

- Page content max width: **1040px**. Desktop profile columns: left **36%**, right fills the remainder; **22px** gap. Left column is sticky with a **20px** top offset where the existing shell allows it. At **820px and below**, stack columns and remove stickiness.
- Card padding **20px** desktop and **18px** at 820px or below; border **1px**, corner radius about **12px**. Vertical gaps: **14px** between left-column cards, **12px** between posts, **15px** between tabs and list. Top bar to content gap **16px** desktop / **12px** mobile.
- Centered circular avatar **94 × 94px**, fallback initial about **36px**; display name **25px**, line-height **1.2**, wrapping if needed. Name, audio and badges should have room to wrap. Bio: line-height **1.5**, max three lines until Read more is chosen. Stat values about **17px**; labels about **12–14px**.
- Main/secondary action buttons fill the profile column; minimum height **48px**, padding **9px 12px**, radius **8px**. Other mobile interactive targets are at least **44 × 44px**; icons may remain visually smaller. Tabs have a **2px** active underline, about **55px** minimum height, and may scroll horizontally without causing page overflow. Post cards grow naturally for text/audio; no fixed content height.
- Base text approximately **15px**, line-height **1.45–1.5**, system sans. Pinyin is semibold/bold and placed above the smaller, muted English. Keep text readable and allow layouts to expand; accessibility takes priority over exact sizes.

Reference palette (adjust if needed for accessible contrast, but retain the tone mapping):

| Token | Dark mode | Light mode |
| --- | --- | --- |
| Page | `#11161c` | `#edf0f2` |
| Card | `#1d2731` | `#fafbfc` |
| Raised control | `#25323b` | `#f1f3f4` |
| Border | `#3b4b56` | `#c8d0d6` |
| Text | `#f2f5f5` | `#243039` |
| Muted text | `#b7c3c7` | `#58666e` |
| Tone 1 blue | `#8bc3ff` | `#1e61a4` |
| Tone 2 green | `#81dfa9` | `#236b48` |
| Tone 3 purple | `#d8aeff` | `#7546a0` |
| Tone 4 red | `#ffaba3` | `#ae4444` |
| Neutral tone | muted text | muted text |

Example scoped CSS to translate into the project's existing system (the `profile` class belongs on the new page wrapper, not on the entire app):

```css
.profile { --page: #11161c; --card: #1d2731; --raised: #25323b; --line: #3b4b56; --text: #f2f5f5; --muted: #b7c3c7; --tone1: #8bc3ff; --tone2: #81dfa9; --tone3: #d8aeff; --tone4: #ffaba3; color: var(--text); background: var(--page); }
.profile[data-theme='light'] { --page: #edf0f2; --card: #fafbfc; --raised: #f1f3f4; --line: #c8d0d6; --text: #243039; --muted: #58666e; --tone1: #1e61a4; --tone2: #236b48; --tone3: #7546a0; --tone4: #ae4444; }
.profile-layout { display: flex; align-items: flex-start; gap: 22px; max-width: 1040px; margin-inline: auto; }
.profile-left { width: 36%; flex: none; min-width: 0; position: sticky; top: 20px; display: flex; flex-direction: column; gap: 14px; }
.profile-right { flex: 1; min-width: 0; }
.profile-card { padding: 20px; border: 1px solid var(--line); border-radius: 12px; background: var(--card); color: var(--text); }
.profile-avatar { width: 94px; height: 94px; border-radius: 50%; object-fit: cover; }
.profile-button { min-height: 48px; width: 100%; padding: 9px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--raised); color: var(--text); }
.profile-pair { display: inline-flex; flex-direction: column; min-width: 0; }
.profile-pinyin { font-weight: 700; line-height: 1.3; }
.profile-english { color: var(--muted); font-size: 12px; line-height: 1.4; }
.profile .tone1 { color: var(--tone1); } .profile .tone2 { color: var(--tone2); }
.profile .tone3 { color: var(--tone3); } .profile .tone4 { color: var(--tone4); }
.profile .tone0 { color: var(--muted); }
@media (max-width: 820px) {
  .profile-layout { flex-direction: column; }
  .profile-left { width: 100%; position: static; }
  .profile-right { width: 100%; }
  .profile-card { padding: 18px; }
}
```

Use the actual existing theme state, not an unconnected `data-theme` demo switch. The fragment illustrates spacing and colour tokens only; integrate with the existing layout, accessibility, components and actual data. Avoid putting nested buttons inside links or other buttons.

At the top show a centered round picture (or first-letter fallback), display name, pinyin name with real play button if available, Teacher/Native speaker badges when applicable, level shown once with the month set, a short biography clamped to three lines with Read more, and tappable Posts, Followers and Following counts. Put Block and Report in a small three-dot menu away from the main action, with existing accessible handlers. The owner must not see Follow, Chat privately, Block or Report for themself.

Show the appropriate relationship action only, with no contradictory actions:
- Not following: Follow, with a short note that following enables chat.
- Following without a chat or invitation: Chat privately and a smaller Following control.
- Invitation sent: disabled Invitation sent, with Cancel invitation and a clock icon.
- Invitation received: a concise banner, sender's message, and Accept and Decline.
- Existing chat: Message opens the real chat; never show Chat privately in this state or while an invitation is pending.
- Recently declined: a quiet note with the next eligible date.
- Blocked: a quiet note and Unblock only.

Use real server-side authorization and existing data. The server must reject a duplicate or otherwise ineligible invitation, including concurrent attempts; do not rely on hiding a button. Preserve all existing privacy, safety and blocking rules. Do not invent or expose private data. If the existing backend cannot support a requirement, explain the gap and ask before a consequential schema or behavior change.

Show an About card with only the information the person chose to make public: spoken languages, learning/teaching, membership date, current streak and learned-phrase count where available. Omit hidden or unavailable rows without gaps. Tabs are Posts, Voice and Learning groups. Posts are newest first, with real content, time, level, reply count and voice player where available; tapping opens the post. Never show posts from private groups. Voice shows compact playable rows with waveform, duration and existing feedback counts. Groups show groups the person runs or belongs to, subject to visibility rules. Each empty tab has a friendly message and icon rather than an empty box.

For teachers, include the Teacher badge, teaching topics, reply count and groups run above the tabs, plus an optional link to their own external paid lessons and a clear note that payment happens outside Pinyin Talk. Do not add a Hire or Pay button. For the owner, show a short note that they are viewing their public profile with a Privacy settings link, Edit profile and Share link, an incomplete-profile checklist only while needed, and the level-change date only to the owner. Keep real existing functionality; do not create dummy controls.

Cover visitor, owner and teacher views in light and dark themes; loading skeletons, empty tabs, blocked, friendly not-found with Back to community, error with retry, and long-name/long-bio cases. Buttons should show pending feedback and then update without a page reload. Do not add cover photos, likes, follower competition, ads or loud decorative elements.

### Pinyin and labels — essential

On the public profile, every interface label, heading, button, tab, badge, placeholder, hint, loading/empty/error/success message and menu item is pinyin with tone marks above, with the English meaning smaller beneath. Never use hanzi. Names and post text written by users are exceptions. Accessible names/alt text should contain pinyin followed by English; use a two-line visible treatment wherever the control supports it. Use the existing tone-colour component: first tone blue, second green, third purple, fourth red, neutral grey. Colour by syllable rather than the entire word, make tone marks legible without colour, and use lighter shades in dark mode. Apply tone colours to short learning words, names and headings, not long sentences or text on coloured backgrounds; English stays neutral.

The distinction matters: `Guānzhù` is `Guān` (tone 1, blue) + `zhù` (tone 4, red); `Fěnsī` is `Fěn` (tone 3, purple) + `sī` (tone 1, blue); `liáotiān` is `liáo` (tone 2, green) + `tiān` (tone 1, blue); `Tìzi` is `Tì` (tone 4, red) + `zi` (neutral, grey). Do not apply the first syllable's colour to the whole word. Do not guess syllable boundaries by simply splitting on spaces; reuse the existing accurate component and explicit syllable data when necessary. Preserve tone marks and capitalization.

Illustrative React structure for a short label (adapt to the real tone component instead of adding a second competing implementation):

```tsx
<span className="profile-pair">
  <span className="profile-pinyin"><span className="tone1">Guān</span><span className="tone4">zhù</span></span>
  <span className="profile-english">Follow</span>
</span>
```

Tone-colour short pinyin labels on neutral surfaces and verify their actual computed colours in both themes. Keep long status sentences and text on filled coloured buttons neutral for readability, as requested; do not mistake this deliberate exception for a missing tone-colour implementation. English is never tone-coloured. If existing tone tokens differ, check before changing them; do not silently alter tone colours across the app.

Use `profile-labels.md` as the single review list for every public-profile label, including accessibility and status text, and add all new labels to that same file with English translations for a Mandarin speaker to review. The corrected forms are **liáotiān**, **xiǎozǔ**, **hái méiyǒu**, and **Shēnsè mòshì** for Dark mode. In particular use `Sīxiàng liáotiān` / Chat privately, `Xuéxí xiǎozǔ` / Learning groups, and `Zhèlǐ hái méiyǒu` / Nothing here yet. Do not silently use the previously misspelled forms. Have a Mandarin speaker review all the labels before release.

### Validation and handoff

Check 360px and laptop layouts, light and dark modes, long content, all views and states, real audio playback, navigation, accessible names and keyboard focus. Exercise the real relationship, duplicate-invitation, privacy, private-group exclusion and owner-permission behavior. Run relevant existing tests and clearly report any checks that could not be completed. Explain which files changed, what functionality was preserved, any new labels and how I can test the feature. Ask before committing, pushing, or deploying; then stop and wait.
