// ─────────────────────────────────────────────────────────────────────────────
// GRAVITY FLIP — Central Configuration v3 (Adventure Edition)
// ─────────────────────────────────────────────────────────────────────────────

export const COLORS = {
  background: '#0a0614',
  backgroundMid: '#110a2a',
  ballNeon: '#00eeff',
  ballGlow: '#0066ff',
  spikeNeon: '#ff2d7e',
  spikeGlow: '#ff006a',
  laserBeam: '#ff3333',
  laserGlow: '#ff0000',
  wallColor: '#cc00ff',
  wallGlow: '#8800cc',
  tunnelColor: '#00ff88',
  tunnelGlow: '#00aa55',
  magnetColor: '#ffaa00',
  magnetGlow: '#ff6600',
  portalColor: '#00ffcc',
  portalGlow: '#00aa88',
  scoreText: '#ffffff',
  uiPrimary: '#ff2d7e',
  uiSecondary: '#1a0a3a',
  uiBorder: '#6600ff',
  starColor: 'rgba(255,255,255,0.6)',
  trailCyan: '#00ccff',
  coinGold: '#ffd700',
  achieveGold: '#ffcc00',
};

// Zone background tints — sky colour shifts as difficulty rises
export const ZONE_TINTS: Record<string, string> = {
  'Training Lab': 'rgba(0,20,80,0)',
  'Spike Factory': 'rgba(80,0,20,0.10)',
  'Magnetic Tunnel': 'rgba(30,0,100,0.16)',
  'Laser Corridor': 'rgba(110,0,0,0.22)',
  'Chaos Reactor': 'rgba(80,0,90,0.28)',
  'Endless': 'rgba(0,0,0,0.35)',
};

export const PHYSICS = {
  gravity: 1800,
  jumpForce: -1800,
  ballRadius: 18,
  ballX: 0.25,
  minY: 70,
  maxYOffset: 70,
  magnetStrength: 2.5,
};

export const GAME = {
  initialSpeed: 280,
  maxSpeed: 780,
  speedIncrement: 12,
  spikeWidth: 34,
  trailLength: 12,
};

export const ZONES = [
  { name: 'Training Lab', minScore: 0, speed: 280, gapMin: 180, gapMax: 280 },
  { name: 'Spike Factory', minScore: 100, speed: 340, gapMin: 140, gapMax: 230 },
  { name: 'Magnetic Tunnel', minScore: 300, speed: 410, gapMin: 120, gapMax: 190 },
  { name: 'Laser Corridor', minScore: 500, speed: 490, gapMin: 100, gapMax: 160 },
  { name: 'Chaos Reactor', minScore: 800, speed: 580, gapMin: 80, gapMax: 140 },
  { name: 'Endless', minScore: 1200, speed: 680, gapMin: 70, gapMax: 120 },
] as const;

export const SKINS = [
  { id: 'neon', name: 'Neon', color: '#00eeff', glow: '#0066ff', innerColor: '#88ffff', unlockScore: 0, coinCost: 0, locked: false },
  { id: 'fire', name: 'Fire', color: '#ff6600', glow: '#ff2200', innerColor: '#ffcc00', unlockScore: 100, coinCost: 30, locked: true },
  { id: 'ice', name: 'Ice', color: '#aaddff', glow: '#4499ff', innerColor: '#ffffff', unlockScore: 300, coinCost: 60, locked: true },
  { id: 'pixel', name: 'Pixel', color: '#ff00ff', glow: '#aa00ff', innerColor: '#ffaaff', unlockScore: 500, coinCost: 100, locked: true },
  { id: 'shadow', name: 'Shadow', color: '#333344', glow: '#111122', innerColor: '#666688', unlockScore: 800, coinCost: 150, locked: true },
  { id: 'rainbow', name: 'Rainbow', color: '#ff0080', glow: '#0080ff', innerColor: '#ffff00', unlockScore: 1200, coinCost: 250, locked: true },
] as const;

export const COIN = {
  radius: 10,
  spawnChance: 0.45,
  value: 1,
  glowColor: '#ffd700',
  innerColor: '#fffaaa',
  continuesCost: 20,
};

export const CONTINUE = {
  countdown: 5,
  maxContinues: 3,
  reviveY: 0.5,
  invincibleTime: 1.5,
};

// ── Power-ups ─────────────────────────────────────────────────────────────────
export const POWERUPS = [
  { id: 'shield', label: 'SHIELD', color: '#00aaff', glow: '#0044ff', duration: 5 },
  { id: 'slowmo', label: 'SLOW-MO', color: '#aa00ff', glow: '#6600cc', duration: 3.5 },
  { id: 'magnet', label: 'MAGNET', color: '#ffaa00', glow: '#ff6600', duration: 6 },
] as const;
export type PowerUpId = typeof POWERUPS[number]['id'];

export const POWERUP_CFG = {
  spawnScoreInterval: [200, 400] as [number, number], // score gap between spawns
  slowmoFactor: 0.42,   // speed multiplier when slow-mo is active
  magnetRadius: 110,    // px of coin attraction
};

// ── Combo + near-miss ─────────────────────────────────────────────────────────
export const COMBO = {
  resetAfterMs: 2200,   // combo resets if no trigger within this time
  nearMissMargin: 14,   // px from spike boundary counts as near-miss
  thresholds: [3, 6, 10] as number[],   // combo counts for 2×, 3×, 5×
  multipliers: [2, 3, 5] as number[],
};

// ── Boss waves ────────────────────────────────────────────────────────────────
export const BOSS_TRIGGER_SCORE = 500; // every N points → boss wave
export const BOSS_WARNING_MS = 2000;

// ── Daily challenge ───────────────────────────────────────────────────────────
export const DAILY_SEED_BASE = 0xDEADC0DE; // mixed with date integer

// ── Obstacle types ────────────────────────────────────────────────────────────
export const OBSTACLE_TYPES = [
  'gap', 'wall', 'laser_static', 'laser_blink', 'laser_move',
  'tunnel_rotate', 'magnet_pad', 'portal',
] as const;
export type ObstacleType = typeof OBSTACLE_TYPES[number];

export const MILESTONES: Array<{ score: number; label: string }> = [
  { score: 100, label: '🚀 Speed Up!' },
  { score: 300, label: '⚡ Danger Zone' },
  { score: 500, label: '🔥 Boss Wave!' },
  { score: 800, label: '💀 Chaos Mode' },
  { score: 1200, label: '🌌 Endless!' },
  { score: 2000, label: '🌠 Legendary!' },
];