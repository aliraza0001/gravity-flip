/**
 * Daily Challenge — seeded random generator
 * Everyone who plays on the same calendar day gets the identical obstacle
 * pattern, allowing fair global score comparison.
 */
import { DAILY_SEED_BASE } from './config';

/** Returns a deterministic pseudo-random function seeded to today's date */
export function getDailyRandom(): () => number {
    const today = new Date();
    let seed = DAILY_SEED_BASE ^
        (today.getFullYear() * 10000 +
            (today.getMonth() + 1) * 100 +
            today.getDate());

    return function () {
        seed = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
        seed = Math.imul(seed ^ (seed >>> 15), 0x119de1f3);
        seed ^= seed >>> 16;
        return (seed >>> 0) / 0xffffffff;
    };
}

/** Returns "YYYY-MM-DD" for today */
export function getTodayKey(): string {
    return new Date().toISOString().slice(0, 10);
}

/** True if the player hasn't already finished today's daily run */
export function isDailyChallengeAvailable(lastPlayed: string | null): boolean {
    return lastPlayed !== getTodayKey();
}