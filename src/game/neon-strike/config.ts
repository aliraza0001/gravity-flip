// ─────────────────────────────────────────────────────────────────────────────
// NEON STRIKE — Game Configuration
// Top-down arena shooter using rn-game-engine
// ─────────────────────────────────────────────────────────────────────────────

export const NS_COLORS = {
    bg: '#080612',
    bgGrid: 'rgba(255,255,255,0.03)',
    arenaWall: '#1a0a3a',
    arenaStroke: '#6600ff',
    player: '#00eeff',
    playerGlow: '#0044ff',
    playerInvin: '#ffff00',
    bulletPlayer: '#ffee00',
    bulletEnemy: '#ff4422',
    enemyGrunt: '#ff2d7e',
    enemyShooter: '#cc00ff',
    enemyTank: '#ff8800',
    hpGreen: '#44ff66',
    hpYellow: '#ffcc00',
    hpRed: '#ff3322',
    xpBar: '#7744ff',
    uiPrimary: '#ff2d7e',
    uiText: '#ffffff',
    uiMuted: 'rgba(255,255,255,0.4)',
    particlePink: '#ff2d7e',
    particleBlue: '#00aaff',
};

export const ARENA = {
    padding: 40,        // px from screen edges — wall position
    wallThickness: 8,
};

export const PLAYER_CFG = {
    radius: 22,
    speed: 250,    // px/s
    maxHp: 100,
    invincibleMs: 800,    // ms after being hit
    fireRate: 0.18,   // seconds between shots
    bulletSpeed: 520,
    bulletDamage: 25,
    bulletLife: 1.4,    // seconds before bullet expires
};

export const ENEMY_CONFIGS = {
    grunt: {
        radius: 18, speed: 95,
        hp: 40, damage: 12, score: 10,
        fireRate: 0, detectionR: 600, attackR: 28,
        color: NS_COLORS.enemyGrunt,
    },
    shooter: {
        radius: 16, speed: 65,
        hp: 30, damage: 18, score: 20,
        fireRate: 2.2, detectionR: 450, attackR: 260,
        bulletSpeed: 310, bulletLife: 1.6,
        color: NS_COLORS.enemyShooter,
    },
    tank: {
        radius: 28, speed: 45,
        hp: 100, damage: 25, score: 40,
        fireRate: 0, detectionR: 500, attackR: 36,
        color: NS_COLORS.enemyTank,
    },
} as const;

export type EnemyKind = keyof typeof ENEMY_CONFIGS;

export const WAVES: Array<Array<{ kind: EnemyKind; count: number }>> = [
    [{ kind: 'grunt', count: 4 }],
    [{ kind: 'grunt', count: 5 }, { kind: 'shooter', count: 1 }],
    [{ kind: 'grunt', count: 4 }, { kind: 'shooter', count: 2 }],
    [{ kind: 'grunt', count: 3 }, { kind: 'shooter', count: 2 }, { kind: 'tank', count: 1 }],
    [{ kind: 'grunt', count: 4 }, { kind: 'shooter', count: 3 }, { kind: 'tank', count: 2 }],
];
// After wave 5 → endless, scaling up