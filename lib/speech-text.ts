import { STARTER_PHRASES } from "@/lib/data/starterPhrases";
import { DRILLS, LESSONS } from "@/lib/data/lessons";

// The voice reads Chinese text much better than pinyin letters. This file finds the hidden Chinese text for a phrase
// that has only pinyin, for example a phrase a learner typed. The Chinese text is only for the voice. Never show it.

// Words many learners type themselves. Another word with the same sound would be fine too: only the sound matters.
const MORE_WORDS: Record<string, string> = {
  "líng": "零", "yī": "一", "èr": "二", "sān": "三", "sì": "四", "wǔ": "五", "liù": "六", "qī": "七", "bā": "八", "jiǔ": "九", "shí": "十",
  "shíyī": "十一", "shí'èr": "十二", "èrshí": "二十", "yìbǎi": "一百", "liǎng gè": "两个", "yí gè": "一个",
  "zǎoshang hǎo": "早上好", "xiàwǔ hǎo": "下午好", "wǎnshang hǎo": "晚上好", "wǎn'ān": "晚安", "zǎo": "早", "míngtiān jiàn": "明天见", "huítóu jiàn": "回头见",
  "nín hǎo": "您好", "dàjiā hǎo": "大家好", "xièxie nǐ": "谢谢你", "duōxiè": "多谢", "méi guānxi": "没关系", "méi wèntí": "没问题", "bù hǎoyìsi": "不好意思",
  "qǐng": "请", "shì": "是", "bú shì": "不是", "duì": "对", "bú duì": "不对", "hǎo": "好", "bù hǎo": "不好", "hǎo de": "好的",
  "wǒ": "我", "nǐ": "你", "tā": "他", "wǒmen": "我们", "nǐmen": "你们", "tāmen": "他们",
  "jīntiān": "今天", "míngtiān": "明天", "zuótiān": "昨天", "xiànzài": "现在", "jǐ diǎn": "几点", "xiànzài jǐ diǎn": "现在几点",
  "wǒ ài nǐ": "我爱你", "wǒ bù zhīdào": "我不知道", "wǒ zhīdào": "我知道", "wǒ bù dǒng": "我不懂", "wǒ tīng bù dǒng": "我听不懂", "wǒ dǒng le": "我懂了",
  "wǒ è le": "我饿了", "wǒ kě le": "我渴了", "wǒ lèi le": "我累了", "wǒ yào shuǐ": "我要水", "wǒ yào zhège": "我要这个", "wǒ xiǎng nǐ": "我想你",
  "shuǐ": "水", "chá": "茶", "kāfēi": "咖啡", "mǐfàn": "米饭", "píngguǒ": "苹果", "qián": "钱", "péngyou": "朋友", "lǎoshī": "老师", "xuéshēng": "学生", "xuésheng": "学生",
  "māma": "妈妈", "bàba": "爸爸", "gēge": "哥哥", "jiějie": "姐姐", "dìdi": "弟弟", "mèimei": "妹妹",
  "zhōngguó": "中国", "zhōngwén": "中文", "hànyǔ": "汉语", "yīngyǔ": "英语", "pǔtōnghuà": "普通话", "yīngguó": "英国", "měiguó": "美国",
  "nǐ ne": "你呢", "wǒ yě hěn hǎo": "我也很好", "hěn hǎo": "很好", "wǒ hěn hǎo xièxie": "我很好，谢谢", "nǐ jǐ suì": "你几岁", "nǐ zhù zài nǎlǐ": "你住在哪里", "nǐ shì nǎ guó rén": "你是哪国人",
  "zhè shì shénme": "这是什么", "duōshao": "多少", "duōshǎo qián": "多少钱", "tài guì le": "太贵了", "cèsuǒ zài nǎlǐ": "厕所在哪里", "xǐshǒujiān zài nǎlǐ": "洗手间在哪里",
  "qǐng zài shuō yí biàn": "请再说一遍", "qǐng shuō màn yīdiǎn": "请说慢一点", "jiāyóu": "加油", "zhù nǐ shēngrì kuàilè": "祝你生日快乐", "shēngrì kuàilè": "生日快乐", "yīzhí": "一直", "yìzhí zǒu": "一直走",
};

const withTones = (text: string) => text.normalize("NFC").toLowerCase().replace(/[^\p{L}]/gu, "");
const noTones = (text: string) => text.normalize("NFD").toLowerCase().replace(/[^a-z]/g, "");
const hasTones = (text: string) => /[\u0300\u0301\u0304\u030c]/.test(text.normalize("NFD"));

/** Every phrase that comes with the app, one time each. The admin page "Check the sounds" shows this list. */
export const APP_PHRASES: { pinyin: string; meaning: string; speech: string }[] = (() => {
  const all = [
    ...LESSONS.filter((lesson) => lesson.isActive).flatMap((lesson) => lesson.vocabulary),
    ...STARTER_PHRASES.map((phrase) => ({ pinyin: phrase.pinyin, meaning: phrase.meaning, speech: phrase.speechText })),
    ...DRILLS.map((drill) => ({ pinyin: drill.transcriptPinyin, meaning: drill.transcriptEnglish, speech: drill.transcript })),
  ];
  return [...new Map(all.map((phrase) => [phrase.speech, phrase])).values()];
})();

const exact = new Map<string, string>();
const loose = new Map<string, string | null>();
for (const [pinyin, speech] of [...Object.entries(MORE_WORDS), ...APP_PHRASES.map((phrase) => [phrase.pinyin, phrase.speech])]) {
  exact.set(withTones(pinyin), speech);
  const key = noTones(pinyin);
  // Two words with the same letters and other tones: then letters alone do not say which one is meant.
  loose.set(key, loose.has(key) && loose.get(key) !== speech ? null : speech);
}

export const hasChinese = (text: string) => /[\u3400-\u9fff]/.test(text);

/** The hidden Chinese text for a phrase in pinyin, or null when the app does not know it. */
export function chineseFor(pinyin: string): string | null {
  return exact.get(withTones(pinyin)) ?? (hasTones(pinyin) ? null : loose.get(noTones(pinyin)) ?? null);
}

/** What the voice really gets for one Mandarin phrase. */
export function spokenText(text: string): string {
  return hasChinese(text) ? text : chineseFor(text) ?? text;
}
