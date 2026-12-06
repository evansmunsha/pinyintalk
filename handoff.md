# Pinyin Talk — visual implementation reference for Next.js

## Instructions for the VS Code AI

**Goal:** Bring the existing production interface closer to the v0 prototype's proportions, placement, and visual density. This is a **visual reference**, not a replacement app or a specification of all existing features. First inspect the real components, routes, styles, data, and handlers. Adapt these examples to the current Next.js and Tailwind setup; do not paste sample data, placeholder callbacks, or an entire example page over the working application.

### Non-negotiable: preserve the real app

- Preserve every existing feature, route, control, text, user setting, audio player, handler, callback, state, API, authentication, data source, and business logic. Do not remove or disable anything because it is missing from the demo. Keep existing behavior and wire it to the redesigned elements.
- **Playback controls must remain available for spoken messages**, including user recordings and Mei replies wherever the production app already supports audio. Make space for each existing playback control within the relevant message; do not invent a playback source or pretend sample audio exists. Preserve audio state, progress, accessible names, and error handling.
- Keep the pinyin-first experience: pinyin above, English beneath, existing text and existing per-syllable tone colors unchanged. Do not translate, replace content, or color an entire word based on a single syllable. Tone marks must remain legible independently of color.
- Keep reporting flags everywhere they already exist. The tiny flag **icon** sits outside and beside the associated action button, never nested inside another button. Its clickable target may be larger and transparent. Preserve the existing reporting callback and context.
- Any production feature absent from these examples must still be retained and integrated neatly. Wrap and expand layouts when necessary rather than hiding or clipping text or controls.
- Change presentation only. Do not change data or migrate functionality. Explain the changed files and confirm what was preserved. **Ask the user for approval before committing, pushing, or deploying.**
- The prototype is illustrative. Existing labels and business behavior win over demo text. Aim for the proportions below, not a pixel-perfect copy at the expense of usability.

## Visual direction and measurements

- Dark blue-charcoal canvas `#11161c`; sidebar `#161d25`; card `#1d2731`; raised control `#25323b`; border `#3b4b56`; main text `#f2f5f5`; secondary text `#b7c3c7`.
- Tone colors already used by the prototype: first `#8bc3ff`, second `#81dfa9`, third `#d8aeff`, fourth `#ffaba3`, neutral main text. Keep production's tone mapping if it differs.
- System sans font. Base 15px, line-height 1.45–1.5; pinyin is semibold/bold; English is approximately 12px and muted. A page title is approximately 27px on desktop and 25px on phone.
- Desktop: sidebar 190px wide; main padding `25px 42px 40px`; main content max-width 920px; focused task column max-width 760px. Do not stretch conversation or forms to the full screen.
- Cards: 1px border, 12px radius, 20px padding desktop, 18px mobile. Lists generally use 10–12px gaps. Avoid huge whitespace, oversized cards, or unnecessary `p-6`/`p-8` everywhere.
- Standard buttons: `10px 14px` padding, 8px radius, 1px border. Compact buttons: `7px 10px`; their width follows their text. Keep paired pinyin and English readable. On mobile, maintain at least a 44px-high tap target without visually enlarging the icon.
- Icons: normal actions about 16–20px; audio/play button container 38–44px (icon 14–16px); prominent review play control 66px. Flag artwork about 11px; transparent target 26px desktop and up to 44px on mobile. Keep the flag outside the button's border.
- Desktop cards use a two-column grid only where helpful (Learn and phrase lists); collapse to one column on narrow screens. Long words wrap; never force a fixed height that truncates translations.
- At `max-width: 560px`: sidebar becomes a top header; six navigation destinations are visible in a two-column grid, no horizontal swipe needed. Main horizontal padding 18px (14px below 360px). Navigation buttons and report flags are separately operable; selected section is indicated visually and with `aria-current`.

## Suggested scoped CSS

These are actual CSS declarations that mirror the prototype; add them to a CSS module or scoped stylesheet and map names to your components. They intentionally use a `.pt` namespace to avoid accidentally restyling unrelated parts of the production app. Existing app themes may map these values to your existing CSS variables instead. Do not add a second styling system if the app already has one.

