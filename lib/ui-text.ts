// Every visible label in the app: pinyin with tone marks (shown large) + English meaning (shown small).
// Never put Chinese characters in this file. Characters may exist only as hidden audio data.

export type Label = { py: string; en: string };
const L = (py: string, en: string): Label => ({ py, en });

export const T = {
  // Tabs
  home: L("Zhǔyè", "Home"),
  learn: L("Xuéxí", "Learn"),
  mei: L("Mei", "Talk"),
  community: L("Shèqū", "Community"),
  me: L("Wǒ", "Me"),

  // Actions
  add: L("Tiānjiā", "Add"),
  edit: L("Biānjí", "Edit"),
  delete: L("Shānchú", "Delete"),
  save: L("Bǎocún", "Save"),
  cancel: L("Qǔxiāo", "Cancel"),
  play: L("Bōfàng", "Play"),
  slow: L("Màn", "Slow"),
  normal: L("Zhèngcháng", "Normal"),
  speed: L("Sùdù", "Speed"),
  next: L("Xià yí gè", "Next"),
  done: L("Wánchéng", "Done"),
  send: L("Fāsòng", "Send"),
  post: L("Fābiǎo", "Post"),
  continue: L("Jìxù", "Continue"),
  skip: L("Xiān tiàoguò", "Skip for now"),
  tryAgain: L("Zài shì yí cì", "Try again"),
  hint: L("Tíshì", "Hint"),

  // Account
  signIn: L("Dēnglù", "Sign in"),
  signUp: L("Zhùcè", "Sign up"),
  signOut: L("Tuìchū", "Sign out"),
  email: L("Yóuxiāng", "Email"),
  password: L("Mìmǎ", "Password (8+ characters)"),
  passwordShort: L("Mìmǎ", "Password"),
  name: L("Míngzi", "Name"),
  welcomeBack: L("Huānyíng huílái", "Welcome back"),
  createAccount: L("Chuàngjiàn zhànghào", "Create your account"),
  creating: L("Zhèngzài chuàngjiàn…", "Creating account…"),
  signingIn: L("Zhèngzài dēnglù…", "Signing in…"),
  newHere: L("Dì yí cì lái?", "New here?"),
  haveAccount: L("Yǐjīng yǒu zhànghào?", "Already have an account?"),
  iHaveAccount: L("Wǒ yǒu zhànghào le", "I already have an account"),
  getStarted: L("Kāishǐ ba", "Get started"),
  acceptTerms: L("Wǒ yǐjīng mǎn shíbā suì, bìng tóngyì tiáokuǎn", "I am 18 or older and I accept the terms"),
  privacyPolicy: L("Yǐnsī zhèngcè", "Privacy policy"),
  terms: L("Fúwù tiáokuǎn", "Terms of use"),
  communityRules: L("Shèqū guīzé", "Community rules"),
  cookieNotice: L("Qiǎokè shēngmíng", "Cookie notice"),
  tagline: L("Bǎ nǐ huì de Zhōngwén jì láo", "Keep the Mandarin you know"),
  tagline2: L("Tīng yī tīng, shuō yī shuō, hé Mei liáotiān", "Hear it, say it, chat with Mei"),

  // Home
  startReview: L("Kāishǐ fùxí", "Start review"),
  review: L("Fùxí", "Review"),
  myPhrases: L("Wǒ de duǎnyǔ", "My phrases"),
  emptyPhrases: L("Nǐ hái méiyǒu tiānjiā duǎnyǔ", "You haven't added any phrases yet"),
  tapAddFirst: L("Diǎn zhèlǐ tiānjiā dì yī gè", "Tap here to add your first one"),
  streak: L("Liánxù", "Streak"),

  // Phrases
  phraseInPinyin: L("Pīnyīn duǎnyǔ", "Phrase in pinyin"),
  meaning: L("Yìsi", "Meaning"),
  search: L("Sōusuǒ", "Search"),
  addPhrase: L("Tiānjiā duǎnyǔ", "Add a phrase"),
  quickAdd: L("Kuàisù tiānjiā", "Quick add"),
  noMatch: L("Méiyǒu zhǎodào", "No phrases match your search"),
  onboardingTitle: L("Nǐ yǐjīng huì shuō nǎxiē Zhōngwén duǎnyǔ?", "Which Chinese phrases do you already know?"),
  onboardingHelp: L("Yòng pīnyīn tiānjiā. Pinyin Talk bāng nǐ jìzhù tāmen.", "Add them in pinyin. Pinyin Talk helps you remember them."),

  // Review
  listenPick: L("Tīng yī tīng, xuǎn yìsi", "Listen, then pick the meaning"),
  correct: L("Zhèngquè!", "Correct!"),
  notQuite: L("Bú tài duì", "Not quite"),
  sessionDone: L("Liànxí wánchéng", "Session done"),
  practiseAgain: L("Zàicì liànxí", "Practise again"),
  nothingDue: L("Xiànzài méiyǒu yào fùxí de", "Nothing due right now"),
  comeBack: L("Děng yíhuìr zài lái. Nǐ de duǎnyǔ huì àn jìhuà huílái.", "Come back later. Your phrases return on schedule."),
  noPhrasesYet: L("Hái méiyǒu duǎnyǔ", "No phrases yet"),
  addPhrasesFirst: L("Xiān tiānjiā nǐ huì de duǎnyǔ", "Add the phrases you know first"),
  chatWithMei: L("Gēn Mei liáotiān", "Chat with Mei"),
  noVoice: L("Zhège shǒujī méiyǒu Zhōngwén yǔyīn", "No Mandarin voice on this device. Check your phone's text-to-speech settings."),

  // Mei
  messageMei: L("Gěi Mei fā xiāoxi", "Message Mei"),
  thinking: L("Mei zhèngzài xiǎng", "Mei is thinking"),
  speaking: L("Mei zhèngzài shuōhuà", "Mei is speaking"),
  newPhrase: L("Xīn duǎnyǔ", "New phrase"),
  addToPhrases: L("Tiānjiā dào wǒ de duǎnyǔ", "Add to my phrases"),
  added: L("Yǐ tiānjiā", "Added"),
  helpEnglish: L("Yīngwén bāngzhù", "Help in English"),
  chatIntro: L("Gēn Mei dǎ gè zhāohu ba. Kěyǐ yòng pīnyīn huò Yīngwén.", "Say hi to Mei. Write in pinyin or English."),
  howSayGoodbye: L("Zěnme shuō zàijiàn?", "How do I say goodbye?"),

  // Voice
  tapToTalk: L("Diǎn yíxià shuōhuà", "Tap to talk"),
  youSaid: L("Nǐ shuō", "You said"),
  meiSaid: L("Mei shuō", "Mei said"),
  replay: L("Zài tīng yí biàn", "Replay"),
  replayEnglish: L("Zài tīng Yīngwén", "Replay English"),
  talkToMei: L("Gēn Mei shuōhuà", "Talk to Mei"),
  micBlocked: L(
    "Màikèfēng bèi zǔzhǐ le",
    "The microphone is blocked. To allow it:"
  ),
  micFailed: L("Zhège shǒujī wúfǎ yòng màikèfēng", "Could not use the microphone on this device."),
  voiceFallback: L("Mei de yǔyīn bù kě yòng, xiànzài yòng shǒujī zìdài yǔyīn", "Mei's voice was not available, so your phone's own voice is used. Its tones can be wrong."),
  hearMei: L("Tīng Mei shuō", "Hear Mei"),
  stop: L("Tíngzhǐ", "Stop"),
  sayChooseLanguage: L("Xuǎnzé nǐ yào shuō de yǔyán", "Choose the language you will speak."),
  sayLeaveSaves: L("Líkāi zhège yèmiàn, nǐ shuō de huà dōu huì bǎocún zài Lìshǐ", "Leave this page and everything you said is saved in History."),
  testSayHello: L("Gēn Mei shuō nǐ hǎo", "Say nǐ hǎo to Mei"),
  testTitle: L("Cèshì Mei", "Test Mei"),
  testVoiceHelp: L("Diǎn yíxià, shuō nǐ hǎo, nǐ jiào shénme míngzi, huò nǐ hǎo ma, zài diǎn yíxià tíngzhǐ.", "Tap the mic, say nǐ hǎo, nǐ jiào shénme míngzi or nǐ hǎo ma, then tap again to stop."),

  // Community
  askQuestion: L("Wèn gè wèntí", "Ask a question"),
  noQuestions: L("Hái méiyǒu wèntí", "No questions yet"),
  beFirst: L("Lái wèn dì yī gè ba", "Be the first to ask"),
  teacherReply: L("Lǎoshī huídá", "Teacher reply"),
  waitingTeacher: L("Děngdài lǎoshī huídá", "Waiting for a teacher"),
  level: L("Shuǐpíng", "Level"),
  beginner: L("Chūjí", "Beginner"),
  tones: L("Shēngdiào", "Tones"),
  travel: L("Lǚxíng", "Travel"),

  // Learn hub / Me
  reviewHelp: L("Tīng duǎnyǔ, xuǎn yìsi", "Hear a phrase and pick its meaning"),
  phrasesHelp: L("Kàn, tīng, xiūgǎi nǐ de duǎnyǔ", "See, hear and edit your phrases"),
  settings: L("Shèzhì", "Settings"),
  englishAfter: L("Zhōngwén hòu shuō Yīngwén", "English after Chinese"),
  englishAfterHelp: L("Mei shuō wán Zhōngwén hòu, yòng Yīngwén jiěshì", "After speaking Mandarin, Mei explains in English"),
  on: L("Kāi", "On"),
  off: L("Guān", "Off"),
  account: L("Zhànghào", "Account"),

  // Errors and empty pages
  oops: L("Chū cuò le", "Something went wrong"),
  notFound: L("Zhǎo bú dào zhège yèmiàn", "Page not found"),
  goHome: L("Huí zhǔyè", "Go home"),

  // History and saved conversations
  history: L("Lìshǐ", "History"),
  newConversation: L("Xīn duìhuà", "New conversation"),
  continueConversation: L("Jìxù liáotiān", "Continue this conversation"),
  deleteConversation: L("Shānchú duìhuà", "Delete conversation"),
  deleteMessage: L("Shānchú zhè tiáo", "Delete this message"),
  noConversations: L("Hái méiyǒu duìhuà", "No conversations yet"),
  startTalking: L("Gēn Mei shuō jǐ jù ba", "Say a few words to Mei"),
  you: L("Nǐ", "You"),
  chineseClip: L("Zhōngwén", "Chinese"),
  englishClip: L("Yīngwén", "English"),
  previewTitle: L("Xiān tīng yī tīng", "Listen before sending"),
  reRecord: L("Chóngxīn lùyīn", "Record again"),
  talkMode: L("Shuōhuà", "Talk"),
  typeMode: L("Dǎzì", "Type"),
  noRecording: L("Méiyǒu lùyīn", "No recording"),
  saveFailed: L("Zhè yì huí méi bǎocún chénggōng", "This turn could not be saved"),
  savedPlayback: L("Zhè shì bǎocún de lùyīn, bōfàng bú yòng huāqián", "Saved audio, replaying is free"),

  // Lessons and drills
  lessons: L("Kèchéng", "Lessons"),
  lessonsHelp: L("Àn zhǔtí xuéxí duǎnyǔ", "Learn phrases by theme"),
  drills: L("Tīnglì liànxí", "Listening drills"),
  drillsHelp: L("Tīng yí duàn huà, huídá wèntí", "Listen, then answer questions"),
  addAllPhrases: L("Dōu tiānjiā dào wǒ de duǎnyǔ", "Add all to my phrases"),
  vocabulary: L("Cíhuì", "Vocabulary"),
  objectives: L("Mùbiāo", "Goals"),
  relatedDrills: L("Xiāngguān tīnglì liànxí", "Related listening drills"),
  startListening: L("Kāishǐ tīng", "Start listening"),
  question: L("Wèntí", "Question"),
  submitAnswers: L("Tíjiāo dá'àn", "Submit answers"),
  transcript: L("Yuánwén", "Transcript"),
  noLessons: L("Hái méiyǒu kèchéng", "No lessons yet"),

  // Community: learners and messages
  people: L("Xuéxí huǒbàn", "Learners"),
  messages: L("Sīxìn", "Messages"),
  follow: L("Guānzhù", "Follow"),
  following: L("Yǐ guānzhù", "Following"),
  recentConnections: (count: number): Label => L(`Zuìjìn ${count} gè`, `${count} most recent`),
  message: L("Fā xiāoxi", "Message"),
  noPeople: L("Hái méiyǒu qítā xuéxízhě", "No other learners yet"),
  noMessages: L("Hái méiyǒu sīxìn", "No messages yet"),
  followFirst: L("Xiān guānzhù tā, zài fā xiāoxi", "Follow this learner first to send a message"),
  newBadge: L("Xīn", "New"),
  back: L("Fǎnhuí", "Back"),
} as const;

