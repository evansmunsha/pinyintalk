// JSON Schemas for Gemini structured output (config.responseJsonSchema).
// Optional fields are left out of "required" and kept short.

export const MEI_REPLY_SCHEMA = {
  type: "object",
  properties: {
    pinyin: { type: "string", description: "Mei's short Mandarin reply in pinyin with tone marks. No Chinese characters." },
    speech: { type: "string", description: "The same sentence in Chinese characters, used only for audio." },
    english: { type: "string", description: "Starts with 'I said,' then the meaning of the Mandarin sentence." },
    note: { type: "string", description: "A brief beginner-friendly English explanation of the Mandarin phrase, distinct from its translation. Maximum 12 words." },
    newPhrase: {
      type: "object",
      description: "Optional. At most one new short phrase.",
      properties: {
        pinyin: { type: "string" },
        meaning: { type: "string" },
        speech: { type: "string" },
      },
      required: ["pinyin", "meaning"],
    },
  },
  required: ["pinyin", "english", "note"],
} as const;

// The same answer of Mei, and also the English meaning of what the learner said. Used when the learner confirms or types their words.
export const MEI_ANSWER_TO_SPEECH_SCHEMA = {
  ...MEI_REPLY_SCHEMA,
  properties: { ...MEI_REPLY_SCHEMA.properties, saidEnglish: { type: "string", description: "The short English meaning of the learner's last message." } },
  required: [...MEI_REPLY_SCHEMA.required, "saidEnglish"],
} as const;

// The order matters: first what was heard and how sure it is, and only then the answer.
export const TALK_SCHEMA = {
  type: "object",
  properties: {
    heard: {
      type: "object",
      properties: {
        pinyin: { type: "string", description: "Only the words that can be heard. No Chinese characters." },
        english: { type: "string", description: "Short English meaning." },
      },
      required: ["pinyin", "english"],
    },
    confidence: { type: "integer", description: "0 to 100: how sure you are that every word in heard.pinyin was really said." },
    makesSense: { type: "boolean", description: "False when the words have no clear, normal meaning." },
    belongsTogether: { type: "boolean", description: "True when it is one sentence or one short message. False when it is several sentences that have nothing to do with each other." },
    toneFeedback: {
      type: "object",
      properties: {
        summary: { type: "string", description: "One short English sentence about the tones." },
        syllables: {
          type: "array",
          items: {
            type: "object",
            properties: {
              pinyin: { type: "string", description: "One syllable of heard.pinyin with its correct tone mark." },
              heardTone: { type: "integer", description: "The tone that is really in the recording: 1, 2, 3, 4, or 5 for the light tone. 0 when it cannot be judged." },
              tip: { type: "string", description: "Only when the tone is wrong: how to say it, at most 8 English words. Otherwise empty." },
            },
            required: ["pinyin", "heardTone", "tip"],
          },
        },
      },
      required: ["summary", "syllables"],
    },
    reply: {
      type: "object",
      properties: { pinyin: { type: "string" }, speech: { type: "string" }, english: { type: "string" } },
      required: ["pinyin", "english"],
    },
  },
  required: ["heard", "confidence", "makesSense", "belongsTogether", "toneFeedback", "reply"],
} as const;
