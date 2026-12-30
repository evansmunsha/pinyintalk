// Looks for a clear sign in a text that the writer is under 18, like "I am 15" or "born in 2011".
// It only knows a few clear sentences. Any other number is never used: "I studied for 3 years", "HSK 4", "my son is 12".
// Every pattern is listed in PROGRESS.md. It gives only yes or no, so the words themselves are never kept anywhere.

const NUMBER_WORDS: Record<string, number> = { five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17 };
const AGE = `(\\d{1,2}|${Object.keys(NUMBER_WORDS).join("|")})`;
const YEARS_OLD = "(?:(?:years?|yrs?)[ -]?old|yrs?|y ?/ ?o|y\\.? ?o\\.?)";
// What may stand after an age: the end, a full stop or a word that goes on with the same person. Never "15 minutes", "12 lessons", "15%" or "10.5".
const AFTER = "(?= *(?:$|[.,!?;:)\\]|/~]+(?!\\d)|(?:and|but|from|now|so|living|student|boy|girl|male|female|teen|teenager|learner|kid|guy|in grade|in high|in school)\\b))";
// Words that say the sentence is about somebody or something else.
const ABOUT_OTHERS = /\b(?:my|our|his|her|their|your|son|sons|daughters?|child|children|kids?|brothers?|sisters?|cousins?|nephews?|nieces?|pupils?|students?|teach|teaching|teacher of|is|are|was|were|a|an|the|this|that|it|its|has|have|had|with|for|from|of|about|since|when|after|before|until|over|under|above|below|between|to|at|started|began|first)\b/;
const NOT_NOW = /\b(?:when|if|until|till|before|after|since|once|like|as though|as if|not|says?|said) *$/;

const isYoung = (value: string) => {
  const age = NUMBER_WORDS[value] ?? Number(value);
  return age >= 5 && age <= 17;
};

export function saysUnder18(text: string, today = new Date()): boolean {
  // One simple form: small letters, one kind of ', no tone marks.
  const plain = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’‘`´]/g, "'").replace(/[ \t]+/g, " ");
  return plain.split(/\n|[.!?;](?= |$)/).some((part) => sentenceSaysIt(part.trim(), today.getUTCFullYear()));
}

function sentenceSaysIt(sentence: string, year: number): boolean {
  if (!sentence) return false;
  const before = (match: RegExpMatchArray) => sentence.slice(0, match.index);

  // "I am 15", "I'm only 16 years old", "im 15 yo", "I am a 15 year old student"
  for (const match of sentence.matchAll(new RegExp(`\\bi(?: am|'m| m|m|am) (?:only |just |now |currently |still |a |an )*${AGE}(?: ?-?${YEARS_OLD})?${AFTER}`, "g"))) {
    if (isYoung(match[1]) && !NOT_NOW.test(before(match))) return true;
  }
  // "my age is 14", "my age: 14"
  for (const match of sentence.matchAll(new RegExp(`\\bmy age(?: is|:| =)? ${AGE}${AFTER}`, "g"))) if (isYoung(match[1])) return true;
  // "I was born in 2011", "I was born on 3 May 2011"
  for (const match of sentence.matchAll(/\bi(?: was|'m| am|m) born (?:(?:in|on) )?(?:[a-z0-9,/ ]{0,20} )?((?:19|20)\d\d)\b/g)) if (tooLate(match[1], year)) return true;

  // The next ones have no "I". They count only at the start, or after a few words like a name, and never after words about other people.
  const alone = (match: RegExpMatchArray) => {
    const words = before(match);
    return words.split(" ").filter(Boolean).length <= 5 && !ABOUT_OTHERS.test(words);
  };
  // "15 yo", "Anna, 16 years old", "15 year old student"
  for (const match of sentence.matchAll(new RegExp(`(?<![\\d.,/-])\\b${AGE} ?-?${YEARS_OLD}${AFTER}`, "g"))) if (isYoung(match[1]) && alone(match)) return true;
  // "age 14", "age: 14", "aged 14"
  for (const match of sentence.matchAll(new RegExp(`\\baged?(?: is|:| =)? ?${AGE}${AFTER}`, "g"))) if (isYoung(match[1]) && alone(match)) return true;
  // "born in 2011"
  for (const match of sentence.matchAll(/\bborn (?:in )?((?:19|20)\d\d)\b/g)) if (tooLate(match[1], year) && alone(match)) return true;
  // Pinyin: "wǒ shíwǔ suì", "wǒ jīnnián 15 suì". 18 and more are never read as a small number.
  for (const match of sentence.matchAll(/\bwo (?:jin ?nian )?(?:cai )?(?:shi ?(?:yi|er|san|si|wu|liu|qi)|(\d{1,2})) ?sui(?= *(?:$|[,.!?)]))/g)) if (!match[1] || isYoung(match[1])) return true;
  return false;
}

// Only a year that surely makes the person under 18 today. In the year of the 18th birthday nobody can know, so it does not count.
const tooLate = (value: string, year: number) => Number(value) > year - 18 && Number(value) <= year - 5;