// Short help lines under headings, on cards and under form boxes. One short sentence each.
// The admin can correct the pinyin in Admin room, Labels.
export const HELP = {
  // Me and Settings
  me: L("Zhè shì nǐ de yèmiàn", "This is your own page."),
  settings: L("Xuǎn yí gè, kàn huò gǎi nǐ de shèzhì", "Choose a card to see or change something."),
  settingsProfile: L("Biérén kàndào de: zhàopiàn, míngzi, jièshào hé shuǐpíng", "What others see: your picture, name, About text and level."),
  settingsTeaching: L("Xuéshēng zhǎo lǎoshī shí kàndào de zīliào", "What learners see in Find a teacher."),
  settingsAccount: L("Nǐ de yóuxiāng hé mìmǎ", "Your email and password."),
  settingsData: L("Kàn, bǎocún huò shānchú nǐ de shùjù", "See, save or delete everything you have here."),
  settingsNotifications: L("Xuǎnzé nǐ xiǎng shōudào de tōngzhī", "Choose what you want to hear about."),
  settingsPeople: L("Shéi kěyǐ kàn nǐ, guānzhù nǐ, zhǎo nǐ liáotiān, hé nǐ lāhēi de rén", "Who can see you, follow you and invite you to chat, and people you blocked."),
  settingsVoice: L("Yào bu yào tīng Yīngwén", "Hear English after the Chinese, or not."),
  settingsHelp: L("Xiě gěi wǒmen, kàn biāozhì de yìsi", "Write to us, and see what the badges mean."),
  settingsAdmin: L("Zhǐyǒu guǎnlǐyuán néng kàndào", "Only the admin sees this."),
  signOut: L("Zhǐ zài zhège shèbèi shàng tuìchū", "This signs you out on this device only."),
  shortcutRequests: L("Shéi xiǎng guānzhù nǐ", "Who wants to follow you."),
  shortcutBlocked: L("Nǐ lāhēi de rén", "People you blocked."),
  shortcutFeedback: L("Gàosu wǒmen nǐ de xiǎngfǎ", "Tell us what you think."),
  // The teacher form
  teacherPhoto: L("Zhèngfāngxíng de zhàopiàn zuì hǎo", "A square picture works best."),
  teacherName: L("Lìrú: Wáng Měilì", "Example: Wáng Měilì"),
  placeOnly: L("Zhǐ xiě guójiā, bú yào xiě zhùzhǐ", "Country only. Never your home address."),
  teacherLanguages: L("Lìrú: Pǔtōnghuà, mǔyǔ", "Example: Mandarin, first language"),
  teacherYears: L("Gāng kāishǐ jiù xiě 0", "Write 0 if you are new."),
  chooseMany: L("Kěyǐ xuǎn hěn duō", "Choose one or more."),
  aboutEverybody: L("Suǒyǒu rén dōu kàndào", "This is for everybody."),
  aboutLearners: L("Gěi xiǎng gēn nǐ xué de rén kàn", "This is for people who want to learn from you."),
  oneName: L("Yào gǎi míngzi, qù “Biānjí zīliào”", "This is your name everywhere. Change it in Edit profile."),
  teacherBio: L("Lìrú: Wǒ de kè hěn màn, hěn qīngsōng", "Example: My lessons are slow and relaxed."),
  lessonLink: L("Nǐ de kèchéng liànjiē, yǐ https kāitóu", "Your lesson link, starting with https"),
  teacherPreviewLater: L("Fāsòng yǐhòu kěyǐ kàn nǐ de zīliào", "You can see your profile after you send this."),
  draftStart: L("Nǐ xiě de huì zìdòng bǎocún", "What you write is saved by itself."),
  draftFailed: L("Cǎogǎo méi bǎocún, qǐng jiǎnchá wǎngluò", "The draft is not saved. Check your internet."),
  feedbackName: L("Kòngzhe jiù yòng nǐ de míngzi", "If you leave it empty, we use your first name."),
  languagesComma: L("Lìrú: Yīngyǔ, Pǔtōnghuà", "Example: English, Mandarin"),
  profileDraft: L("Zhèxiē gǎibiàn hái méi bǎocún", "These changes are not saved yet."),
  draftBack: L("Nǐ shàng cì xiě de hái zài", "We kept what you wrote last time."),
  draftNotPublic: L("Diǎn “Bǎocún”, xuéshēng cái kàndào", "Learners see it only after you tap Save."),
  // Videos
  videoWatchFirst: L("Xiān kàn yí biàn, zài diǎn “Yòng zhège shìpín”", "Watch it first. Then tap Use this video."),
  videoLimit: L("Zuì duō liǎng fēnzhōng, 100 MB, měi tiān sān cì", "Up to 2 minutes and 100 MB, 3 a day."),
  teachingVideoLimit: L("Zuì duō liǎng fēnzhōng, 60 MB", "Up to 2 minutes and 60 MB."),
  videoPrivate: L("Zhǐyǒu guǎnlǐyuán néng kàn", "Only the admin can watch it."),
};

