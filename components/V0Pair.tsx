import styles from "./V0Pair.module.css";

const tones: Record<string, "one" | "two" | "three" | "four"> = {
  ā: "one", ē: "one", ī: "one", ō: "one", ū: "one", ǖ: "one",
  á: "two", é: "two", í: "two", ó: "two", ú: "two", ǘ: "two",
  ǎ: "three", ě: "three", ǐ: "three", ǒ: "three", ǔ: "three", ǚ: "three",
  à: "four", è: "four", ì: "four", ò: "four", ù: "four", ǜ: "four",
};

export function V0Pinyin({ py }: { py: string }) {
  return (
    <span className={styles.pinyin}>
      {py.split(/(\s+)/).map((syllable, index) => {
        const tone = [...syllable.toLowerCase()].find((character) => tones[character]);
        const toneClass = tone ? styles[tones[tone]] : undefined;
        return <span className={toneClass} key={index}>{syllable}</span>;
      })}
    </span>
  );
}

export function V0Pair({ py, en }: { py: string; en: string }) {
  return (
    <span className={styles.pair}>
      <V0Pinyin py={py} />
      <span className={styles.english}>{en}</span>
    </span>
  );
}
