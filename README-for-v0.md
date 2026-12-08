# Pinyin Talk: signed-in app handoff

## 1. Technology note for V0

The real app uses Next.js App Router, TypeScript, Tailwind CSS, NextAuth and Prisma with a Neon Postgres database.

Do not replace Prisma with Drizzle or NextAuth with another sign-in tool. The real database and authentication code stay in this app.

Build each page as a visual React component that receives data as props. Use placeholder data shaped like the Prisma models. V0 should not implement database queries, authentication, server actions or API calls unless they are clearly marked as visual placeholders.

## 2. API routes and server actions

### Phrases and review

**Action: addPhraseAction**

- Path: `app/actions/phrases.ts`
- Does: validates and creates one saved phrase for the signed-in user.
- Input: pinyin, meaning, optional note and optional hidden speech text.
- Output: success or a plain error.
- Called by: phrase forms on onboarding, phrases and Mei suggested-phrase buttons.
- Rules: the user must be signed in, pinyin cannot contain Chinese characters, fields have length limits, and duplicate pinyin for the same user is rejected.

**Action: updatePhraseAction**

- Path: `app/actions/phrases.ts`
- Does: updates one owned phrase.
- Input: phrase ID, pinyin, meaning and optional note.
- Output: success or an error.
- Called by: edit form on `/phrases`.
- Rules: only a phrase owned by the signed-in user can be updated.

**Action: deletePhraseAction**

- Path: `app/actions/phrases.ts`
- Does: deletes one owned phrase.
- Input: phrase ID.
- Output: success or an error.
- Called by: Delete button on `/phrases`.
- Rules: only the signed-in owner can delete it.

**Action: recordAnswerAction**

- Path: `app/actions/phrases.ts`
- Does: records a review answer and schedules the next review.
- Input: phrase ID and whether the answer was correct.
- Output: success or an error.
- Called by: every answer in `/review`.
- Rules: the phrase must belong to the user. Correct answers double the interval up to 30 days; wrong answers reset to one day.

**Action: addLessonPhrasesAction**

- Path: `app/actions/learn.ts`
- Does: adds every vocabulary item in a lesson that the learner does not already have.
- Input: lesson ID.
- Output: success plus the number added, or an error.
- Called by: Add all phrases button in a lesson.
- Rules: the lesson must exist and be active. Existing phrases are skipped.

**Action: submitDrillAction**

- Path: `app/actions/learn.ts`
- Does: scores a listening drill, saves a practice session and answer rows.
- Input: drill ID and one selected answer index for every question.
- Output: score, total, pinyin transcript and per-question results, or an error.
- Called by: Submit answers button in `/learn/drills/[id]`.
- Rules: the drill must exist and the answer count must match the server question count.

### Mei talk and voice

**API: POST /api/mei**

- Path: `app/api/mei/route.ts`
- Does: asks Mei for a typed reply and saves a new or existing conversation turn.
- Input: up to ten recent messages and an optional owned conversation ID.
- Output: Mei pinyin, English, hidden speech text and optional new phrase, plus conversation ID, turn ID and remaining messages.
- Called by: Send in `/mei` type mode.
- Rules: sign-in is required. There is a short request rate limit. The signed-in learner has 30 messages per UTC day. A conversation ID must belong to that learner.

**API: POST /api/voice/listen**

- Path: `app/api/voice/listen/route.ts`
- Does: listens to a WAV recording, returns what Mei heard and her reply, then may save the turn.
- Input: WAV file, recent history, save flag and optional conversation ID.
- Output: heard pinyin and English, Mei reply, tone feedback, remaining messages and optional turn or save failure.
- Called by: Send recording in `/mei` talk mode.
- Rules: sign-in is required. WAV must be correct, under 2 MB and at most about 15 seconds. Daily Mei limit and owned conversation rules apply.

**API: POST /api/voice/speak**

