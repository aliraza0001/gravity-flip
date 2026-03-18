import type { ObstacleType, PowerUpId } from './config';

export type GameScreen = 'menu' | 'playing' | 'gameover' | 'skins' | 'leaderboard' | 'settings';

// ── Entities ──────────────────────────────────────────────────────────────────

export interface BallState {
  y: number;
  vy: number;
  gravityDir: 1 | -1;
  radius: number;
  skinId: string;
  invincible: number;      // seconds of invincibility remaining
  flipsUsed: number;       // for double-flip — resets when ball touches boundary
  trailPositions: number[];
}

export interface Obstacle {
  id: number;
  type: ObstacleType;
  worldX: number;
  width: number;
  gapCenterY?: number;
  gapHeight?: number;
  wallGapTop?: number;
  wallGapBottom?: number;
  laserY?: number;
  laserMoveDir?: 1 | -1;
  blinkTimer?: number;
  isVisible?: boolean;
  tunnelRadius?: number;
  tunnelGapDeg?: number;
  tunnelAngle?: number;
  tunnelSpeed?: number;
  magnetRadius?: number;
  magnetActive?: boolean;
  magnetTimer?: number;
  magnetPeriod?: number;
  magnetOnPhase?: boolean;
  // Portal
  portalExitY?: number;   // where ball teleports to
  portalUsed?: boolean;   // prevent multiple teleports per portal
}

export interface Coin {
  id: number;
  worldX: number;
  y: number;
  radius: number;
  collected: boolean;
  glowPhase: number;
}

export interface PowerUp {
  id: number;
  kind: PowerUpId;
  worldX: number;
  y: number;
  collected: boolean;
  glowPhase: number;
}

export interface ActivePowerUp {
  kind: PowerUpId;
  timeLeft: number;
  maxTime: number;
}

export interface FloatingText {
  id: number;
  text: string;
  x: number;       // screen X
  y: number;       // screen Y at spawn
  life: number;    // 0→1 counts down to 0
  color: string;
}

export interface DeathParticle {
  id: number;
  x: number; y: number;
  vx: number; vy: number;
  life: number; maxLife: number;
  size: number;
  r: number; g: number; b: number;
}

// 3-layer parallax star system
export interface StarLayer {
  stars: Array<{ x: number; y: number; size: number; opacity: number }>;
  speed: number;    // scroll multiplier
  baseOpacity: number;
}

export interface Spike { x: number; isTop: boolean; }
export interface MilestoneEvent { score: number; label: string; timestamp: number; }

// ── Full game state ───────────────────────────────────────────────────────────

export interface GameState {
  status: 'idle' | 'playing' | 'dead' | 'paused';

  // Score
  score: number;
  bestScore: number;
  rawScore: number;      // unmodified distance-based score
  multiplier: number;    // 1 / 2 / 3 / 5

  // Combo
  combo: number;
  comboTimer: number;    // seconds until combo resets
  nearMissActive: boolean;

  // Run stats
  coinsThisRun: number;
  flipsThisRun: number;
  lasersThisRun: number;
  magnetsThisRun: number;
  continuesThisRun: number;
  pureRun: boolean;

  // World
  distance: number;
  speed: number;
  worldX: number;

  // Entities
  ball: BallState;
  obstacles: Obstacle[];
  coins: Coin[];
  powerUps: PowerUp[];
  activePowerUp: ActivePowerUp | null;
  deathParticles: DeathParticle[];
  floatingTexts: FloatingText[];
  spikes: Spike[];
  starLayers: StarLayer[];

  // Zone / milestone
  zoneName: string;
  prevZoneName: string;
  zoneChangedAt: number;
  lastMilestoneScore: number;
  milestoneEvent: MilestoneEvent | null;
  activeMagnetId: number | null;

  // Boss wave
  bossActive: boolean;
  bossWarningTimer: number;

  // Effects
  flashTimer: number;
  shakeX: number;
  shakeY: number;
  shakeTimer: number;
  portalFlashTimer: number;   // cyan flash on teleport

  // Daily challenge
  isDaily: boolean;
  frameTime: number;
}

// ── Save / settings ───────────────────────────────────────────────────────────

export interface Skin {
  id: string; name: string; color: string; glow: string;
  innerColor: string; unlockScore: number; coinCost: number; locked: boolean;
}
export interface LeaderboardEntry { rank: number; score: number; date: string; skinId: string; }
export interface Settings { musicEnabled: boolean; sfxEnabled: boolean; hapticsEnabled: boolean; }
export interface SaveData {
  bestScore: number;
  totalCoins: number;
  unlockedSkins: string[];
  selectedSkin: string;
  leaderboard: LeaderboardEntry[];
  settings: Settings;
  lastDailyDate: string | null;
  bestDailyScore: number;
}