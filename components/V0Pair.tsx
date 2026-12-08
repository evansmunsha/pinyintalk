import { Pair } from "@/components/pair";
import { Pinyin } from "@/components/Pinyin";

export function V0Pinyin({ py }: { py: string }) {
  return <Pinyin text={py} reportable={false} />;
}

export function V0Pair({ py, en }: { py: string; en: string }) {
  return <Pair py={py} en={en} />;
}