- Path: `app/api/voice/speak/route.ts`
- Does: creates or reads cached Mandarin or English WAV speech.
- Input: text, language and optional conversation turn ID.
- Output: WAV audio or an unavailable or quota error.
- Called by: Play and slow-play controls across lessons, drills, reviews and Mei.
- Rules: sign-in is required. Text is limited to 300 characters. Requests are rate limited. Turn-owned clips must belong to the signed-in learner.

**API: POST /api/voice/reply**

- Path: `app/api/voice/reply/route.ts`
- Does: returns an Mei text reply for a voice test conversation.
- Input: recent messages and no database conversation ID.
- Output: Mei pinyin, English and hidden speech text.
- Called by: `/test-voice`.
- Rules: sign-in is required for this test route.

**API: POST /api/ai/test**

- Path: `app/api/ai/test/route.ts`
- Does: sends a fixed test prompt to Mei and returns plain text.
- Input: no request body fields.
- Output: an Mei reply or an AI error.
- Called by: Run button on `/test-ai`.
- Rules: sign-in is not enforced inside this route. It uses the server AI model and may return a provider error.

**API: GET /api/files/[turnId]/[kind]**

- Path: `app/api/files/[turnId]/[kind]/route.ts`
- Does: serves saved learner, Mandarin or English audio for one conversation turn.
- Input: turn ID and learner, zh or en kind.
- Output: WAV with range support.
- Called by: saved conversation replay in `/history/[id]`.
- Rules: only the conversation owner can fetch the turn. Missing audio returns not found.

**Action: deleteConversationAction**

- Path: `app/actions/conversations.ts`
- Does: deletes a saved conversation and all its saved recording files.
- Input: conversation ID.
- Output: success or an error.
- Called by: Delete conversation button in `/history/[id]`.
- Rules: only the owner can delete it.

**Action: deleteTurnAction**

- Path: `app/actions/conversations.ts`
- Does: deletes one saved Mei turn and its audio.
- Input: turn ID.
- Output: success, plus whether the empty conversation was also deleted.
- Called by: delete control beside a turn in `/history/[id]`.
- Rules: only the owner can delete the turn. A conversation is removed when its last turn is deleted.

### Community questions and replies

**Action: postQuestionAction**

- Path: `app/actions/community.ts`
- Does: creates a text community question.
- Input: question text, level and optional group ID.
- Output: success or an error.
- Called by: Post button in `AskQuestion` on the community feed or group page.
- Rules: group posts require membership. Signed-in users can create ten community posts per UTC day.

**API: POST /api/community/questions**

- Path: `app/api/community/questions/route.ts`
- Does: creates a community question and uploads a short voice note.
- Input: text, meaning, level, optional group ID and WAV audio.
- Output: success and question ID, or an error.
- Called by: Post button in `AskQuestion` when a voice note is present.
- Rules: sign-in and group membership are required. It uses the same ten-post daily limit. Invalid or oversized audio is rejected.

**API: POST /api/community/questions/[questionId]/responses**

- Path: `app/api/community/questions/[questionId]/responses/route.ts`
- Does: adds a teacher reply to a community question and marks the question answered.
- Input: English reply, optional pinyin example and optional WAV voice note.
- Output: success and response ID, or an error.
- Called by: Post reply in the teacher reply form.
- Rules: signed-in user must have teacher role. For group posts, the teacher must be a member.

**API: GET /api/community/audio/[kind]/[id]**

- Path: `app/api/community/audio/[kind]/[id]/route.ts`
- Does: serves a community question or teacher-reply voice note.
- Input: kind is question or response and content ID.
- Output: WAV audio with range support.
- Called by: voice playback on community posts and public profiles.
- Rules: sign-in is required. Group audio requires group membership.

**Action: submitCommunityVoiceFeedbackAction**

- Path: `app/actions/community-feedback.ts`
- Does: saves one learner rating and optional note on another person's community voice recording.
- Input: question ID, rating and optional comment.
- Output: success or an error.
- Called by: Voice feedback buttons on a community post.
- Rules: a user cannot rate their own recording. Group recordings require membership. One rating per user per recording is allowed.

### Groups

**Action: createCommunityGroupAction**

