export const STORAGE_KEYS = {
  reports: 'safar_saathi:reports:v1',
  chat: 'safar_saathi:chat:v1',
  favorites: 'safar_saathi:favorites:v1',
  savedPlaces: 'safar_saathi:places:v1',
  history: 'safar_saathi:history:v1',
  trip: 'safar_saathi:trip:v1',
  theme: 'safar_saathi:theme:v1',
  introSeen: 'safar_saathi_intro_seen',
} as const;

export function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
