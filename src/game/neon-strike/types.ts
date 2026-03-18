import type { EnemyKind } from './config';

// ── Component tags used in World ─────────────────────────────────────────────

export interface PlayerComp {
    readonly type: 'Player';
    hp: number;
    maxHp: number;
    speed: number;
    invincible: number;     // seconds remaining
    fireTimer: number;      // seconds until next shot
    facingX: number;        // normalised direction
    facingY: number;
    state: 'idle' | 'run' | 'hurt' | 'dead';
}

export interface EnemyComp {
    readonly type: 'Enemy';
    kind: EnemyKind;
    hp: number;
    maxHp: number;
    speed: number;
    damage: number;
    score: number;
    radius: number;           // visual / collision radius
    detectionRadius: number;
    attackRadius: number;
    fireRate: number;         // 0 = melee only
    fireTimer: number;
    bulletSpeed?: number;
    bulletLife?: number;
    state: 'patrol' | 'chase' | 'attack' | 'dying' | 'dead';
    dyingTimer: number;       // death flash duration
    patrolAngle: number;
    patrolTimer: number;
}

export interface BulletComp {
    readonly type: 'Bullet';
    fromPlayer: boolean;
    damage: number;
    life: number;             // seconds remaining
    vx: number;
    vy: number;
}

export interface HealthBarComp {
    readonly type: 'HealthBar';
    ownerId: number;          // entity this bar belongs to
}

// ── Render drawable (what the Skia canvas reads) ─────────────────────────────

export interface RenderCircle {
    kind: 'circle';
    id: string;
    x: number; y: number; r: number;
    color: string;
    glowColor?: string;
    glowR?: number;
    alpha?: number;
    layer: number;
}

export interface RenderRect {
    kind: 'rect';
    id: string;
    x: number; y: number; w: number; h: number;
    color: string;
    alpha?: number;
    layer: number;
}

export interface RenderText {
    kind: 'text';
    id: string;
    x: number; y: number;
    text: string;
    color: string;
    size: number;
    layer: number;
}

export type RenderItem = RenderCircle | RenderRect | RenderText;

// ── Top-level game state snapshot (for React re-render) ──────────────────────

export interface NSGameSnapshot {
    status: 'countdown' | 'playing' | 'wave_clear' | 'dead' | 'victory';
    score: number;
    wave: number;
    totalWaves: number;
    playerHp: number;
    playerMaxHp: number;
    enemiesLeft: number;
    countdown: number;
    waveClearTimer: number;
    items: RenderItem[];    // sorted draw list for Skia
}