- Path: `app/actions/community-groups.ts`
- Does: creates a learning group owned by the current user.
- Input: name and description.
- Output: success and group ID, or an error.
- Called by: create-group form on `/community/groups`.
- Rules: only approved teachers can create a group.

**Action: joinCommunityGroupAction**

- Path: `app/actions/community-groups.ts`
- Does: joins or ensures membership in a group.
- Input: group ID.
- Output: success or an error.
- Called by: Join button on group list and group detail pages.
- Rules: the group must exist. Rejoining an existing membership is safe.

### Follow, invitations and messages

**Action: toggleFollowAction**

- Path: `app/actions/social.ts`
- Does: follows or unfollows another learner.
- Input: target user ID.
- Output: success plus following state, or an error.
- Called by: Follow buttons on people, profiles and private threads.
- Rules: users cannot follow themselves or use this while blocked.

**Action: inviteToPrivateChatAction**

- Path: `app/actions/social.ts`
- Does: creates a pending private-chat invitation.
- Input: recipient ID and invitation message.
- Output: success or an error.
- Called by: Send invite in the chat invitation form.
- Rules: users must follow the recipient and the recipient must accept invitations. Neither user may be blocked. Existing accepted or pending invitations are rejected. A learner can send five invitations per UTC day.

**Action: respondToPrivateChatInviteAction**

- Path: `app/actions/social.ts`
- Does: accepts or declines a pending invitation.
- Input: invitation ID and accept boolean.
- Output: success or an error.
- Called by: Accept or Decline in `/community/inbox`.
- Rules: only the recipient can respond. Accepting creates a greeting message if no block exists.

**Action: togglePrivateChatSettingsAction**

- Path: `app/actions/social.ts`
- Does: enables or disables incoming private-chat invitations.
- Input: enabled boolean.
- Output: success or an error.
- Called by: invitation switch in `/me` or `/community/inbox`.
- Rules: only the signed-in account can change it.

**Action: sendMessageAction**

- Path: `app/actions/social.ts`
- Does: sends a text private message.
- Input: recipient ID and text.
- Output: success or an error.
- Called by: Send in `/community/messages/[userId]`.
- Rules: text may not contain Chinese characters. The invitation must be accepted and neither user may be blocked.

**Action: blockUserAction**

- Path: `app/actions/social.ts`
- Does: creates a block for another user.
- Input: target user ID.
- Output: success or an error.
- Called by: Block button in a private thread.
- Rules: users cannot block themselves.

**Action: reportPrivateThreadAction**

- Path: `app/actions/social.ts`
- Does: creates a private-chat abuse report against a user.
- Input: target user ID and note.
- Output: success or an error.
- Called by: Report form in `/community/messages/[userId]`.
- Rules: the note is required and limited to 500 characters.

**API: GET /api/community/messages/[messageId]/audio**

- Path: `app/api/community/messages/[messageId]/audio/route.ts`
- Does: serves private message voice audio.
- Input: message ID.
- Output: WAV with range support.
- Called by: Audio player in private threads.
- Rules: only sender or recipient can fetch it. No block or accepted invitation means not found.

### Profile and settings

**API: POST /api/profile/image**

- Path: `app/api/profile/image/route.ts`
- Does: validates and processes a profile picture, uploads it publicly and updates the user.
- Input: JPG, PNG or WebP file under 2 MB.
- Output: public image URL or an error.
- Called by: Choose picture and Upload in `/me`.
- Rules: sign-in is required. IP upload rate limit applies. Images are resized to 512 pixels and stored as WebP.

**Action: setEnglishAfterAction**

- Path: `app/actions/settings.ts`
- Does: saves whether English appears after Chinese pinyin in Mei chat.
- Input: enabled boolean.
- Output: success or an error.
- Called by: English after Chinese switch on `/me`.
- Rules: only the signed-in account can change it.

**Action: updateCommunityProfileAction**

- Path: `app/actions/community-roles.ts`
- Does: updates the learner role and native-speaker field.
- Input: beginner, learner or advanced role and native-speaker boolean.
- Output: success or an error.
- Called by: Save in the community profile card on `/me`.
- Rules: teacher accounts keep their teacher role. Native-speaker status can still change.

