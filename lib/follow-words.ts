// Which word is spoken now? The sound does not say it, so this is an estimate: every syllable gets the same time.
// The quiet moments in the sound put the box in the right place again, so a small error never grows. Pure numbers, no page code.

/** One word on the page: how many syllables it has, and if a comma or a full stop stands behind it. */
export type SpokenWord = { weight: number; stop: boolean };
/** What the sound looks like, in seconds: where the voice starts and ends, and the quiet moments inside it. */
export type VoicePlaces = { from: number; to: number; gaps: { from: number; to: number }[] };

// Nobody speaks slower or faster than this, in syllables a second. Then the text is not what is spoken, and no box shows.
const SLOWEST = 0.8;
const FASTEST = 9;
// A comma or a full stop is as long as half a syllable. Only used when the sound cannot be read.
const STOP = 0.5;

const possible = (syllables: number, seconds: number) => seconds > 0 && syllables / seconds >= SLOWEST && syllables / seconds <= FASTEST;

/** The second in which every word starts, or null when it cannot be known. */
export function wordStarts(words: SpokenWord[], duration: number, voice: VoicePlaces | null): number[] | null {
  if (words.length === 0 || !Number.isFinite(duration) || duration <= 0) return null;
  const total = words.reduce((sum, word) => sum + word.weight, 0);
  // before[i]: the syllables in front of word i.
  const before: number[] = [];
  words.reduce((sum, word) => { before.push(sum); return sum + word.weight; }, 0);

  if (!voice || voice.to <= voice.from) {
    if (!possible(total, duration)) return null;
    const stops = words.slice(0, -1).filter((word) => word.stop).length;
    const second = duration / (total + stops * STOP);
    let passed = 0;
    return words.map((word, index) => {
      const start = (before[index] + passed * STOP) * second;
      if (word.stop) passed += 1;
      return start;
    });
  }

  const quiet = voice.gaps.reduce((sum, gap) => sum + gap.to - gap.from, 0);
  const speaking = voice.to - voice.from - quiet;
  if (!possible(total, speaking)) return null;
  const rate = total / speaking;
  // Where each quiet moment is when all quiet moments are taken out of the sound.
  let taken = 0;
  const gaps = voice.gaps.map((gap) => {
    const at = gap.from - voice.from - taken;
    taken += gap.to - gap.from;
    return { at, length: gap.to - gap.from };
  });

  // An anchor says: this word starts right after this quiet moment.
  type Anchor = { word: number; at: number };
  const first: Anchor = { word: 0, at: 0 };
  const speedFits = (one: Anchor, two: Anchor | null) => {
    const time = (two ? two.at : speaking) - one.at;
    const syllables = (two ? before[two.word] : total) - before[one.word];
    return time > 0 && syllables / time > rate * 0.55 && syllables / time < rate * 1.8;
  };
  const allFit = (anchors: Anchor[]) => anchors.every((anchor, index) => speedFits(index ? anchors[index - 1] : first, anchor)) && speedFits(anchors.at(-1) ?? first, null);

  const stops = words.flatMap((word, index) => (word.stop && index < words.length - 1 ? [index + 1] : []));
  // As many quiet moments as commas and full stops: they belong together, one after the other.
  let anchors: Anchor[] = gaps.length === stops.length ? gaps.map((gap, index) => ({ word: stops[index], at: gap.at })) : [];
  if (!allFit(anchors)) anchors = [];
  if (anchors.length === 0) {
    // Otherwise only the sure ones: a stop close to the place where the estimate is, or a word that starts almost exactly there.
    for (const gap of gaps) {
      const last = anchors.at(-1) ?? first;
      const place = before[last.word] + (gap.at - last.at) * rate;
      const nearest = (list: number[]) => list.filter((word) => word > last.word).sort((a, b) => Math.abs(before[a] - place) - Math.abs(before[b] - place)).at(0);
      const stop = nearest(stops);
      const any = nearest(words.map((_, index) => index));
      const far = Math.max(1.5, (place - before[last.word]) * 0.25);
      const word = stop !== undefined && Math.abs(before[stop] - place) <= far ? stop : any !== undefined && Math.abs(before[any] - place) <= 0.8 ? any : undefined;
      if (word === undefined) continue;
      const anchor = { word, at: gap.at };
      if (speedFits(last, anchor) && speedFits(anchor, null)) anchors.push(anchor);
    }
  }

  // Between two anchors the time is shared by syllables. Then the quiet moments are put back.
  const points = [first, ...anchors];
  return words.map((_, index) => {
    const here = points.findLastIndex((point) => point.word <= index);
    const one = points[here];
    const two = points[here + 1];
    const syllables = (two ? before[two.word] : total) - before[one.word];
    const time = (two ? two.at : speaking) - one.at;
    const at = one.at + ((before[index] - before[one.word]) / syllables) * time;
    return voice.from + at + gaps.reduce((sum, gap) => (gap.at <= at + 0.001 ? sum + gap.length : sum), 0);
  });
}