```css
.pt {
  --pt-bg: #11161c;
  --pt-side: #161d25;
  --pt-card: #1d2731;
  --pt-raised: #25323b;
  --pt-line: #3b4b56;
  --pt-text: #f2f5f5;
  --pt-muted: #b7c3c7;
  --pt-tone-1: #8bc3ff;
  --pt-tone-2: #81dfa9;
  --pt-tone-3: #d8aeff;
  --pt-tone-4: #ffaba3;
  background: var(--pt-bg);
  color: var(--pt-text);
  font: 15px/1.45 system-ui, -apple-system, sans-serif;
}
.pt, .pt * { box-sizing: border-box; }
.pt-shell { display: flex; min-height: 100vh; max-width: 1400px; margin: auto; }
.pt-sidebar {
  width: 190px; flex: none; padding: 26px 14px;
  background: var(--pt-side); border-right: 1px solid var(--pt-line);
  display: flex; flex-direction: column; gap: 28px;
}
.pt-nav { display: flex; flex-direction: column; gap: 4px; }
.pt-nav-entry { display: flex; align-items: center; min-width: 0; }
.pt-nav-link {
  display: flex; align-items: center; gap: 9px; flex: 1; min-width: 0;
  border: 0; border-radius: 8px; background: transparent;
  color: var(--pt-text); padding: 9px; text-align: left;
}
.pt-nav-link[aria-current='page'] {
  background: var(--pt-card); box-shadow: inset 2px 0 var(--pt-tone-2);
}
.pt-nav-icon { width: 21px; flex: none; color: var(--pt-muted); }
.pt-main { min-width: 0; flex: 1; padding: 25px 42px 40px; }
.pt-topbar, .pt-content, .pt-footer { max-width: 920px; margin-inline: auto; }
.pt-topbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.pt-content { margin-top: 35px; }
.pt-body { max-width: 760px; }
.pt-title { display: flex; justify-content: space-between; align-items: end; gap: 15px; margin-bottom: 23px; }
.pt-title h1 { margin: 0; font-size: 27px; line-height: 1.2; }
.pt-pair { display: inline-flex; flex-direction: column; min-width: 0; vertical-align: middle; }
.pt-pinyin { font-weight: 750; line-height: 1.3; }
.pt-english { color: var(--pt-muted); font-size: 12px; line-height: 1.4; margin-top: 3px; }
.pt-tone-1 { color: var(--pt-tone-1); }
.pt-tone-2 { color: var(--pt-tone-2); }
.pt-tone-3 { color: var(--pt-tone-3); }
.pt-tone-4 { color: var(--pt-tone-4); }
.pt-label { display: inline-flex; align-items: center; min-width: 0; gap: 2px; }
.pt-card { background: var(--pt-card); border: 1px solid var(--pt-line); border-radius: 12px; padding: 20px; }
.pt-stack { display: flex; flex-direction: column; gap: 12px; }
.pt-row { display: flex; align-items: center; gap: 12px; }
.pt-actions { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 9px; }
.pt-action-group { display: inline-flex; align-items: center; min-width: 0; max-width: 100%; gap: 2px; }
.pt-button {
  display: inline-flex; align-items: center; justify-content: center; gap: 7px;
  padding: 10px 14px; border: 1px solid var(--pt-line); border-radius: 8px;
  background: var(--pt-raised); color: var(--pt-text); text-align: left; font: inherit;
}
.pt-button--primary { border-color: var(--pt-tone-2); }
.pt-button--ghost { background: transparent; }
.pt-button--small { padding: 7px 10px; }
.pt-flag {
  display: inline-grid; place-items: center; flex: none; width: 26px; height: 26px;
  padding: 0; border: 0; border-radius: 5px; background: transparent;
  color: var(--pt-muted); opacity: .7;
}
.pt-flag svg { width: 11px; height: 11px; }
.pt-play {
  display: inline-grid; place-items: center; flex: none; width: 38px; height: 38px;
  border: 1px solid var(--pt-line); border-radius: 8px;
  background: var(--pt-raised); color: var(--pt-text);
}
.pt-play svg { width: 16px; height: 16px; }
.pt-play--large { width: 66px; height: 66px; border-radius: 50%; }
.pt :is(button, a, input, select, textarea):focus-visible { outline: 2px solid var(--pt-tone-1); outline-offset: 2px; }
.pt-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.pt-tile { min-height: 138px; text-align: left; display: flex; flex-direction: column; justify-content: space-between; }
.pt-search { width: 100%; min-width: 0; padding: 12px 14px; border: 1px solid var(--pt-line); border-radius: 8px; background: var(--pt-card); color: var(--pt-text); font: inherit; }
.pt-phrase { display: flex; align-items: flex-start; gap: 12px; }
.pt-grow { flex: 1; min-width: 0; }
.pt-hint { margin-top: 12px; padding: 10px 12px; background: var(--pt-side); border: 1px solid var(--pt-line); border-radius: 8px; }
.pt-progress { display: flex; align-items: center; gap: 12px; color: var(--pt-muted); font-size: 13px; }
.pt-progress-track { flex: 1; height: 5px; background: var(--pt-line); border-radius: 10px; overflow: hidden; }
.pt-progress-fill { height: 100%; background: var(--pt-tone-2); }
.pt-player { text-align: center; padding: 28px; }
.pt-choices { display: grid; gap: 8px; }
.pt-choice { width: 100%; text-align: left; padding: 12px 14px; border: 1px solid var(--pt-line); border-radius: 8px; background: var(--pt-card); color: var(--pt-text); font: inherit; }
.pt-choice[aria-pressed='true'] { background: var(--pt-raised); border-color: var(--pt-tone-2); }
.pt-chat { display: flex; flex-direction: column; gap: 12px; }
.pt-bubble { align-self: flex-start; max-width: 80%; overflow-wrap: anywhere; }
.pt-bubble--user { align-self: flex-end; background: var(--pt-raised); }
.pt-bubble .pt-pinyin { font-size: 18px; }
.pt-message-audio { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.pt-history-row { width: 100%; text-align: left; }
.pt-history-meta { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; color: var(--pt-muted); font-size: 12px; margin-bottom: 13px; }
.pt-settings-row { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 13px 0; border-top: 1px solid var(--pt-line); }
.pt-footer { display: flex; flex-wrap: wrap; gap: 17px; padding-top: 18px; margin-top: 32px; border-top: 1px solid var(--pt-line); }
@media (max-width: 800px) { .pt-sidebar { width: 155px; } .pt-main { padding: 23px; } .pt-phrase-grid { grid-template-columns: 1fr; } }
@media (max-width: 560px) {
  .pt-shell { display: block; }
  .pt-sidebar { width: auto; padding: 16px 14px 12px; gap: 12px; border-right: 0; border-bottom: 1px solid var(--pt-line); }
  .pt-nav { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px 8px; }
  .pt-nav-link { min-height: 48px; padding: 8px 10px; }
  .pt-nav-link[aria-current='page'] { box-shadow: inset 0 -2px var(--pt-tone-2); }
  .pt-nav-icon { display: none; }
  .pt-nav-entry .pt-flag { width: 44px; height: 48px; }
  .pt-main { padding: 20px 18px 36px; }
  .pt-content { margin-top: 28px; }
  .pt-title { align-items: flex-start; flex-wrap: wrap; gap: 12px; margin-bottom: 18px; }
  .pt-title h1 { font-size: 25px; }
  .pt-card { padding: 18px; }
  .pt-button { min-height: 44px; }
  .pt-flag { width: 32px; height: 36px; }
  .pt-play { width: 44px; height: 44px; }
  .pt-play--large { width: 66px; height: 66px; }
  .pt-grid { grid-template-columns: 1fr; }
  .pt-tile { min-height: 108px; }
  .pt-row { flex-wrap: wrap; }
  .pt-row > .pt-search { flex: 1 1 100%; font-size: 16px; }
  .pt-phrase { flex-wrap: wrap; }
  .pt-bubble { max-width: 94%; }
  .pt-choice { min-height: 48px; }
}
@media (max-width: 360px) { .pt-main { padding-inline: 14px; } .pt-sidebar { padding-inline: 10px; } }
```

