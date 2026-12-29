// Hint cards are plain data (free and instant, no AI calls).
// To add a hint: add an object here, then add a matcher for it in lib/hints.ts.
export type Hint = {
  key: string;
  titlePinyin: string;
  title: string;
  bodyPinyin: string;
  body: string;
  examples: { pinyin: string; english: string }[];
};

export const HINTS: Record<string, Hint> = {
  ma: {
    key: "ma",
    titlePinyin: "Yòng ma tíwèn",
    title: "ma makes a question",
    bodyPinyin: "Bǎ “ma” fàng zài jùzi zuìhòu, jiù shì wèntí",
    body: 'Put "ma" at the end of a statement to turn it into a yes or no question.',
    examples: [
      { pinyin: "nǐ xǐhuān zhōngwén.", english: "You like Chinese." },
      { pinyin: "nǐ xǐhuān zhōngwén ma?", english: "Do you like Chinese?" },
    ],
  },
  bu: {
    key: "bu",
    titlePinyin: "Bù hé bú",
    title: "bù means not",
    bodyPinyin: "“Bù” zài dì sì shēng qiánmiàn biànchéng “bú”",
    body: 'Use "bù" to say "not". It changes to "bú" before a fourth-tone word.',
    examples: [
      { pinyin: "wǒ bù xǐhuān zhōngwén", english: "I don't like Chinese" },
      { pinyin: "wǒ bù chī", english: "I don't eat / I don't want to eat" },
      { pinyin: "wǒ bú qù", english: "I'm not going" },
    ],
  },
  meiyou: {
    key: "meiyou",
    titlePinyin: "Méiyǒu",
    title: "méiyǒu means did not",
    bodyPinyin: "Yòng “méiyǒu” shuō méi fāshēng de shì",
    body: 'Use "méiyǒu" to say something did not happen, or you have not done it.',
    examples: [
      { pinyin: "wǒ méiyǒu chī píngguǒ", english: "I didn't eat the apple" },
      {
        pinyin: "wǒ de jiějie zuótiān méiyǒu qù měiguó",
        english: "My older sister didn't go to the US yesterday",
      },
    ],
  },
  wordOrder: {
    key: "wordOrder",
    titlePinyin: "Cíxù",
    title: "word order",
    bodyPinyin: "Xiān shuō shéi, zài shuō shíjiān, dìfang, zuìhòu shuō dòngcí",
    body: "Chinese goes: subject, then time, then place, then verb.",
    examples: [
      {
        pinyin: "wǒ měitiān zài jiā chī yí ge píngguǒ",
        english: "I eat an apple at home every day",
      },
    ],
  },
  questionWords: {
    key: "questionWords",
    titlePinyin: "Yíwèncí",
    title: "question words",
    bodyPinyin: "Yíwèncí fàng zài huídá de wèizhi",
    body: "A question word goes where the answer goes. When, why and how go before the verb.",
    examples: [
      { pinyin: "nǐ xǐhuān shénme?", english: "What do you like?" },
      { pinyin: "nǐ shénme shíhou qù?", english: "When are you going?" },
      { pinyin: "nǐ wèishénme qù měiguó?", english: "Why are you going to the US?" },
      { pinyin: "nǐ zěnme qù?", english: "How are you going?" },
    ],
  },
  timeQuestion: {
    key: "timeQuestion",
    titlePinyin: "Shíjiān hé yíwèncí",
    title: "time with question words",
    bodyPinyin: "Shíjiān fàng zài yíwèncí qiánmiàn",
    body: "The time phrase comes before the question word.",
    examples: [{ pinyin: "nǐ míngtiān zěnme qù?", english: "How are you going tomorrow?" }],
  },
};
