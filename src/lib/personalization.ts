interface WatchedTitle {
  id: number;
  type: "movie" | "tv";
  title: string;
  watchedAt: number;
}

const STORAGE_KEY = "movienoir-personalized-watch-history";

export const recordPersonalizedWatch = (item: Omit<WatchedTitle, "watchedAt">) => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const history: WatchedTitle[] = stored ? JSON.parse(stored) : [];
    const next = history.filter((entry) => entry.id !== item.id || entry.type !== item.type);
    next.unshift({ ...item, watchedAt: Date.now() });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next.slice(0, 50)));
  } catch {
    // Keep playback working if local storage is unavailable or malformed.
  }
};