## Reusable React/Next.js patterns

Examples are visual patterns, not replacements for your application. Connect the **existing** props and handlers. Reuse the project's icon library (e.g. `lucide-react` if installed) or existing icons; do not add a dependency just to match the demo. The examples below assume the icon components are already imported from the app. Keep server/client component boundaries compatible with existing Next.js code.

### Pinyin + English, action + separate flag

```tsx
// Use existing tone-colored content for pinyin, not a new automatic tone parser.
function Pair({ pinyin, english }: { pinyin: React.ReactNode; english: React.ReactNode }) {
  return <span className="pt-pair">
    <span className="pt-pinyin">{pinyin}</span>
    <span className="pt-english">{english}</span>
  </span>;
}

// onAction and onReport are the existing production handlers.
function ReportableAction({ pinyin, english, onAction, onReport, primary = false, small = false }: {
  pinyin: React.ReactNode; english: string; onAction: () => void; onReport: () => void;
  primary?: boolean; small?: boolean;
}) {
  return <span className="pt-action-group">
    <button type="button" onClick={onAction} className={`pt-button ${primary ? 'pt-button--primary' : ''} ${small ? 'pt-button--small' : ''}`}>
      <Pair pinyin={pinyin} english={english} />
    </button>
    <button type="button" className="pt-flag" onClick={onReport} aria-label={`Report an issue with ${english}`}>
      <Flag aria-hidden="true" />
    </button>
  </span>;
}
```

