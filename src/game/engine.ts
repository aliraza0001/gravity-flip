/**
 * GravityFlip Engine — Adventure Edition
 *
 * Features:
 *  - Power-ups: shield (skip death), slow-mo (0.42× speed), coin magnet
 *  - Combo + near-miss multiplier: 2×/3×/5× score chain
 *  - 3-layer parallax star field with zone tints
 *  - Boss waves every 500 pts (burst obstacle pattern)
 *  - Portal obstacle (teleport ball to new Y)
 *  - Rotating tunnel + magnet pad obstacles
 *  - Death particles + floating score texts
 *  - Daily challenge seeded-random support
 *  - Double-flip (second mid-air flip)
 */
import {
  PHYSICS, GAME, ZONES, COIN, CONTINUE, MILESTONES,
  SKINS, POWERUPS, POWERUP_CFG, COMBO,
  BOSS_TRIGGER_SCORE,
} from './config';
import type {
  GameState, BallState, Obstacle, Coin, PowerUp, ActivePowerUp,
  DeathParticle, FloatingText, Spike, StarLayer, MilestoneEvent,
} from './types';

// ─────────────────────────────────────────────────────────────────────────────
// Session state — reset each run
// ─────────────────────────────────────────────────────────────────────────────
let _obsId = 1;
let _coinId = 1;
let _partId = 1;
let _textId = 1;
let _lastObs = 0;
let _lastCoin = 0;
let _lastPowerUpScore = 0;
let _rand: () => number = Math.random;

export function resetSession(startX = 0, randomFn?: () => number): void {
  _obsId = _coinId = _partId = _textId = 1;
  _lastObs = _lastCoin = _lastPowerUpScore = startX;
  _rand = randomFn ?? Math.random;
}
// Legacy alias
export { resetSession as resetObstacleCounter };

