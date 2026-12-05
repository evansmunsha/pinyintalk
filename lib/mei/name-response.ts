export type NameResponse = {
  pinyin: string;
  speech: string;
  english: string;
};

const LEARNER_NAME_QUESTION =
  /\b(?:what(?:'s| is)|tell me|do you know)\s+(?:my|the learner'?s)\s+name\b/i;
const MEI_NAME_QUESTION = /\b(?:what(?:'s| is)|tell me)\s+(?:your|Mei's)\s+name\b/i;

export function nameResponse(text: string, learnerName: string): NameResponse | null {
  const asksLearnerName =
    LEARNER_NAME_QUESTION.test(text) || /\bwǒ jiào shénme míngzi\b/i.test(text);
  const asksMeiName =
    MEI_NAME_QUESTION.test(text) || /\bnǐ jiào shénme míngzi\b/i.test(text);

  if (!asksLearnerName && !asksMeiName) return null;

  const answers: NameResponse[] = [];
  if (asksLearnerName) {
    answers.push({
      pinyin: `nǐ jiào ${learnerName}`,
      speech: `你叫${learnerName}`,
      english: `your name is ${learnerName}`,
    });
  }
  if (asksMeiName) {
    answers.push({
      pinyin: "wǒ jiào Mei",
      speech: "我叫Mei",
      english: "my name is Mei",
    });
  }

  return {
    pinyin: answers.map((answer) => answer.pinyin).join(". "),
    speech: answers.map((answer) => answer.speech).join("。"),
    english: `I said, ${answers.map((answer) => answer.english).join(", and ")}.`,
  };
}
