import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SaveData, LeaderboardEntry, Settings } from './types';
import { SKINS } from '../game/config';

const SAVE_KEY = 'gravityflip:v2:save';

export const DEFAULT_SETTINGS: Settings = {
  musicEnabled: true,
  sfxEnabled: true,
  hapticsEnabled: true,
};

export const DEFAULT_SAVE: SaveData = {
  bestScore: 0,
  totalCoins: 0,
  unlockedSkins: ['neon'],
  selectedSkin: 'neon',
  leaderboard: [],
  settings: { ...DEFAULT_SETTINGS },
};

export async function loadSaveData(): Promise<SaveData> {
  try {
    const raw = await AsyncStorage.getItem(SAVE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        ...DEFAULT_SAVE,
        ...p,
        settings: { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) },
      };
    }
  } catch {}
  return { ...DEFAULT_SAVE };
}

export async function writeSaveData(data: SaveData): Promise<void> {
  try {
    await AsyncStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn('[Storage] Failed to save:', e);
  }
}

export function getUnlockedSkins(bestScore: number, current: string[]): string[] {
  const ids = new Set(current);
  for (const skin of SKINS) {
    if (bestScore >= skin.unlockScore) ids.add(skin.id);
  }
  return Array.from(ids);
}

export function addLeaderboardEntry(
  existing: LeaderboardEntry[],
  score: number,
  skinId: string
): LeaderboardEntry[] {
  const date = new Date().toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
  return [
    ...existing,
    { rank: 0, score, date, skinId },
  ]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map((e, i) => ({ ...e, rank: i + 1 }));
}