The report button is a sibling of the action button. Never put a button inside a button. For a reportable heading, render the heading's text and flag as siblings in a flex wrapper; do not place the flag inside a navigation link or other interactive element.

### Navigation and common page frame

```tsx
<div className="pt">
  <div className="pt-shell">
    <aside className="pt-sidebar">
      {/* Existing PinyinTalk brand */}
      <nav className="pt-nav" aria-label="Main navigation">
        {items.map((item) => <div className="pt-nav-entry" key={item.id}>
          {/* Use the existing Next.js Link or existing navigation handler. */}
          <Link href={item.href} className="pt-nav-link" aria-current={item.isCurrent ? 'page' : undefined}>
            <span className="pt-nav-icon" aria-hidden="true">{item.icon}</span>
            <Pair pinyin={item.pinyin} english={item.english} />
          </Link>
          <button type="button" className="pt-flag" onClick={item.onReport} aria-label={`Report an issue with ${item.english}`}><Flag aria-hidden="true" /></button>
        </div>)}
      </nav>
    </aside>
    <main className="pt-main">
      <div className="pt-topbar">{/* Existing theme, install and help controls */}</div>
      <div className="pt-content">{/* Existing current page */}</div>
      <footer className="pt-footer">{/* Existing footer links and report controls */}</footer>
    </main>
  </div>
</div>
```

Keep the existing navigation destinations, labels, icons, and their links. Six visible destinations in the prototype are Home, Learn, Talk with Mei, Community, History, and Me/settings. The prototype has sample data and does not define your production route names.

## Screen-by-screen structure

### 1. Home

Inside `.pt-content`, put the bilingual greeting in `.pt-title`; beneath it use a `.pt-body.pt-stack` with the existing due-today count and text in a `.pt-card`. Count and label sit side-by-side with roughly 16–22px gap. A subtle 1px separator precedes a left-aligned `.pt-actions` row for existing **Start review** and **My phrases** controls. Each flag follows its related button, outside the button border. Keep all real home sections that were not in the prototype.

### 2. Learn, My phrases, Review, and Listening

- **Learn:** `.pt-body.pt-grid` of compact `.pt-card.pt-tile` items. Each has a bilingual title, bilingual description, and a small arrow aligned at the end. Two columns desktop, one mobile. Tiles remain existing links/buttons with their existing destination.
- **My phrases:** title and Add action on the same row where space permits. The search field and compact tone-keyboard action form a row; the search occupies available width. On mobile the search wraps to its own full-width row. Phrase cards use the grid (one column at 800px and below). Each item has its existing play button, pinyin and English, edit/delete controls and flag controls, plus an optional hint. Wrap controls to a new row when necessary; do not discard existing phrase metadata, audio, or actions.
- **Review:** place progress and its thin 5px progress track above a centered `.pt-card.pt-player`, a prominent 66px play button, bilingual instruction, and the existing compact speed control. Render the choices in `.pt-choices`, each full-width `.pt-choice`; preserve answer logic, correctness, feedback, and next controls.
- **Listening drills:** use a `.pt-stack` of a compact audio-controls card, question cards, answer choices, submit action, feedback and transcript. Preserve slow/normal playback, transcripts, question state, and all other existing controls.

