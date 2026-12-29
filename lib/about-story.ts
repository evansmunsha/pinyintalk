import type { Label } from "@/lib/ui-text";

// The story of the app, in short lines: pinyin on top, English below. Each list inside a story is one paragraph.
// The English words are Evans's own story. The admin can correct the pinyin in Admin room, Labels.

export const EVANS_PINYIN = "Āi-wén-sī Mù-ēn-shā";

// On the first page of the site.
export const FIRST_PAGE_STORY: Label[][] = [
  [
    { py: "Pinyin Talk zuì kāishǐ shì gěi yí gè rén yòng de. Tā zìjǐ xué Zhōngwén.", en: "Pinyin Talk began as a tool for one person learning Mandarin on his own." },
    { py: "Wǒ xiǎng yǒu yí gè dìfang, fàng wǒ yǐjīng huì de Zhōngwén,", en: "I wanted a place to keep the Chinese I already knew," },
    { py: "tīng tā shuō gěi wǒ tīng,", en: "hear it spoken back to me," },
    { py: "zài wàngjì yǐqián jìzhù tā.", en: "and remember it before it slipped away." },
  ],
  [
    { py: "Wǒ wèi zìjǐ zuò le tā, zuò de hěn jiǎndān:", en: "I made it for myself, and I kept it simple:" },
    { py: "tīng, shuō, fùxí, chángcháng huílái.", en: "listen, speak, review, and come back often." },
    { py: "Zài zhèlǐ, “nǐ hǎo” bù zhǐ shì dǎ zhāohu.", en: "nǐ hǎo is not just a greeting here." },
    { py: "Tā shì měi tiān xuéxí de yí bùfen.", en: "It is part of the everyday rhythm of learning." },
  ],
  [
    { py: "Tā bú shì yào gēn dà yìngyòng bǐsài.", en: "It is not built to compete with big apps." },
    { py: "Tā shì yí gè ānjìng de huǒbàn, péi zìjǐ xuéxí de rén.", en: "It is a quiet partner for people who study alone." },
    { py: "Tāmen xūyào yí gè yǒu nàixīn de dìfang,", en: "They want a patient place" },
    { py: "liànxí, jìzhù, jìxù xué.", en: "to practise, remember, and keep going." },
  ],
];

// On the About page.
export const ABOUT_INTRO: Label[] = [
  { py: `Pinyin Talk shì ${EVANS_PINYIN} zuò de.`, en: "Pinyin Talk was created by Evans Munsha." },
  { py: "Tā fēicháng rè'ài xué Zhōngwén.", en: "He is passionate about learning Chinese." },
  { py: "Tā xǐhuan xué, yě xǐhuan shuō.", en: "He loves to learn it and to speak it." },
  { py: "Tā zuò zhège, bú shì wèile gēn bié de yìngyòng bǐsài.", en: "He did not build it to compete with other apps." },
];

export const ABOUT_STORY: Label[][] = [
  [
    { py: "Zuì kāishǐ, zhè shì tā zìjǐ yòng de gōngjù:", en: "It began as a tool for himself:" },
    { py: "yí gè dìfang, fàng tā yǐjīng huì de Zhōngwén,", en: "a place to keep the Chinese he already knows," },
    { py: "zài shuō gěi tā tīng, tā jiù bú huì wàngjì.", en: "and to hear it spoken back to him so he does not forget it." },
  ],
  [
    { py: "Zhè shì tā měi tiān de huǒbàn.", en: "It is his everyday partner." },
    { py: "Tā bāng tā jìzhù hé tīngdǒng bié de lǎoshī jiāo de dōngxi.", en: "It helps him remember and understand everything he has learned from other teachers." },
    { py: "Tā huí dào yìngyòng, jiā shàng tā huì de duǎnyǔ,", en: "He comes back to the app, adds the phrases he knows," },
    { py: "bǎ tāmen xiě xiàlái, yí cì yòu yí cì de tīng.", en: "writes them down, and hears them spoken to him again and again." },
  ],
  [
    { py: "Zhège yìngyòng gùyì zuò de hěn jiǎndān.", en: "The app is simple on purpose." },
    { py: "Tā bāng xuéxí zhě bú wàngjì zhè mén yǔyán,", en: "It is there to help a learner keep the language alive," },
    { py: "tèbié shì pángbiān méiyǒu lǎoshī huò huǒbàn de shíhou.", en: "especially when there is no teacher or partner nearby." },
    { py: "“Nǐ hǎo” shì yí gè xiǎo xiǎo de kāishǐ.", en: "nǐ hǎo is a small start." },
    { py: "Měi cì huílái, dōu kěyǐ zài tīng, zài shuō, zài jìzhù.", en: "Every return to the app is another chance to listen, speak, and remember." },
  ],
];

export const ABOUT_FOR_WHOM: Label[][] = [
  [
    { py: "Gěi zìjǐ xué Zhōngwén de rén.", en: "It is for people who study Chinese on their own" },
    { py: "Tāmen méiyǒu huǒbàn huò lǎoshī kěyǐ yìqǐ shuō.", en: "and have no partner or teacher to speak with." },
  ],
  [
    { py: "Rúguǒ nǐ xiǎng yǒu rén péi nǐ,", en: "For those who want company," },
    { py: "nǐ kěyǐ zhǎodào néng bāng nǐ de xuéxí zhě hé lǎoshī.", en: "the app lets them find other learners and teachers who can help." },
  ],
  [
    { py: "Rúguǒ nǐ bù xiǎng gēn biérén shuōhuà,", en: "For those who would rather not talk to anyone," },
    { py: "tā hái zài zhèlǐ, yǒu nàixīn de péi nǐ,", en: "the app is still there, as a patient partner" },
    { py: "péi zìjǐ xuéxí de rén, jiù xiàng zuò tā de rén yíyàng.", en: "for learners who study alone, just like the creator." },
  ],
];