// The one name of the page where a teacher tells learners about their lessons.
export const TEACHING_PROFILE: Label = L("Jiāoxué zīliào", "Teaching profile");

// The one name of the page where everybody changes their picture, name and short text.
export const EDIT_PROFILE: Label = L("Biānjí zīliào", "Edit profile");

export const PROFILE = {
  profile: L("Gèrén zīliào", "Public profile"),
  about: L("Guānyú", "About"),
  posts: L("Tiězi", "Posts"),
  voice: L("Yǔyīn", "Voice"),
  learningGroups: L("Xuéxí xiǎozǔ", "Learning groups"),
  profileTabs: L("Gèrén zīliào", "Profile sections"),
  followers: L("Fěnsī", "Followers"),
  following: L("Yǐ guānzhù", "Following"),
  recentConnections: (count: number): Label => L(`Zuìjìn ${count} gè`, `${count} most recent`),
  memberSince: L("Jiārù shíjiān", "Member since"),
  level: L("Shuǐpíng", "Level"),
  learnedPhrases: L("Yǐ xué duǎnyǔ", "Learned phrases"),
  postDate: L("Fābiǎo shíjiān", "Posted"),
  replies: (count: number): Label => L(`${count} tiáo huífù`, `${count} ${count === 1 ? "reply" : "replies"}`),
  feedback: (count: number): Label => L(`${count} tiáo fǎnkuì`, `${count} ${count === 1 ? "rating" : "ratings"}`),
  ownedGroup: L("Jǔbàn", "Runs"),
  memberGroup: L("Cānjiā", "Member"),
  viewGroup: L("Kàn", "View group"),
  groupTeacher: L("Xiǎozǔ lǎoshī", "Group teacher"),
  teacherReplies: L("Lǎoshī huífù", "Teacher replies"),
  groupsRun: L("Jǔbàn de xiǎozǔ", "Groups run"),
  groupStats: (members: number, posts: number): Label =>
    L(`${members} gè chéngyuán · ${posts} tiězi`, `${members} ${members === 1 ? "member" : "members"} · ${posts} ${posts === 1 ? "post" : "posts"}`),
  reportPost: L("Bàogào tiězi", "Report post"),
  postMenu: L("Tiězi càidān", "Post menu"),
  editPost: L("Biānjí tiězi", "Edit post"),
  deletePost: L("Shānchú tiězi", "Delete post"),
  confirmDeletePost: L("Quèrèn shānchú zhège tiězi? Huífù hé lùyīn yě huì shānchú.", "Delete this post? Its replies and recordings will also be deleted."),
  confirmDeleteReply: L("Quèrèn shānchú zhège huífù?", "Delete this reply? This cannot be undone."),
  postText: L("Tiězi nèiróng", "Post text"),
  postMeaning: L("Yìsi", "Meaning"),
  save: L("Bǎocún", "Save"),
  saving: L("Zhèngzài bǎocún", "Saving…"),
  deleting: L("Zhèngzài shānchú", "Deleting…"),
  reportNote: L("Kě xuǎn: shuōmíng wèntí", "Optional: add a note"),
  sendReport: L("Fāsòng bàogào", "Send report"),
  reportSent: L("Bàogào yǐ fāsòng", "Report sent"),
  sending: L("Zhèngzài fāsòng", "Sending…"),
  noPosts: L("Zhèlǐ hái méiyǒu tiězi", "Nothing here yet"),
  noVoice: L("Zhèlǐ hái méiyǒu yǔyīn", "Nothing here yet"),
  noGroups: L("Zhèlǐ hái méiyǒu xiǎozǔ", "Nothing here yet"),
  otherLevel: L("Qítā", "Other"),
  playVoice: L("Bōfàng lùyīn", "Play recording"),
  profileNotFound: L("Zhǎo bú dào zhège gèrén zīliào", "Profile not found"),
  profileLoadError: L("Gèrén zīliào xiànzài wúfǎ jiāzài", "This profile could not be loaded"),
  backToCommunity: L("Fǎnhuí shèqū", "Back to community"),
  loading: L("Zhèngzài jiāzài gèrén zīliào", "Loading profile"),
  tryAgain: L("Zài shì yí cì", "Try again"),
  openChat: L("Dǎkāi liáotiān", "Open chat"),
  chatPrivately: L("Sīxiàng liáotiān", "Chat privately"),
  pauseVoice: L("Zàntíng lùyīn", "Pause recording"),
  duration: L("Shícháng", "Duration"),
  darkMode: L("Shēnsè mòshì", "Dark mode"),
} as const;