### 3. Talk with Mei

The three mode controls stay **left-aligned**, at natural content width, in this order: Talk, Type, New conversation. They wrap rather than being stretched into three oversized blocks. Show the current mode using the existing active state. Each has its own small sibling report flag. Keep message quota and any other existing controls.

```tsx
<div className="pt-body pt-stack">
  <div className="pt-actions">
    <ReportableAction pinyin={labels.talk.pinyin} english={labels.talk.english} onAction={onTalk} onReport={reportTalk} primary={mode === 'talk'} />
    <ReportableAction pinyin={labels.type.pinyin} english={labels.type.english} onAction={onType} onReport={reportType} primary={mode === 'type'} />
    <ReportableAction pinyin={labels.newConversation.pinyin} english={labels.newConversation.english} onAction={onNewConversation} onReport={reportNewConversation} />
  </div>
  {/* Existing message quota and status */}
  <div className="pt-chat">
    {messages.map((message) => <article key={message.id} className={`pt-card pt-bubble ${message.isUser ? 'pt-bubble--user' : ''}`}>
      {/* Existing speaker label, content, translations and report flags */}
      <Pair pinyin={message.renderedPinyin} english={message.english} />
      {message.hasPlayableAudio && <div className="pt-message-audio">
        {/* Use the existing working player/component and existing audio source, not demo state. */}
        {message.existingAudioPlayer}
        {/* Keep any existing normal/slow playback controls and report flags here. */}
      </div>}
    </article>)}
  </div>
  {/* Existing talk microphone, type input, send and all error/status controls */}
</div>
```

The message shape above is illustrative: map the actual data and components rather than creating `existingAudioPlayer` or changing your data model. The user's messages align right; Mei's align left. Bubble width is at most 80% desktop or 94% mobile. Keep long pinyin and translations wrapped and readable. Audio belongs to **each playable message**, not only the input area. Do not remove text-to-speech or recorded audio when there is no visible player in the prototype.

### 4. Community — approved reference

Use `community.html` in this folder as the authoritative visual reference; it is the first community design the owner specifically approved. Its sample content illustrates the design and is not production data. The community tab in `index.html` now follows the original community layout; where details differ, follow `community.html`. The other screen concepts in `index.html` and the landing concept in `landing.html` have been made more compact to match it. Apply their compact spacing without removing existing content or features: roughly 16px card padding, 10px vertical gaps, 44px minimum action height, and content-sized controls, with flexible layouts and readable type. Keep mobile actions at least 44px high, and do not shrink or clip content to fit a fixed height.

- Use the compact shell: max width 1280px, 192px sidebar, main padding 25px 36px, 15px body text, 20px card padding, 12px card radius and approximately 14px vertical gap between feed items. Prefer flexible layouts over fixed card heights, so long text wraps without clipping.
- Place the bilingual Community heading and Ask a question action above a **horizontal tab bar** in this order: Discussion, Learners, Messages, Learning groups, Apply to teach. The selected tab has a thin green underline. Keep the tabs' real routes/handlers and any additional existing destinations; never replace working navigation with decorative labels.
- Under the tabs, use a flexible main feed and a narrow 220px right rail, separated by a 22px gap on desktop. The feed begins with the Ask the community composer. Stack the heading and guidance, the expanding question editor, category chips, then the bottom action row. Put Beginner, Tones and Travel categories on the left below the editor; put Tone keyboard and Record voice note on the left of the final row, with Post on its own at the right. Preserve every existing category and control; these names are examples, not a replacement for real data.
- Below the composer, show Recent questions and individually bordered post cards. Each contains author and learner level, pinyin and English text, the real reply/voice-note controls and teacher-reply status when applicable. The reference example is `Nǐ hǎo ma?` / `How are you?`, with replies, listening and waiting for a teacher reply. Do not seed these sample posts into production or present an audio link without actual audio.
- The right rail shows compact New here? and tone-reminder cards where equivalent content is appropriate. Never hide essential existing content. On narrow screens stack the content or provide horizontal scrolling for the tabs; let chips and actions wrap and keep Post distinct. Keep usable touch targets and all text readable rather than scaling the whole page down.
- Keep existing input state, posting, validation, category selection, keyboard, recording, audio playback, replies, teacher status, loading/error states, accessibility and reporting. The HTML concept is a visual reference, not a working production form. Report buttons must remain separate accessible controls with their actual context.