// ─────────────────────────────────────────────────────────────────────────────
// createInitialState
// ─────────────────────────────────────────────────────────────────────────────
export function createInitialState(
  W: number, H: number,
  skinId: string, bestScore: number,
  isDaily = false, randomFn?: () => number
): GameState {
  resetSession(0, randomFn);
  const y = H * 0.5;

  return {
    status: 'idle', score: 0, bestScore, rawScore: 0, multiplier: 1,
    combo: 0, comboTimer: 0, nearMissActive: false,
    coinsThisRun: 0, flipsThisRun: 0, lasersThisRun: 0,
    magnetsThisRun: 0, continuesThisRun: 0, pureRun: true,
    distance: 0, speed: GAME.initialSpeed, worldX: 0,
    ball: {
      y, vy: 0, gravityDir: 1,
      radius: PHYSICS.ballRadius, skinId,
      invincible: 0, flipsUsed: 0,
      trailPositions: Array(GAME.trailLength).fill(y),
    },
    obstacles: [], coins: [], powerUps: [],
    activePowerUp: null, deathParticles: [], floatingTexts: [],
    spikes: makeSpikes(W), starLayers: makeStarLayers(W, H),
    zoneName: ZONES[0].name, prevZoneName: ZONES[0].name, zoneChangedAt: 0,
    lastMilestoneScore: 0, milestoneEvent: null, activeMagnetId: null,
    bossActive: false, bossWarningTimer: 0,
    flashTimer: 0, shakeX: 0, shakeY: 0, shakeTimer: 0,
    portalFlashTimer: 0,
    isDaily, frameTime: 0,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// State actions
// ─────────────────────────────────────────────────────────────────────────────
export function startGame(s: GameState): GameState {
  return { ...s, status: 'playing' };
}
export function pauseGame(s: GameState): GameState {
  return s.status === 'playing' ? { ...s, status: 'paused' } : s;
}
export function resumeGame(s: GameState): GameState {
  return s.status === 'paused' ? { ...s, status: 'playing' } : s;
}

export function flipGravity(s: GameState): GameState {
  if (s.status !== 'playing') return s;

  // Double-flip: allow one extra mid-air flip
  const atBoundary = s.ball.flipsUsed === 0;
  if (!atBoundary && s.ball.flipsUsed >= 2) return s; // already used double

  const dir = s.ball.gravityDir === 1 ? -1 : 1;
  return {
    ...s,
    flipsThisRun: s.flipsThisRun + 1,
    ball: {
      ...s.ball,
      gravityDir: dir,
      vy: PHYSICS.jumpForce * dir * -0.62,
      flipsUsed: atBoundary ? 1 : s.ball.flipsUsed + 1,
    },
  };
}

export function continueAfterDeath(s: GameState, W: number, H: number): GameState {
  const y = H * CONTINUE.reviveY;
  return {
    ...s, status: 'playing', flashTimer: 0, shakeTimer: 0,
    pureRun: false, continuesThisRun: s.continuesThisRun + 1,
    deathParticles: [],
    ball: {
      ...s.ball, y, vy: 0, gravityDir: 1,
      invincible: CONTINUE.invincibleTime, flipsUsed: 0,
      trailPositions: Array(GAME.trailLength).fill(y),
    },
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// updateGame — main tick
// ─────────────────────────────────────────────────────────────────────────────
export function updateGame(
  s: GameState, delta: number, W: number, H: number
): GameState {
  if (s.status !== 'playing') return s;

  // Slow-mo power-up halves the effective delta
  const slowmo = s.activePowerUp?.kind === 'slowmo';
  const dt = Math.min(delta, 0.05) * (slowmo ? POWERUP_CFG.slowmoFactor : 1);
  const bx = W * PHYSICS.ballX;

  // ── Speed / distance / score ──────────
  const speed = Math.min(s.speed + GAME.speedIncrement * dt, GAME.maxSpeed);
  const worldX = s.worldX + speed * dt;
  const distance = s.distance + speed * dt;
  const rawScore = Math.floor(distance / 60);

  // ── Zone ─────────────────────────────
  const zone = [...ZONES].reverse().find((z) => rawScore >= z.minScore) ?? ZONES[0];
  const zoneChanged = zone.name !== s.zoneName;
  const zoneChangedAt = zoneChanged ? Date.now() : s.zoneChangedAt;

  // ── Milestone ─────────────────────────
  let { milestoneEvent, lastMilestoneScore } = s;
  if (milestoneEvent && Date.now() - milestoneEvent.timestamp > 2400) milestoneEvent = null;
  const hit = MILESTONES.find((m) => rawScore >= m.score && m.score > lastMilestoneScore);
  if (hit) {
    milestoneEvent = { score: hit.score, label: hit.label, timestamp: Date.now() };
    lastMilestoneScore = hit.score;
  }

  // ── Magnet gravity modifier ───────────
  let gravMult = 1;
  if (s.activeMagnetId !== null) {
    const mag = s.obstacles.find((o) => o.id === s.activeMagnetId);
    if (mag?.magnetOnPhase) gravMult = PHYSICS.magnetStrength;
  }

  // ── Ball physics ──────────────────────
  const grav = PHYSICS.gravity * s.ball.gravityDir * gravMult;
  let vy = Math.max(-900, Math.min(900, s.ball.vy + grav * dt));
  let by = s.ball.y + vy * dt;
  let invincible = Math.max(0, s.ball.invincible - dt);
  let flipsUsed = s.ball.flipsUsed;

  const topBound = PHYSICS.minY + PHYSICS.ballRadius;
  const botBound = H - PHYSICS.maxYOffset - PHYSICS.ballRadius;
  if (by <= topBound) { by = topBound; vy = Math.abs(vy) * 0.1; flipsUsed = 0; }
  if (by >= botBound) { by = botBound; vy = -Math.abs(vy) * 0.1; flipsUsed = 0; }

  const trail = [by, ...s.ball.trailPositions.slice(0, GAME.trailLength - 1)];
  const ball: BallState = { ...s.ball, y: by, vy, invincible, flipsUsed, trailPositions: trail };

  // ── Obstacles ─────────────────────────
  let obs = updateObstacles(s.obstacles, dt, H);
  obs = spawnObstacles(obs, worldX, rawScore, W, H, zone);

  // ── Laser dodge stat ──────────────────
  let lasersThisRun = s.lasersThisRun;
  obs.forEach((o) => {
    if (['laser_static', 'laser_blink', 'laser_move'].includes(o.type) && o.isVisible) {
      const sx = o.worldX - worldX;
      if (sx < bx - PHYSICS.ballRadius * 2 && sx > bx - PHYSICS.ballRadius * 3) lasersThisRun++;
    }
  });

  // ── Magnet proximity ──────────────────
  let activeMagnetId = s.activeMagnetId;
  let magnetsThisRun = s.magnetsThisRun;
  obs.forEach((o) => {
    if (o.type !== 'magnet_pad') return;
    const sx = o.worldX - worldX, range = (o.magnetRadius ?? 90) + PHYSICS.ballRadius;
    if (Math.abs(sx - bx) < range) {
      if (activeMagnetId !== o.id) { activeMagnetId = o.id; magnetsThisRun++; }
    } else if (activeMagnetId === o.id) { activeMagnetId = null; }
  });

  // ── Power-up update ───────────────────
  let activePowerUp: ActivePowerUp | null = s.activePowerUp
    ? { ...s.activePowerUp, timeLeft: s.activePowerUp.timeLeft - dt }
    : null;
  if (activePowerUp && activePowerUp.timeLeft <= 0) activePowerUp = null;

  // ── Coins ─────────────────────────────
  const magnetRadius = activePowerUp?.kind === 'magnet' ? POWERUP_CFG.magnetRadius : 0;
  let coins = updateCoins(s.coins, dt);
  coins = spawnCoins(coins, obs, worldX, W, H);
  let coinsThisRun = s.coinsThisRun;
  coins = coins.map((c) => {
    if (c.collected) return c;
    const sx = c.worldX - worldX;
    const dx = sx - bx, dy = c.y - by;
    const pickup = (PHYSICS.ballRadius + c.radius + 6);
    const magPick = magnetRadius > 0 ? pickup + magnetRadius : pickup;
    if (dx * dx + dy * dy < magPick ** 2) { coinsThisRun++; return { ...c, collected: true }; }
    return c;
  }).filter((c) => !c.collected && c.worldX - worldX > -160);

  // ── Power-up orbs ─────────────────────
  let powerUps = updatePowerUps(s.powerUps, dt);
  powerUps = spawnPowerUps(powerUps, rawScore, worldX, W, H);
  powerUps = powerUps.map((p) => {
    if (p.collected) return p;
    const sx = p.worldX - worldX, dx = sx - bx, dy = p.y - by;
    if (dx * dx + dy * dy < (PHYSICS.ballRadius + 22) ** 2) {
      const def = POWERUPS.find((pw) => pw.id === p.kind)!;
      activePowerUp = { kind: p.kind, timeLeft: def.duration, maxTime: def.duration };
      return { ...p, collected: true };
    }
    return p;
  }).filter((p) => !p.collected && p.worldX - worldX > -160);

  // ── Near-miss detection ───────────────
  const nearMargin = COMBO.nearMissMargin;
  let nearMiss = false;
  if (by - ball.radius < PHYSICS.minY + nearMargin) nearMiss = true;
  if (by + ball.radius > H - PHYSICS.maxYOffset - nearMargin) nearMiss = true;
  // Near-miss on wall gap edges
  obs.forEach((o) => {
    if (o.type !== 'wall') return;
    const sx = o.worldX - worldX;
    if (sx < bx - 80 || sx > bx + 80) return;
    if (Math.abs(by - (o.wallGapTop ?? 0)) < nearMargin + 8) nearMiss = true;
    if (Math.abs(by - (o.wallGapBottom ?? H)) < nearMargin + 8) nearMiss = true;
  });

  // ── Combo logic ───────────────────────
  let combo = s.combo;
  let comboTimer = Math.max(0, s.comboTimer - dt);
  let multiplier = s.multiplier;
  let floatingTexts = updateFloatingTexts(s.floatingTexts, dt);

  const newCoinCollected = coinsThisRun > s.coinsThisRun;
  const nearMissNew = nearMiss && !s.nearMissActive;

  if (newCoinCollected || nearMissNew) {
    combo++;
    comboTimer = COMBO.resetAfterMs / 1000;
    const idx = [...COMBO.thresholds].reverse().findIndex((t) => combo >= t);
    multiplier = idx >= 0 ? COMBO.multipliers[COMBO.thresholds.length - 1 - idx] : 1;

    // Floating text on near-miss
    if (nearMissNew) {
      const msg = multiplier > 1 ? `NEAR MISS ×${multiplier}!` : 'NEAR MISS!';
      const color = multiplier > 1 ? '#ffcc00' : '#00eeff';
      floatingTexts.push({ id: _textId++, text: msg, x: bx + 40, y: by - 30, life: 1.0, color });
    }
  } else if (comboTimer <= 0 && combo > 0) {
    combo = 0;
    multiplier = 1;
  }

  // ── Multiplied score ──────────────────
  const score = rawScore * multiplier;

  // ── Portal teleport ───────────────────
  let portalFlashTimer = Math.max(0, s.portalFlashTimer - dt);
  let newBy = by;
  obs = obs.map((o) => {
    if (o.type !== 'portal' || o.portalUsed) return o;
    const sx = o.worldX - worldX;
    if (Math.abs(sx - bx) < 26 && Math.abs(by - (o.laserY ?? H * 0.5)) < 26) {
      newBy = o.portalExitY ?? H * 0.5;
      portalFlashTimer = 0.35;
      floatingTexts.push({ id: _textId++, text: 'WARP!', x: bx + 30, y: newBy - 25, life: 0.9, color: '#00ffcc' });
      return { ...o, portalUsed: true };
    }
    return o;
  });
  if (newBy !== by) {
    ball.y = newBy;
    ball.vy = ball.vy * 0.3;
  }

  // ── Death particles ───────────────────
  const deathParticles = s.deathParticles
    .map((p) => ({ ...p, x: p.x + p.vx * dt, y: p.y + p.vy * dt, vy: p.vy + 400 * dt, life: p.life - dt }))
    .filter((p) => p.life > 0);

  // ── Boss wave ─────────────────────────
  const bossTick = Math.floor(rawScore / BOSS_TRIGGER_SCORE);
  const prevBossTick = Math.floor(s.rawScore / BOSS_TRIGGER_SCORE);
  const newBossWave = bossTick > prevBossTick && rawScore >= BOSS_TRIGGER_SCORE;
  let bossActive = newBossWave ? true : s.bossActive;
  let bossWarningTimer = s.bossWarningTimer;
  if (newBossWave) bossWarningTimer = 2.0;
  if (bossWarningTimer > 0) {
    bossWarningTimer = Math.max(0, bossWarningTimer - dt);
    if (bossWarningTimer <= 0) bossActive = false;
  }
  // Boss spawns extra obstacles
  if (newBossWave) obs = spawnBossPattern(obs, worldX, rawScore, W, H);

  // ── Shake ─────────────────────────────
  const shakeTimer = Math.max(0, s.shakeTimer - dt);
  let shakeX = 0, shakeY = 0;
  if (shakeTimer > 0) { const i = shakeTimer * 14; shakeX = (_rand() - 0.5) * i; shakeY = (_rand() - 0.5) * i; }

  // ── Parallax stars ────────────────────
  const starLayers = s.starLayers.map((layer) => ({
    ...layer,
    stars: layer.stars.map((st) => ({
      ...st, x: ((st.x - speed * layer.speed * dt) % W + W) % W,
    })),
  }));

  const flashTimer = Math.max(0, s.flashTimer - dt);

  // ── Collision ─────────────────────────
  const shielded = activePowerUp?.kind === 'shield';
  const collided = !shielded && invincible <= 0 && checkCollisions(ball, bx, obs, worldX, W, H);

  if (collided) {
    return {
      ...s, ball, status: 'dead',
      flashTimer: 0.45, shakeTimer: 0.55,
      shakeX: (_rand() - 0.5) * 24, shakeY: (_rand() - 0.5) * 24,
      score, rawScore, bestScore: Math.max(score, s.bestScore),
      coinsThisRun, lasersThisRun, magnetsThisRun,
      deathParticles: spawnDeathParticles(bx, by, s.ball.skinId),
      milestoneEvent: null,
    };
  }

  return {
    ...s,
    speed, worldX, distance, rawScore, score,
    multiplier, combo, comboTimer, nearMissActive: nearMiss,
    ball, obstacles: obs, coins, powerUps, activePowerUp,
    deathParticles, floatingTexts, starLayers,
    zoneName: zone.name,
    prevZoneName: zoneChanged ? s.zoneName : s.prevZoneName,
    zoneChangedAt, flashTimer, shakeX, shakeY, shakeTimer,
    coinsThisRun, lasersThisRun, magnetsThisRun, activeMagnetId,
    lastMilestoneScore, milestoneEvent,
    bossActive, bossWarningTimer,
    portalFlashTimer,
    bestScore: Math.max(score, s.bestScore),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Obstacle update
// ─────────────────────────────────────────────────────────────────────────────
function updateObstacles(obs: Obstacle[], dt: number, H: number): Obstacle[] {
  return obs.map((o) => {
    if (o.type === 'laser_blink') {
      const t = ((o.blinkTimer ?? 0) + dt) % 1.2;
      return { ...o, blinkTimer: t, isVisible: t < 0.55 };
    }
    if (o.type === 'laser_move') {
      const dir = o.laserMoveDir ?? 1;
      let ly = (o.laserY ?? H * 0.5) + 115 * dir * dt;
      const hi = PHYSICS.minY + 26, lo = H - PHYSICS.maxYOffset - 26;
      return { ...o, laserY: Math.max(hi, Math.min(lo, ly)), laserMoveDir: ly < hi ? 1 : ly > lo ? -1 : dir };
    }
    if (o.type === 'tunnel_rotate') {
      return { ...o, tunnelAngle: (o.tunnelAngle ?? 0) + (o.tunnelSpeed ?? 1.2) * dt };
    }
    if (o.type === 'magnet_pad') {
      const timer = (o.magnetTimer ?? 0) - dt;
      if (timer <= 0) {
        const on = !o.magnetOnPhase;
        return { ...o, magnetOnPhase: on, magnetTimer: (o.magnetPeriod ?? 1.8) * (on ? 0.4 : 0.6) };
      }
      return { ...o, magnetTimer: timer };
    }
    return o;
  }).filter((o) => o.worldX > -o.width - 380);
}

// ─────────────────────────────────────────────────────────────────────────────
// Obstacle spawn
// ─────────────────────────────────────────────────────────────────────────────
type OT = 'gap' | 'wall' | 'laser_static' | 'laser_blink' | 'laser_move' | 'tunnel_rotate' | 'magnet_pad' | 'portal';

function spawnObstacles(obs: Obstacle[], worldX: number, score: number, W: number, H: number, zone: typeof ZONES[0]): Obstacle[] {
  if (_lastObs < worldX - W) _lastObs = worldX;
  const gap = rand(zone.gapMin, zone.gapMax);
  if (worldX + W + 140 <= _lastObs + gap) return obs;
  const o = makeObstacle(_lastObs + gap + W, score, W, H);
  _lastObs = o.worldX;
  return [...obs, o];
}

function makeObstacle(wx: number, score: number, W: number, H: number): Obstacle {
  const pool: OT[] = score < 100 ? ['gap', 'gap', 'gap'] :
    score < 300 ? ['gap', 'gap', 'wall'] :
      score < 500 ? ['gap', 'wall', 'laser_static', 'magnet_pad', 'portal'] :
        score < 800 ? ['gap', 'wall', 'laser_static', 'laser_blink', 'magnet_pad', 'tunnel_rotate', 'portal'] :
          ['gap', 'wall', 'laser_blink', 'laser_move', 'tunnel_rotate', 'magnet_pad', 'portal'];

  const type = pool[Math.floor(_rand() * pool.length)];
  const id = _obsId++;
  const playH = H - PHYSICS.minY - PHYSICS.maxYOffset;

  switch (type) {
    case 'wall': {
      const gapH = rand(Math.max(90, 150 - score * 0.04), Math.max(130, 200 - score * 0.04));
      const gc = rand(PHYSICS.minY + gapH / 2 + 26, H - PHYSICS.maxYOffset - gapH / 2 - 26);
      return { id, type, worldX: wx, width: 30, gapCenterY: gc, gapHeight: gapH, wallGapTop: gc - gapH / 2, wallGapBottom: gc + gapH / 2, isVisible: true };
    }
    case 'laser_static':
      return { id, type, worldX: wx, width: 8, laserY: rand(PHYSICS.minY + 46, H - PHYSICS.maxYOffset - 46), isVisible: true };
    case 'laser_blink':
      return { id, type, worldX: wx, width: 8, laserY: rand(PHYSICS.minY + 46, H - PHYSICS.maxYOffset - 46), blinkTimer: _rand() * 0.8, isVisible: true };
    case 'laser_move':
      return { id, type, worldX: wx, width: 8, laserY: H * 0.5, laserMoveDir: _rand() > 0.5 ? 1 : -1, isVisible: true };
    case 'tunnel_rotate': {
      const r = Math.min(playH * 0.38, 110);
      return { id, type, worldX: wx, width: r * 2 + 16, tunnelRadius: r, tunnelGapDeg: Math.max(60, 90 - score * 0.015), tunnelAngle: _rand() * Math.PI * 2, tunnelSpeed: 0.9 + _rand() * 0.8 * (score > 800 ? 1.5 : 1) };
    }
    case 'magnet_pad':
      return { id, type, worldX: wx, width: 16, magnetRadius: 90 + _rand() * 40, magnetOnPhase: true, magnetTimer: 1.1, magnetPeriod: 1.8, magnetActive: true };
    case 'portal': {
      const entryY = rand(PHYSICS.minY + 50, H - PHYSICS.maxYOffset - 50);
      const exitY = rand(PHYSICS.minY + 50, H - PHYSICS.maxYOffset - 50);
      return { id, type, worldX: wx, width: 20, laserY: entryY, portalExitY: exitY, isVisible: true, portalUsed: false };
    }
    default:
      return { id, type: 'gap', worldX: wx, width: 1, isVisible: false };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Boss wave — spawns a burst pattern of obstacles
// ─────────────────────────────────────────────────────────────────────────────
function spawnBossPattern(obs: Obstacle[], worldX: number, score: number, W: number, H: number): Obstacle[] {
  const startX = worldX + W * 0.6;
  const playH = H - PHYSICS.minY - PHYSICS.maxYOffset;
  const extra: Obstacle[] = [];

  // Pattern A: triple laser sweep (staggered horizontally)
  for (let i = 0; i < 3; i++) {
    const ly = PHYSICS.minY + playH * (0.25 + i * 0.25);
    extra.push({
      id: _obsId++, type: 'laser_static',
      worldX: startX + i * 120, width: 8,
      laserY: ly, isVisible: true,
    });
  }

  // Pattern B: wall with narrow gap
  const gapH = Math.max(75, 110 - score * 0.02);
  const gc = H * 0.5;
  extra.push({
    id: _obsId++, type: 'wall',
    worldX: startX + 520, width: 30,
    gapCenterY: gc, gapHeight: gapH,
    wallGapTop: gc - gapH / 2, wallGapBottom: gc + gapH / 2,
    isVisible: true,
  });

  return [...obs, ...extra];
}

// ─────────────────────────────────────────────────────────────────────────────
// Collision
// ─────────────────────────────────────────────────────────────────────────────
function checkCollisions(ball: BallState, bx: number, obs: Obstacle[], worldX: number, W: number, H: number): boolean {
  const br = ball.radius, by = ball.y, f = 4;
  if (by <= PHYSICS.minY + br || by >= H - PHYSICS.maxYOffset - br) return true;

  for (const o of obs) {
    const sx = o.worldX - worldX;
    if (sx > bx + 180) break;
    if (sx + o.width < bx - 180) continue;
    const hL = bx - br + f, hR = bx + br - f;
    if (hR < sx || hL > sx + o.width) continue;

    if (o.type === 'wall') {
      if (by - br + f < (o.wallGapTop ?? 0) || by + br - f > (o.wallGapBottom ?? H)) return true;
    }
    if ((o.type === 'laser_static' || o.type === 'laser_move') && o.isVisible !== false) {
      const ly = o.laserY ?? H * 0.5;
      if (by + br - f > ly - 12 && by - br + f < ly + 12) return true;
    }
    if (o.type === 'laser_blink' && o.isVisible) {
      const ly = o.laserY ?? H * 0.5;
      if (by + br - f > ly - 12 && by - br + f < ly + 12) return true;
    }
    if (o.type === 'tunnel_rotate') {
      const R = o.tunnelRadius ?? 80;
      const cx = sx + R, cy = H * 0.5;
      const dx = bx - cx, dy = by - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > R - br + f) {
        const gapHalf = (o.tunnelGapDeg ?? 75) / 2 * Math.PI / 180;
        const angle = o.tunnelAngle ?? 0;
        const ballA = Math.atan2(dy, dx);
        let diff = ((ballA - angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (Math.abs(diff) > gapHalf) return true;
      }
      if (dist < R * 0.18) return true;
    }
    // Portal — handled in main loop (teleport not death)
  }
  return false;
}

// ─────────────────────────────────────────────────────────────────────────────
// Coins
// ─────────────────────────────────────────────────────────────────────────────
function updateCoins(c: Coin[], dt: number): Coin[] {
  return c.map((cc) => ({ ...cc, glowPhase: (cc.glowPhase + dt * 3) % (Math.PI * 2) }));
}

function spawnCoins(coins: Coin[], obs: Obstacle[], worldX: number, W: number, H: number): Coin[] {
  if (_lastCoin < worldX - W) _lastCoin = worldX;
  if (worldX + W + 100 <= _lastCoin + rand(220, 400)) return coins;
  const cwx = _lastCoin + rand(220, 400) + W;
  if (obs.some((o) => Math.abs(o.worldX - cwx) < 120) || _rand() > COIN.spawnChance) { _lastCoin = cwx; return coins; }
  const count = Math.floor(rand(2, 6));
  const cy = rand(PHYSICS.minY + 50, H - PHYSICS.maxYOffset - 50);
  const amp = rand(20, 55);
  const nc: Coin[] = Array.from({ length: count }, (_, i) => ({
    id: _coinId++, worldX: cwx + i * 38,
    y: cy + Math.sin(i * 0.85) * amp,
    radius: COIN.radius, collected: false, glowPhase: _rand() * Math.PI * 2,
  }));
  _lastCoin = cwx + count * 38;
  return [...coins, ...nc];
}

// ─────────────────────────────────────────────────────────────────────────────
// Power-ups
// ─────────────────────────────────────────────────────────────────────────────
function updatePowerUps(pups: PowerUp[], dt: number): PowerUp[] {
  return pups.map((p) => ({ ...p, glowPhase: (p.glowPhase + dt * 2.5) % (Math.PI * 2) }));
}

function spawnPowerUps(pups: PowerUp[], score: number, worldX: number, W: number, H: number): PowerUp[] {
  if (score < 80) return pups; // none in tutorial zone
  const [minGap, maxGap] = POWERUP_CFG.spawnScoreInterval;
  if (score - _lastPowerUpScore < rand(minGap, maxGap)) return pups;
  _lastPowerUpScore = score;

  const kind = POWERUPS[Math.floor(_rand() * POWERUPS.length)].id;
  const playH = H - PHYSICS.minY - PHYSICS.maxYOffset;
  pups.push({
    id: _coinId++, kind,
    worldX: worldX + W + rand(60, 140),
    y: PHYSICS.minY + rand(40, playH - 40),
    collected: false, glowPhase: _rand() * Math.PI * 2,
  });
  return pups;
}

// ─────────────────────────────────────────────────────────────────────────────
// Floating texts
// ─────────────────────────────────────────────────────────────────────────────
function updateFloatingTexts(texts: FloatingText[], dt: number): FloatingText[] {
  return texts
    .map((t) => ({ ...t, life: t.life - dt * 0.9 }))
    .filter((t) => t.life > 0);
}

// ─────────────────────────────────────────────────────────────────────────────
// Death particles
// ─────────────────────────────────────────────────────────────────────────────
function spawnDeathParticles(x: number, y: number, skinId: string): DeathParticle[] {
  const skin = SKINS.find((s) => s.id === skinId) ?? SKINS[0];
  const [r, g, b] = hexRgb(skin.color);
  return Array.from({ length: 28 }, (_, i) => {
    const angle = (i / 28) * Math.PI * 2 + _rand() * 0.4;
    const spd = rand(80, 280);
    return { id: _partId++, x, y, vx: Math.cos(angle) * spd, vy: Math.sin(angle) * spd, life: rand(0.4, 1.0), maxLife: 1.0, size: rand(3, 10), r, g, b };
  });
}

function hexRgb(h: string): [number, number, number] {
  const c = h.replace('#', '');
  return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
}

// ─────────────────────────────────────────────────────────────────────────────
// World builders
// ─────────────────────────────────────────────────────────────────────────────
function makeSpikes(W: number): Spike[] {
  const n = Math.ceil(W / GAME.spikeWidth) + 4, out: Spike[] = [];
  for (let i = 0; i < n; i++) {
    out.push({ x: i * GAME.spikeWidth, isTop: true });
    out.push({ x: i * GAME.spikeWidth, isTop: false });
  }
  return out;
}

function makeStarLayers(W: number, H: number): StarLayer[] {
  return [
    { // Far — slow nebula blobs
      stars: Array.from({ length: 35 }, () => ({ x: _rand() * W, y: _rand() * H, size: _rand() * 3 + 1.5, opacity: _rand() * 0.35 + 0.08 })),
      speed: 0.025, baseOpacity: 0.4,
    },
    { // Mid — medium stars
      stars: Array.from({ length: 55 }, () => ({ x: _rand() * W, y: _rand() * H, size: _rand() * 1.8 + 0.6, opacity: _rand() * 0.55 + 0.18 })),
      speed: 0.07, baseOpacity: 0.7,
    },
    { // Near — bright fast
      stars: Array.from({ length: 22 }, () => ({ x: _rand() * W, y: _rand() * H, size: _rand() * 2.4 + 0.8, opacity: _rand() * 0.7 + 0.3 })),
      speed: 0.16, baseOpacity: 1.0,
    },
  ];
}

function rand(a: number, b: number): number { return a + _rand() * (b - a); }