**Action: updatePublicProfileContentAction**

- Path: `app/actions/community-profile.ts`
- Does: edits an owned community question or teacher reply.
- Input: content type, content ID, text and optional meaning.
- Output: success or an error.
- Called by: Edit in the public profile three dots menu.
- Rules: Chinese characters are rejected. Question and reply character limits apply. Only the owner can edit.

**Action: deletePublicProfileContentAction**

- Path: `app/actions/community-profile.ts`
- Does: deletes an owned question or teacher reply and attempts to remove attached audio.
- Input: content type and content ID.
- Output: success, or success plus an audio cleanup warning.
- Called by: Delete in the public profile three dots menu.
- Rules: only the owner can delete. Deleting a question can remove its replies and voice files.

### Mistakes, post reports and admin

**Action: submitMistakeReport**

- Path: `app/actions/mistake-reports.ts`
- Does: records a word or label correction report.
- Input: exact text, page path, note and target type, target ID and optional owner ID.
- Output: success or a pinyin and English error pair.
- Called by: shared tiny flag popup everywhere in the app.
- Rules: sign-in is required. Target text must still exist. Ten reports per user per UTC day are allowed. `app_label` goes to admin; `post_owner` goes to the owner inbox.

**Action: updateMistakeReportStatus**

- Path: `app/actions/mistake-reports.ts`
- Does: marks an app-label mistake report fixed or rejected.
- Input: report ID and status.
- Output: success or an error.
- Called by: review buttons in `/admin/reports`.
- Rules: only the admin account may review open app-label reports.

**Action: reportCommunityQuestionAction**

- Path: `app/actions/community-feedback.ts`
- Does: records one report about a community question or teacher reply.
- Input: question ID or response ID and optional note.
- Output: success or an error.
- Called by: Report this post in the public profile or community post menu.
- Rules: owners cannot report their own content. Ten reports per signer per UTC day are allowed. One report per post per signer is allowed.

**Action: reviewCommunityReportAction**

- Path: `app/actions/community-feedback.ts`
- Does: marks a community abuse report fixed or rejected.
- Input: report ID and status.
- Output: success or an error.
- Called by: review buttons in `/admin/community-reports`.
- Rules: only the admin account may review open reports.

**Action: applyForTeacherAction**

- Path: `app/actions/community-roles.ts`
- Does: submits a teacher application.
- Input: 20 to 1,000 characters of experience or a reason.
- Output: success or an error.
- Called by: submit button on `/community/teacher-application`.
- Rules: teacher accounts and accounts with an active or approved application cannot submit another one.

**Action: reviewTeacherApplicationAction**

- Path: `app/actions/community-roles.ts`
- Does: approves or rejects a pending teacher application.
- Input: application ID and status.
- Output: success or an error.
- Called by: approve or reject buttons in `/admin/teachers`.
- Rules: only the admin account may review it. Approval changes the applicant role to teacher.

## 3. Signed-in pages

### Onboarding

- Route and file: `/onboarding`, `app/onboarding/page.tsx`.
- Who can see it: signed-in learners after sign-up or from empty phrases.
- What it shows: onboarding heading, add-phrase form and starter phrase cards.
- Controls: typing pinyin and meaning adds a phrase through `addPhraseAction`; starter cards call the same action; Continue or Skip goes to `/dashboard`.
- Empty state: Skip is shown when no phrase exists. Existing phrases show Continue.

### Dashboard

- Route and file: `/dashboard`, `app/(app)/dashboard/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: greeting, due review count and two practice shortcuts.
- Controls: empty phrases lead to `/onboarding`; Start review goes to `/review`; My phrases goes to `/phrases`.
- Empty state: no saved phrases shows a call to add the first phrase.

### Learn

- Route and file: `/learn`, `app/(app)/learn/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: lesson, listening drill, review and saved phrase cards.
- Controls: cards navigate to `/learn/lessons`, `/learn/drills`, `/review` and `/phrases`.