export const PROFILE_LEVELS: Record<string, Label> = {
  beginner: L("Chūjí", "Beginner"),
  intermediate: L("Zhōngjí", "Intermediate"),
  advanced: L("Gāojí", "Advanced"),
};

export const COMMUNITY_LEVEL_LABELS: Record<string, Label> = {
  beginner: L("Gěi chūxuézhě", "For beginners"),
  tones: L("Shēngdiào", "Tones"),
  travel: L("Lǚxíng", "Travel"),
};

export const COMMUNITY_ROLE_LABELS: Record<string, Label> = {
  beginner: L("Chūjí", "Beginner"),
  learner: L("Xuéxí zhě", "Learner"),
  advanced: L("Jìnjí", "Advanced"),
  teacher: L("Lǎoshī", "Teacher"),
  nativeSpeaker: L("Mǔyǔ zhě", "Native speaker"),
};

// Shown when something is not possible because of a block. The server sends the same English words.
export const BLOCKED_NOTICE = L("Nǐmen zhōng yǒu yí gè rén lāhēi le duìfāng, suǒyǐ bù kěyǐ", "One of you has blocked the other, so this is not possible.");
// Shown to a blocked person instead of Follow. The server sends the same English words.
export const FOLLOW_BLOCKED_NOTICE = L("Zhège rén lāhēi le nǐ, suǒyǐ nǐ bù néng guānzhù", "This person has blocked you. You cannot follow.");
export const NO_FOLLOWERS = L("Zhège rén xiànzài bù jiēshòu guānzhù", "This person is not taking followers.");
export const PRIVATE_PROFILE = L("Zhège rén de zīliào shì sīrén de", "This person is private");

