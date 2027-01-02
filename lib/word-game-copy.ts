// The words for the game "Match the word" are kept in this browser, so it works without internet.
// The game itself is in public/word-game.js and uses the same three names.
const WORDS_KEY = "pinyin-talk-game-words";
const STATS_KEY = "pinyin-talk-game-stats";
const LEVEL_KEY = "pinyin-talk-game-level";

// Keeps the newest words. Called when Review opens. A problem here is never shown.
export async function keepGameWords(): Promise<void> {
  try {
    const response = await fetch("/api/word-game");
    if (!response.ok) return;
    const { words } = (await response.json()) as { words?: unknown };
    if (Array.isArray(words)) localStorage.setItem(WORDS_KEY, JSON.stringify(words.slice(0, 300)));
  } catch {
    // No internet, or a private window. The old list stays.
  }
}

// Called at sign out, because another person may use the same phone.
export function forgetGameWords(): void {
  try {
    localStorage.removeItem(WORDS_KEY);
    localStorage.removeItem(STATS_KEY);
    localStorage.removeItem(LEVEL_KEY);
  } catch {
    // Nothing was kept.
  }
}