### Lessons

- Route and file: `/learn/lessons`, `app/(app)/learn/lessons/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: active lesson catalogue.
- Controls: a lesson card opens `/learn/lessons/[id]`.
- Empty state: an English and pinyin no-lessons message appears.

### Lesson detail

- Route and file: `/learn/lessons/[id]`, `app/(app)/learn/lessons/[id]/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: back link, title, description, objectives, vocabulary and related drills.
- Controls: back goes to lesson catalogue. Play speaks vocabulary. Add all calls `addLessonPhrasesAction`. Related drill cards open their detail page.
- Error state: inactive or missing lesson shows not found.

### Listening drills

- Route and file: `/learn/drills`, `app/(app)/learn/drills/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: listening drill cards.
- Controls: each card opens `/learn/drills/[id]`.

### Listening drill detail

- Route and file: `/learn/drills/[id]`, `app/(app)/learn/drills/[id]/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: drill title, player, multiple-choice questions and submit control.
- Controls: Play and Slow play call `/api/voice/speak`. Answer buttons select a choice. Submit calls `submitDrillAction`. Correct and wrong choices appear after submission.
- Loading and error states: submit pending disables submission; server errors appear above the result.

### Saved phrases

- Route and file: `/phrases`, `app/(app)/phrases/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: add disclosure, search field and saved phrase cards.
- Controls: add saves by `addPhraseAction`; search filters locally; Play calls voice playback; Edit updates by `updatePhraseAction`; Delete calls `deletePhraseAction` after browser confirmation.
- Empty and error states: no phrases links to onboarding. No search match shows no-match text. Actions show inline errors.

### Review

- Route and file: `/review`, `app/(app)/review/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: due phrase quiz or empty or completed session.
- Controls: Play, normal and slow speed speak the phrase. Meaning choices call `recordAnswerAction` immediately. Next advances. Practise again reloads; Done goes to `/dashboard`.
- Empty state: no phrases links to onboarding. No due phrases offers Mei chat. Wrong items return once in the current queue.

### Mei

- Route and file: `/mei`, `app/(app)/mei/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: Talk and Type tabs, remaining count, new chat, conversation and sticky composer or microphone control.
- Controls: tabs open query forms for talk or type mode. New chat removes the conversation ID. Text Send calls `/api/mei`. Voice Record and Send call `/api/voice/listen`. Play and Slow call `/api/voice/speak`. Help toggles; add phrase calls `addPhraseAction`; delete uses history actions only.
- Loading and error states: thinking indicators, remaining count, network or AI errors, microphone blocked or failed, voice fallback and save-failed state.

### History

- Route and file: `/history`, `app/(app)/history/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: newest saved conversations with date, first heard phrase and turn count.
- Controls: a card opens `/history/[id]`. Empty history links to `/mei`.
- Loading and error states: detail loading and timeout or load error components exist.

### History detail

- Route and file: `/history/[id]`, `app/(app)/history/[id]/page.tsx`.
- Who can see it: only the learner who owns the conversation.
- What it shows: back link, date, saved turns and replay controls.
- Controls: Continue opens `/mei?c=[id]`. Delete conversation calls `deleteConversationAction`. Delete turn calls `deleteTurnAction`. Playback calls saved audio API routes.
- Error state: another learner's conversation is not found. A load timeout shows retry-oriented copy.

### Me

- Route and file: `/me`, `app/(app)/me/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: account card, profile picture, theme switch, English setting, community profile, invitation switch, app links and sign out.
- Controls: profile image calls `/api/profile/image`; English switch calls `setEnglishAfterAction`; community profile calls `updateCommunityProfileAction`; invitation switch calls `togglePrivateChatSettingsAction`; About goes to `/about`; Sign out uses the auth sign-out action. Admin users also get three admin links.
- Error state: upload, save and network errors appear inline.

### Public profile

- Route and file: `/people/[id]`, `app/(app)/people/[id]/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: back link, avatar, name, role, level, post/follower/following stats, about fields, teacher summary and Posts, Voice and Learning groups tabs.
- Controls: follower details expand. Chat privately calls the invitation form. Follow calls `toggleFollowAction`. Tabs switch with mouse or arrows. Post menu edits or deletes for the owner and reports for a visitor. Voice playback uses community audio routes. Group cards open group detail.
- Visitor and owner state: Chat and Follow are hidden for the owner's own profile. Owner menus offer edit and delete. Visitor menus offer report.
- Empty and error states: no posts, no voice posts, no groups and missing profile states exist.