### 5. History

Render entries as stacked, full-width `.pt-card.pt-history-row` items. Put date and message count on opposite sides in `.pt-history-meta`; show the pinyin and English preview below. On small screens allow metadata to wrap. Preserve opening a conversation, existing audio playback, deletion, continuation, and confirmation flows. Conversation details use the same `.pt-chat` and `.pt-bubble` layout as Mei.

### 6. Me / Settings

Group account/profile picture, preferences, community role, and existing account/help actions into separate `.pt-card` sections in a `.pt-stack`. `.pt-settings-row` aligns the bilingual label on the left and the existing switch/control on the right, with a subtle top border. Keep existing labels, toggles, save behavior, permissions, profile upload, sign-out, and all other settings. Do not make a visual switch that fails to update the real setting.

### 7. Landing page — revised design based on the real site

**This section supersedes the earlier generic landing-page concept.** It reflects the revised design that was shown after inspecting `pinyintalk.vercel.app`. Preserve the live page's actual wording, full story, greeting, links and report functionality. Do not replace its story with generic marketing copy. Preserve all content or controls added to production since this snapshot, even if not listed here.

**Desktop composition:** 1120px centered container; compact PinyinTalk wordmark and existing sign-in/get-started actions in the header; a two-column hero with the original greeting, title, description and actions on the left and an illustrative Mei conversation on the right. Below are three compact feature cards, then the complete story in a two-column section, then the original two pinyin/English closing statements and get-started action. Keep the footer's existing bilingual links. On screens 760px and below, stack the hero, features, story and closing area; use 18px gutters. Keep all controls accessible and available.

**Exact source content observed on the live landing page:**

- Greeting: `nǐ hǎo` / `hello`.
- Heading: `Learn Mandarin by voice`.
- Introduction: `Pinyin Talk helps you learn Mandarin with pinyin, tones, and spoken practice that feels like having a patient partner nearby.`
- `Speak Chinese naturally` — `Hear every phrase aloud, listen again, and practise the sounds that matter most: pinyin, tone accuracy, and everyday Mandarin.`
- `Keep the phrases you already know` — `Add the words you know, review them on a schedule, and let Mei bring them back when you need them most so you do not forget them.`
- `Follow the tones` — `Use the tone colours, see each syllable clearly, and practise the four Mandarin tones as part of your daily speaking routine.`
- **Our story**, paragraph 1: `Pinyin Talk began as a tool for one person learning Mandarin on his own. I wanted a place to keep the Chinese I already knew, hear it spoken back to me, and remember it before it slipped away.`
- Paragraph 2: `I made it for myself, and I kept it simple: listen, speak, review, and come back often. nǐ hǎo is not just a greeting here, it is part of the everyday rhythm of learning.` Preserve the existing report control associated with `nǐ hǎo`.
- Paragraph 3: `It is not built to compete with big apps. It is a quiet partner for people who study alone and want a patient place to practise, remember, and keep going.`
- Closing: `Bǎ nǐ huì de Zhōng wén jì láo` / `Keep the Mandarin you know` and `Tīng yī tīng, shuō yī shuō, hé Mei liáo tiān` / `Hear it, say it, chat with Mei`.
- Keep the existing route destinations: Get started `/signup`; I already have an account `/signin`; Tone guide `/tone-guide`; About `/about`; Privacy policy `/legal/privacy`; Terms of use `/legal/terms`; Community rules `/legal/community-rules`; Cookie notice `/legal/cookies`. Use the app's existing `Link` components and route configuration, not absolute production URLs.

