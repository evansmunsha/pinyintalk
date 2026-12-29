import { Pair } from "@/components/pair";
import { PinyinText } from "@/components/PinyinText";
import { getKindWords } from "@/lib/kind-words";

// Kind words from users, on the first page and the About page. The admin chooses them under Feedback.
// It shows only the words and the name the person chose. When there are none, nothing is drawn, not even a heading.
export async function KindWords({ sectionClass, cardClass }: { sectionClass: string; cardClass: string }) {
  const words = await getKindWords();
  if (words.length === 0) return null;
  return (
    <section className={sectionClass}>
      <h2><Pair py="Xuéxí zhě shuō" en="Kind words from learners" reportable={false} /></h2>
      <div className="kind-words">
        {words.map((word) => (
          <figure key={word.id} className={cardClass}>
            <blockquote><PinyinText text={word.text} /></blockquote>
            <figcaption>{word.firstName}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