// Counts and names are built here so the pinyin and English stay together.
export const hello = (name: string): Label => L(`Nǐ hǎo, ${name}!`, `Hello, ${name}!`);
export const CONFIRM_DELETE_CONVERSATION =
  "Shānchú zhège duìhuà hé suǒyǒu lùyīn? (Delete this conversation and all its recordings?)";
export const CONFIRM_DELETE_MESSAGE = "Shānchú zhè tiáo xiāoxi hé lùyīn? (Delete this message and its recordings?)";
export const postCount = (n: number): Label => L(`${n} gè tiězi`, `${n} ${n === 1 ? "post" : "posts"}`);
export const turnCount = (n: number): Label => L(`${n} tiáo xiāoxi`, `${n} ${n === 1 ? "message" : "messages"}`);
export const drillScore = (n: number, m: number): Label => L(`${n} / ${m} zhèngquè`, `${n} of ${m} correct`);
export const phrasesAdded = (n: number): Label => L(`Yǐ tiānjiā ${n} gè duǎnyǔ`, `${n} phrases added`);
export const followerCounts = (followers: number, following: number): Label =>
  L(`${followers} gè fěnsī · guānzhù ${following} gè rén`, `${followers} followers · following ${following}`);
export const dueToday = (n: number): Label => L(`Jīntiān yǒu ${n} gè duǎnyǔ yào fùxí`, `${n} ${n === 1 ? "phrase" : "phrases"} due today`);
export const messagesLeft = (n: number): Label => L(`Jīntiān hái yǒu ${n} tiáo xiāoxi`, `${n} messages left today`);
export const recording = (s: number): Label => L(`Zhèngzài lùyīn ${s} miǎo`, "Tap again to stop");
export const sessionScore = (right: number, best: number): Label =>
  L(`${right} gè zhèngquè · zuì cháng liánxù ${best}`, `${right} right · best streak ${best}`);