**Sample card:** The revised concept uses the real landing-page phrases `nǐ hǎo` / `hello` and `Bǎ nǐ huì de Zhōng wén jì láo` / `Keep the Mandarin you know` in a compact two-bubble visual. A `Mei` heading and Talk/Type labels give it context. This is a design illustration, not an actual conversation. In the design concept the play and flag marks are nonfunctional; **do not ship fake audio or report controls**. Connect existing real playback/report handlers if you choose to make these interactive, or render the illustrative marks as noninteractive, clearly labelled examples. Do not add a false user conversation or claim audio playback works. Production reporting controls must remain working separate buttons, outside any links or buttons, with the correct context and accessible names.

**Landing-specific CSS** (use alongside the scoped `.pt` tokens and shared controls above; adapt class names to the current Next.js code):

```css
.pt-landing { background: #11171d; color: #f1f5f5; font: 15px/1.55 system-ui, -apple-system, sans-serif; }
.pt-landing-wrap { max-width: 1120px; margin-inline: auto; padding-inline: 28px; }
.pt-landing-nav { display: flex; justify-content: space-between; align-items: center; gap: 18px; padding-block: 18px; border-bottom: 1px solid #3c4a55; }
.pt-landing-brand { font-size: 20px; font-weight: 800; letter-spacing: -.04em; }
.pt-landing-brand-accent { color: #81dfa9; }
.pt-landing-nav-actions { display: flex; align-items: center; gap: 20px; }
.pt-landing-hero { display: grid; grid-template-columns: 1.08fr .92fr; align-items: center; gap: 64px; padding: 72px 0 74px; }
.pt-landing-hello { display: flex; align-items: center; gap: 10px; margin-bottom: 18px; }
.pt-landing-title { max-width: 580px; margin: 0; font-size: clamp(38px, 5vw, 58px); line-height: 1.12; letter-spacing: -.04em; text-wrap: balance; }
.pt-landing-intro { max-width: 490px; margin: 20px 0 26px; color: #bec9cc; font-size: 17px; line-height: 1.65; }
.pt-landing-buttons { display: flex; align-items: flex-start; flex-wrap: wrap; gap: 8px; }
.pt-landing-preview { background: #1b252e; border: 1px solid #3c4a55; border-radius: 16px; padding: 20px; box-shadow: 0 24px 60px #0003; }
.pt-landing-preview-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding-bottom: 16px; border-bottom: 1px solid #3c4a55; }
.pt-landing-preview-modes { display: flex; gap: 7px; margin: 17px 0; }
.pt-landing-preview-mode { padding: 7px 10px; border: 1px solid #3c4a55; border-radius: 7px; background: #25323b; font-size: 12px; }
.pt-landing-preview-mode.is-active { border-color: #81dfa9; }
.pt-landing-preview-chat { display: flex; flex-direction: column; gap: 10px; }
.pt-landing-preview-bubble { max-width: 88%; padding: 14px; border: 1px solid #3c4a55; border-radius: 10px; background: #25323b; }
.pt-landing-preview-bubble.is-right { align-self: flex-end; }
.pt-landing-preview-caption { margin-top: 14px; color: #bec9cc; font-size: 11px; }
.pt-landing-section { border-top: 1px solid #3c4a55; padding-block: 48px; }
.pt-landing-features { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.pt-landing-feature { padding: 20px; border: 1px solid #3c4a55; border-radius: 12px; background: #1b252e; }
.pt-landing-feature h3 { margin: 0 0 8px; font-size: 16px; line-height: 1.4; }
.pt-landing-feature p { margin: 0; color: #bec9cc; font-size: 14px; line-height: 1.6; }
.pt-landing-story { display: grid; grid-template-columns: .7fr 1.3fr; align-items: start; gap: 50px; }
.pt-landing-story h2 { margin: 0; font-size: 32px; }
.pt-landing-story-body { max-width: 650px; }
.pt-landing-story-body p { margin: 0 0 16px; color: #bec9cc; line-height: 1.75; }
.pt-landing-closing { display: flex; align-items: center; justify-content: space-between; gap: 28px; padding: 28px; border: 1px solid #3c4a55; border-radius: 14px; background: #1b252e; }
.pt-landing-closing-copy { display: flex; flex-direction: column; gap: 14px; }
.pt-landing-footer { padding: 30px 0 38px; }
.pt-landing-footer-links { display: flex; flex-wrap: wrap; gap: 14px 22px; margin-top: 20px; }
@media (max-width: 760px) {
  .pt-landing-wrap { padding-inline: 18px; }
  .pt-landing-nav { padding-block: 14px; }
  .pt-landing-hero { grid-template-columns: 1fr; gap: 32px; padding: 46px 0 50px; }
  .pt-landing-title { font-size: 40px; }
  .pt-landing-intro { font-size: 15px; }
  .pt-landing-features, .pt-landing-story { grid-template-columns: 1fr; }
  .pt-landing-story { gap: 22px; }
  .pt-landing-section { padding-block: 36px; }
  .pt-landing-closing { align-items: flex-start; flex-direction: column; padding: 20px; }
}
@media (max-width: 360px) {
  .pt-landing-wrap { padding-inline: 14px; }
  .pt-landing-title { font-size: 35px; }
}
```