### Community feed

- Route and file: `/community`, `app/(app)/community/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: community shortcuts, pending invitation count, role, question form and latest posts.
- Controls: People, Messages, Inbox, Groups and Teacher application navigate. Ask posts text by `postQuestionAction` or voice through `/api/community/questions`. Voice feedback calls `submitCommunityVoiceFeedbackAction`. Teacher reply calls `/api/community/questions/[questionId]/responses`. Post menu reports or edits content.
- Empty state: no questions shows a first-post prompt.

### Community people

- Route and file: `/community/people`, `app/(app)/community/people/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: up to fifty other users with avatar, role and connection counts.
- Controls: user name opens profile. Follow calls `toggleFollowAction`. Accepted chat opens thread. Otherwise Chat privately opens `inviteToPrivateChatAction`.
- Empty state: no people message appears.

### Learning groups

- Route and file: `/community/groups`, `app/(app)/community/groups/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: group cards and a create form for teachers.
- Controls: open card goes to group detail. Join calls `joinCommunityGroupAction`. Teacher create calls `createCommunityGroupAction`.
- Empty state: no groups message appears.

### Learning group detail

- Route and file: `/community/groups/[groupId]`, `app/(app)/community/groups/[groupId]/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: group name, description, owner, join state, question form and posts for members.
- Controls: back and join work by link or action. Members can post and teacher reply; non-members see a join prompt.
- Empty and missing states: no posts message for members and not found for missing groups.

### Messages

- Route and file: `/community/messages`, `app/(app)/community/messages/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: accepted private chat threads, role and unread badge.
- Controls: profile name and Message open `/community/messages/[userId]`.
- Empty state: no chats links to People.

### Private message thread

- Route and file: `/community/messages/[userId]`, `app/(app)/community/messages/[userId]/page.tsx`.
- Who can see it: signed-in learner in an accepted chat and with no block.
- What it shows: partner, follow control, block/report controls, safety notice and messages.
- Controls: Follow calls `toggleFollowAction`; Block calls `blockUserAction`; Report calls `reportPrivateThreadAction`; Send calls `sendMessageAction`; saved voice audio calls the private message route.
- States: pending invitation, blocked chat and invitation-not-yet-accepted panels replace the composer. Self or unknown users show not found.

### Inbox

- Route and file: `/community/inbox`, `app/(app)/community/inbox/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: invitation switch, post corrections, pending invitations and accepted chats.
- Controls: switch calls `togglePrivateChatSettingsAction`; View post anchors to a profile post; Accept or Decline calls `respondToPrivateChatInviteAction`; Open chat opens a thread.
- Empty state: each section has a no-items message.

### Teacher application

- Route and file: `/community/teacher-application`, `app/(app)/community/teacher-application/page.tsx`.
- Who can see it: signed-in learners.
- What it shows: application form or current status.
- Controls: submit calls `applyForTeacherAction`; back goes to Community.
- States: pending, approved or rejected status replaces duplicate submission.

### Admin mistake reports

- Route and file: `/admin/reports`, `app/(app)/admin/reports/page.tsx`.
- Who can see it: admin account only.
- What it shows: open app-label mistake reports with reporter, page, exact text and note.
- Controls: Fixed or Rejected calls `updateMistakeReportStatus`.
- Empty and access states: no open reports or not found for non-admin users.

### Admin teacher applications