export const progress = (i: number, n: number, streak: number): Label =>
  L(`${i} / ${n} · liánxù ${streak}`, `${i} of ${n} · streak ${streak}`);

// Join and leave a learning group (components/JoinGroupButton.tsx).
export const GROUP = {
  join: L("Jiārù xiǎozǔ", "Join group"),
  joining: L("Zhèngzài jiārù", "Joining…"),
  joined: L("Nǐ yǐ jiārù", "You joined this group"),
  leave: L("Líkāi xiǎozǔ", "Leave group"),
  leaving: L("Zhèngzài líkāi", "Leaving…"),
  leaveAsk: L("Yào líkāi zhège xiǎozǔ ma?", "Leave this group?"),
  leaveHelp: L("Nǐ de tiězi hé huífù hái zài. Zài jiārù cái néng kàn", "Your posts and replies stay in the group. To read the group again, join again."),
  leaveNow: L("Líkāi", "Leave"),
  left: L("Nǐ yǐ líkāi xiǎozǔ", "You left the group"),
  owner: L("Zhè shì nǐ jiàn de xiǎozǔ. Xiǎng guānbì, qǐng wèn guǎnlǐyuán", "You made this group. Ask the admin to close it."),
};

// Answers of Review that could not be sent yet (lib/useKeptAnswers.ts).
export const REVIEW_WAIT = {
  offline: L("Méiyǒu wǎngluò. Nǐ de huídá hái zài, yǒu wǎngluò jiù bǎocún", "No internet. Your answer is kept and will be saved when you are online."),
  problem: L("Hái méi bǎocún. Nǐ de huídá hái zài, wǒmen zài shì", "Not saved yet. Your answer is kept, and we try again."),
  leave: L("Xiànzài líkāi, zhèxiē huídá jiù méiyǒu le", "If you leave this page now, these answers are lost."),
  end: L("Yǒude huídá hái méi bǎocún. Qǐng bié guān zhège yèmiàn", "Some answers are not saved yet. Keep this page open. If you leave, they are lost."),
};