**JSX layout reference:** The names below stand for the **existing application components and data**; they are not a standalone drop-in page. Keep their actual props, handlers, translation/report controls, and rendering logic. Use a CSS module or the scoped styles above rather than copying global selectors into the app.

```tsx
<div className="pt pt-landing">
  <div className="pt-landing-wrap">
    <header className="pt-landing-nav">
      <ExistingBrand />
      <div className="pt-landing-nav-actions"><ExistingSignInLink /><ExistingGetStartedLink /></div>
    </header>
    <main>
      <section className="pt-landing-hero">
        <div>
          <div className="pt-landing-hello"><ExistingGreetingAndReport /></div>
          <h1 className="pt-landing-title">Learn Mandarin<br />by voice</h1>
          <p className="pt-landing-intro">{existingIntroduction}</p>
          <div className="pt-landing-buttons"><ExistingGetStartedLink /><ExistingSignInLink /></div>
          <ExistingToneGuideLink />
        </div>
        <div>
          <div className="pt-landing-preview">
            <div className="pt-landing-preview-head"><ExistingMeiLabel /><span>Example</span></div>
            <IllustrativeTalkTypeLabels />
            <div className="pt-landing-preview-chat"><IllustrativeGreetingBubble /><IllustrativePhraseBubble /></div>
          </div>
          <p className="pt-landing-preview-caption">A visual example using words from the landing page.</p>
        </div>
      </section>
      <section className="pt-landing-section">
        <h2>Learn Mandarin by voice</h2>
        <div className="pt-landing-features">{existingFeatures.map(feature => <ExistingFeatureCard key={feature.id} feature={feature} />)}</div>
      </section>
      <section className="pt-landing-section pt-landing-story">
        <h2>Our story</h2>
        <div className="pt-landing-story-body"><ExistingFullStory /></div>
      </section>
      <section className="pt-landing-closing">
        <div className="pt-landing-closing-copy"><ExistingClosingStatements /></div>
        <ExistingGetStartedLink />
      </section>
    </main>
    <footer className="pt-landing-footer"><ExistingBrand /><ExistingFooterLinks /></footer>
  </div>
</div>
```

The example's page title, CTA placements, and feature card headings are in English because they reproduce the current live landing page. Keep existing pinyin and tone colors wherever present; do not fabricate translations or change the existing copy without approval. The design-only notice in the concept is not production copy and should not be added to the live site.

## Verification before asking to push

1. Compare desktop and mobile against the design; check 320px, 375px, and a laptop width. No overlapping, clipped text, horizontal page overflow, or undersized touch targets.
2. Check all six navigation destinations and the active state; keyboard focus is visible. Reports are separately clickable and still refer to the correct element.
3. Check Talk/Type/New conversation, each existing message's play and slow controls, recording, input, send, and state preservation. Verify audio is actually playable where it was before.
4. Check review, drill, search, phrase actions, community, history and settings against the pre-existing behavior. Preserve loading, empty, error, success and long-text states.
5. Explain precisely which visual files changed and any limitations, then **ask for approval before committing, pushing or deploying**.