- Route and file: `/admin/teachers`, `app/(app)/admin/teachers/page.tsx`.
- Who can see it: admin account only.
- What it shows: pending teacher applications.
- Controls: Approve or Reject calls `reviewTeacherApplicationAction`.
- Empty and access states: no pending applications or not found.

### Admin community reports

- Route and file: `/admin/community-reports`, `app/(app)/admin/community-reports/page.tsx`.
- Who can see it: admin account only.
- What it shows: open question and teacher-reply reports with reporter and content.
- Controls: Fixed or Rejected calls `reviewCommunityReportAction`.
- Empty and access states: no open reports or not found.

### Test AI

- Route and file: `/test-ai`, `app/test-ai/page.tsx`.
- Who can see it: anyone unless deployment restricts it.
- What it shows: AI test heading, run button, reply, error and normal or slow sample voice.
- Controls: Run calls `/api/ai/test`; normal and slow buttons call `/api/voice/speak`.
- States: loading, API error, network error and voice fallback.

### Test voice

- Route and file: `/test-voice`, `app/test-voice/page.tsx`.
- Who can see it: anyone unless deployment restricts it.
- What it shows: a standalone voice loop.
- Controls: recording and replay use `/api/voice/listen`, `/api/voice/reply` and `/api/voice/speak`.
- States: recorder and voice fallback states are handled in place.

## 3b. Shared pieces

**Pair component**

`Pair`, `Bi` and `V0Pair` show pinyin above English and support start, centre or end alignment. Pinyin may wrap as a phrase and English appears in a smaller line.

**Tone-coloured pinyin**

First tone is blue, second tone is green, third tone is purple and fourth tone is red. Neutral pinyin is grey.

**Tone keyboard**

The tone keyboard sits below a text field. It toggles with the keyboard button, offers vowel choices and inserts or removes tone-mark characters at the current cursor. It remembers its open or closed preference.

**Tiny flag report popup**

The tiny flag opens one shared mistake-report popup beside app labels or content words. The form records exact text, page path, note and target type. App labels go to the admin mistake list. A learner post or teacher reply goes to the owner in the inbox.

**Three dots post menu**

The three dots menu in the top right of a public-profile post offers Report this post for visitors and Edit or Delete for the owner. The report form sends to the admin community report list.

**Sidebar and navigation**

Desktop uses a left sidebar. Mobile uses bottom navigation. The links are Home, Learn, Mei, Community, History and Me. Community shows a pending private-chat invitation badge.

**Dark mode switch**

The switch stores light or dark preference in browser storage and can follow the system until the user chooses explicitly.

**Popups and panels**

Mistake reports use a modal. Post menus, edit forms and private-chat forms use inline cards or panels. Browser confirmation is used for deleting a saved phrase or conversation.

## 4. Flows

1. Add and review a phrase: open onboarding or Phrases, enter pinyin and meaning or tap a starter, call `addPhraseAction`, open Review, play a phrase and choose an answer, and call `recordAnswerAction` to update the next review date.
2. Talk to Mei: open Mei, choose Talk or Type, record or type, call `/api/voice/listen` or `/api/mei`, read or play the reply and optionally save its suggested phrase.
3. Post a question or voice note: open community or a group, enter text and level, record if needed, then call `postQuestionAction` or `/api/community/questions`.
4. Reply as a teacher: approved teachers open any visible question, enter English and optional pinyin and audio, then call `/api/community/questions/[questionId]/responses`.
5. Follow someone: open People or a public profile and call `toggleFollowAction`; a block prevents the action.
6. Send and accept a private-chat invitation: follow the learner, open Chat privately, enter a message and call `inviteToPrivateChatAction`; the recipient opens Inbox, accepts or declines and the chat becomes available after acceptance.
7. Report a word mistake: tap the tiny flag, enter exact wrong text and a correction or explanation, then call `submitMistakeReport`; app labels go to admin and post words go to the owner.
8. Report a post: open three dots, choose Report this post, enter a note and call `reportCommunityQuestionAction`; admins review it later.
9. Block someone: open a private thread and tap Block, call `blockUserAction`, and the users are blocked from each other's follow, invitation and message flows.