// Known error messages (English from the server) get a pinyin headline. Anything else uses "Chū cuò le".
const ERRORS: [RegExp, string][] = [
  [/^You have [\d,]+ phrases/, "Nǐ de duǎnyǔ tài duō le. Shānchú yìxiē, cái néng jiā xīn de"],
  [/^You have room for/, "Wèizhi bú gòu. Xiān shānchú yìxiē duǎnyǔ"],
  [/^You made many groups today/, "Nǐ jīntiān jiàn le hěn duō xiǎozǔ, míngtiān zài shì"],
  [/^You have \d+ groups/, "Nǐ de xiǎozǔ tài duō le, bù néng zài jiàn"],
  [/^You made this group/, "Zhè shì nǐ jiàn de xiǎozǔ, bù néng líkāi"],
  [/^You are not in this group/, "Nǐ bú zài zhège xiǎozǔ lǐ"],
  [/has blocked the other/i, BLOCKED_NOTICE.py],
  [/has blocked you/i, FOLLOW_BLOCKED_NOTICE.py],
  [/not taking followers/i, "Zhège rén xiànzài bù jiēshòu guānzhù"],
  [/ask this person again/i, "Qǐng guò jǐ tiān zài wèn"],
  [/emails are not switched on/i, "Yóujiàn hái méi kāifàng, qǐng shāohòu zài shì"],
  [/email addresses or phone numbers/i, "Qǐng bú yào xiě yóuxiāng huò diànhuà hàomǎ"],
  [/30 replies today/i, "Nǐ jīntiān yǐjīng huífù le sānshí cì, míngtiān zài lái"],
  [/5 messages today/i, "Nǐ jīntiān yǐjīng fā le wǔ tiáo xiāoxi, míngtiān zài lái"],
  [/not switched on yet/i, "Zhège gōngnéng hái méi kāifàng"],
  [/only teachers can share links/i, "Zhǐyǒu lǎoshī kěyǐ fēnxiǎng liànjiē"],
  [/invalid email or password/i, "Yóuxiāng huò mìmǎ bú duì"],
  [/already exists/i, "Zhège yóuxiāng yǐjīng zhùcè le"],
  [/at least 8/i, "Mìmǎ zhìshǎo yào 8 wèi"],
  [/at least 2/i, "Míngzi tài duǎn le"],
  [/invalid email address/i, "Yóuxiāng géshì bú duì"],
  // The first line that fits is used, so the exact ones are above the general ones.
  [/this email cannot be used/i, "Zhège yóuxiāng bù néng yòng"],
  [/already your email/i, "Zhè yǐjīng shì nǐ de yóuxiāng"],
  [/current password is not right/i, "Xiànzài de mìmǎ bú duì"],
  [/type your password/i, "Qǐng shūrù nǐ de mìmǎ"],
  [/real email address/i, "Qǐng xiě yóuxiāng hé mìmǎ"],
  [/already sent you a link|new email 3 times/i, "Qǐng kàn nǐ de yóuxiāng, huòzhě shāohòu zài shì"],
  [/link is not valid/i, "Zhège liànjiē guòqī le, qǐng zài yào yí gè"],
  [/session expired|sign in again/i, "Qǐng zài dēnglù yí cì"],
  [/account is suspended/i, "Zhège zhànghào yǐ tíngyòng"],
  [/empty or could not be read|recording was empty|recording is empty|not a valid wav|not an audio file|must include a recording|record a short voice note/i, "Qǐng zài lù yí cì"],
  [/voice (notes|messages) must be under/i, "Lùyīn tài cháng le"],
  [/new sounds today/i, "Jīntiān de xīn shēngyīn yòng wán le. Bǎocún de shēngyīn hái kěyǐ tīng"],
  [/already have a plan/i, "Nǐ yǐjīng yǒu yí gè jìhuà"],
  [/payment page could not/i, "Fùkuǎn yèmiàn méi dǎkāi, nǐ méiyǒu fù qián"],
  [/no paid plan/i, "Nǐ xiànzài shì miǎnfèi de"],
  [/choose where the video|choose the place/i, "Qǐng xuǎn yí gè dìfang"],
  [/voice limit was reached/i, "Mei de shēngyīn jīntiān yòng wán le"],
  [/sound could not load/i, "Shēngyīn méi jiāzài chūlái, qǐng zài diǎn yí cì"],
  [/sound is being repaired/i, "Zhège shēngyīn zhèngzài xiūlǐ"],
  [/still being prepared/i, "Shēngyīn hái zài zhǔnbèi, qǐng děng yíxià"],
  [/recording could not be played|could not play audio|no audio returned/i, "Lùyīn bù néng bōfàng, qǐng zài shì"],
  [/video could not be played/i, "Shìpín bù néng bōfàng, qǐng zài shì"],
  [/video is too long/i, "Shìpín tài cháng le"],
  [/camera could not be opened/i, "Qǐng yǔnxǔ shǐyòng xiàngjī hé màikèfēng"],
  [/choose an mp4|video cannot be opened/i, "Qǐng xuǎn bié de shìpín"],
  [/add your video first|record your video first/i, "Qǐng xiān fàng yí gè shìpín"],
  [/photo of your face/i, "Qǐng xiān fàng yì zhāng nǐ de zhàopiàn"],
  [/video could not be (sent|uploaded)/i, "Shìpín méi fā chūqù, qǐng zài shì"],
  [/only teachers the admin allowed/i, "Zhǐyǒu guǎnlǐyuán tóngyì de lǎoshī kěyǐ fā shìpín"],
  [/jpg, png|image|choose another file|picture cannot be used/i, "Zhè zhāng túpiàn bù néng yòng, qǐng huàn yì zhāng"],
  [/only the admin/i, "Zhǐyǒu guǎnlǐyuán kěyǐ zuò zhège"],
  [/only approved teachers/i, "Zhǐyǒu lǎoshī kěyǐ jiàn xiǎozǔ"],
  [/only teachers and the person who posted/i, "Zhǐyǒu lǎoshī hé fā tiězi de rén kěyǐ huífù"],
  [/join this group/i, "Qǐng xiān jiārù zhège xiǎozǔ"],
  [/group name and a description/i, "Qǐng xiě xiǎozǔ de míngzi hé jièshào"],
  [/follow this learner before/i, "Qǐng xiān guānzhù zhège rén"],
  [/not accepting invitations/i, "Zhège rén xiànzài bù jiēshòu yāoqǐng"],
  [/invitation must be accepted/i, "Duìfāng jiēshòu yāoqǐng hòu cái néng liáotiān"],
  [/invitation is already waiting|no longer pending|no longer waiting|already waiting for the admin|already being checked/i, "Yǐjīng fā le, qǐng děng yíxià"],
  [/already have an accepted private chat/i, "Nǐmen yǐjīng kěyǐ liáotiān le"],
  [/already (answered|reviewed|sent|reported|given|has that|have this badge)|already-reported/i, "Zhège yǐjīng zuò guo le"],
  [/reached today|a day\.|today\. please come back|tomorrow/i, "Jīntiān de cì shù yòng wán le, míngtiān zài lái"],
  [/too many/i, "Qǐng děng yíxià zài shì"],
  [/cannot like your own|feedback on your own/i, "Bù néng gěi zìjǐ diǎnzàn huò píngjià"],
  [/rating/i, "Qǐng xiān xuǎn yí gè píngfēn"],
  [/choose problem, idea/i, "Qǐng xiān xuǎn yí gè zhǒnglèi"],
  [/short reason|short note/i, "Qǐng xiě yí gè duǎn de yuányīn"],
  [/what the person should change/i, "Qǐng xiě tā yào gǎi shénme"],
  [/how many years/i, "Qǐng xiě nǐ jiāo le jǐ nián"],
  [/characters or fewer|under \d+ characters/i, "Nǐ xiě de tài cháng le"],
  [/english reply before/i, "Qǐng xiān xiě huífù"],
  [/changed (this )?again|changed in the meantime|applied again|unfinished form now/i, "Zhège gānggāng gǎi le, qǐng zài kàn yí cì"],
  [/not found|could not be found|no longer (here|available)|already gone/i, "Zhǎo bu dào le"],
  [/not allowed|cannot (post|be reported|be deleted|be changed|suspend)/i, "Zhège bù kěyǐ"],
  [/story this time/i, "Zhè cì méi xiě chū gùshi, qǐng zài shì"],
  [/browser cannot get phone alerts/i, "Zhège liúlǎnqì bù zhīchí shǒujī tíxǐng"],
  [/phone alerts could not|test alert could not/i, "Shǒujī tíxǐng méi chénggōng, qǐng zài shì"],
  [/store is not connected|not configured|missing|check vercel|not in the database/i, "Zhège gōngnéng hái méi shèzhì hǎo"],
  [/already have this phrase/i, "Nǐ yǐjīng yǒu zhège duǎnyǔ le"],
  [/type the phrase in pinyin/i, "Qǐng shūrù pīnyīn duǎnyǔ"],
  [/not chinese characters/i, "Qǐng yòng pīnyīn, bú yào yòng hànzì"],
  [/add the meaning/i, "Qǐng tiānjiā yìsi"],
  [/used all of today/i, "Jīntiān de xiāoxi yòng wán le, míngtiān zài lái"],
  [/too many tries/i, "Cì shù tài duō, qǐng děng jǐ fēnzhōng"],
  [/quota/i, "Édù yòng wán le, qǐng shāohòu zài shì"],
  [/network/i, "Wǎngluò yǒu wèntí, qǐng zài shì"],
  [/no clear speech|empty or could not|didn't catch|may have misheard|did not hear you/i, "Wǒ méi tīng qīngchǔ, qǐng zài shuō yí cì"],
  [/microphone/i, "Màikèfēng yǒu wèntí"],
  [/key/i, "Mìyào yǒu wèntí"],
  [/sign in/i, "Qǐng xiān dēnglù"],
  [/could(n't| not)|did not work|can't/i, "Méi chénggōng, qǐng zài shì yí cì"],
  [/something went wrong/i, "Chū cuò le, qǐng zài shì yí cì"],
  [/invalid/i, "Shūrù bú duì"],
];

export function errorLabel(message: string): Label {
  const hit = ERRORS.find(([re]) => re.test(message));
  return L(hit ? hit[1] : T.oops.py, message);
}
