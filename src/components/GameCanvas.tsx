/**
 * GameCanvas — Adventure Edition
 *
 * Visual features:
 *  - 3-layer parallax star field (far nebula / mid / near-bright)
 *  - Zone-tinted sky overlay
 *  - Power-up orbs with glow rings
 *  - Portal obstacles with teleport entry/exit markers
 *  - Rotating tunnel obstacle
 *  - Magnet pad field visualisation
 *  - Speed lines at high speed
 *  - Vignette that deepens with speed
 *  - Chromatic aberration on death flash
 *  - Floating near-miss / warp texts
 *  - Death particle burst
 *  - Shield ring on player when active
 *  - Slow-mo blur ring effect
 *  - Portal warp cyan flash overlay
 *  - Boss warning red pulse overlay
 */
import React, { useMemo } from 'react';
import {
  Canvas, Circle, Path, Rect, Group,
  RadialGradient, LinearGradient, BlurMask,
  Fill, Skia, vec, Line,
} from '@shopify/react-native-skia';
import { StyleSheet } from 'react-native';

import type { GameState } from '../game/types';
import {
  COLORS, PHYSICS, GAME, COIN,
  POWERUPS, ZONE_TINTS, SKINS,
} from '../game/config';

interface Props {
  state: GameState;
  screenWidth: number;
  screenHeight: number;
}

export const GameCanvas: React.FC<Props> = ({
  state, screenWidth: W, screenHeight: H,
}) => {
  const {
    ball, obstacles, coins, powerUps, deathParticles,
    floatingTexts, starLayers, worldX, flashTimer,
    shakeX, shakeY, portalFlashTimer, bossWarningTimer,
    activePowerUp, speed,
  } = state;

  const bx = W * PHYSICS.ballX;
  const skin = SKINS.find((s) => s.id === ball.skinId) ?? SKINS[0];
  const now = Date.now();

  // Invincibility flicker
  const visible = ball.invincible <= 0 || Math.sin(now * 0.025) > 0;

  // ── Memoised spike paths ──────────────
  const topSpikePath = useMemo(() => {
    const p = Skia.Path.Make();
    const sw = GAME.spikeWidth, sh = PHYSICS.minY;
    const n = Math.ceil(W / sw) + 3;
    for (let i = -1; i < n; i++) {
      const x = i * sw;
      p.moveTo(x, 0); p.lineTo(x + sw / 2, sh); p.lineTo(x + sw, 0); p.close();
    }
    return p;
  }, [W]);

  const botSpikePath = useMemo(() => {
    const p = Skia.Path.Make();
    const sw = GAME.spikeWidth, sy = H - PHYSICS.maxYOffset;
    const n = Math.ceil(W / sw) + 3;
    for (let i = -1; i < n; i++) {
      const x = i * sw;
      p.moveTo(x, H); p.lineTo(x + sw / 2, sy); p.lineTo(x + sw, H); p.close();
    }
    return p;
  }, [W, H]);

  // ── Visual state calculations ─────────
  const flashAlpha = Math.min(flashTimer / 0.18, 1) * 0.72;
  const portalAlpha = Math.min(portalFlashTimer / 0.12, 1) * 0.55;
  const bossAlpha = bossWarningTimer > 1.5 ? Math.sin(now * 0.012) * 0.5 + 0.5 : 0;
  const speedFrac = Math.max(0, (speed - GAME.initialSpeed) / (GAME.maxSpeed - GAME.initialSpeed));
  const vignette = speedFrac * 0.55;
  const speedLines = speed > 480;
  const zoneTint = ZONE_TINTS[state.zoneName] ?? 'transparent';

  return (
    <Canvas style={StyleSheet.absoluteFill}>
      {/* ── Background ─────────────────── */}
      <Fill color={COLORS.background} />
      <Rect x={0} y={0} width={W} height={H}>
        <RadialGradient
          c={vec(W * 0.5, H * 0.45)} r={H * 0.75}
          colors={[COLORS.backgroundMid, COLORS.background]}
        />
      </Rect>

      {/* Zone tint */}
      {zoneTint !== 'transparent' && (
        <Rect x={0} y={0} width={W} height={H} color={zoneTint} />
      )}

      {/* ── Star layers ────────────────── */}
      {/* Far — large soft nebula blobs */}
      {starLayers[0].stars.map((s, i) => (
        <Circle key={`n${i}`} cx={s.x} cy={s.y} r={s.size * 7}
          color={`rgba(70,0,130,${s.opacity * 0.18})`} />
      ))}
      {/* Mid stars */}
      {starLayers[1].stars.map((s, i) => (
        <Circle key={`m${i}`} cx={s.x} cy={s.y} r={s.size}
          color={`rgba(200,210,255,${s.opacity * starLayers[1].baseOpacity})`} />
      ))}
      {/* Near bright */}
      {starLayers[2].stars.map((s, i) => (
        <Circle key={`f${i}`} cx={s.x} cy={s.y} r={s.size}
          color={`rgba(255,255,255,${s.opacity * starLayers[2].baseOpacity})`} />
      ))}

      {/* ── Speed lines ────────────────── */}
      {speedLines && Array.from({ length: 9 }, (_, i) => {
        const py = PHYSICS.minY + (i / 9) * (H - PHYSICS.minY - PHYSICS.maxYOffset);
        const len = speedFrac * 90;
        const a = (speedFrac - 0.3) * 0.35;
        return (
          <Line key={`sl${i}`}
            p1={vec(0, py + Math.sin(i * 1.4) * 18)}
            p2={vec(len, py + Math.sin(i * 1.4) * 18)}
            color={`rgba(255,255,255,${a})`}
            strokeWidth={0.6}
          />
        );
      })}

      {/* ── Shake group ────────────────── */}
      <Group transform={[{ translateX: shakeX }, { translateY: shakeY }]}>

        {/* ── Obstacles ──────────────────── */}
        {obstacles.map((obs) => {
          const sx = obs.worldX - worldX;
          if (sx > W + 160 || sx + obs.width < -160) return null;

          /* Wall */
          if (obs.type === 'wall') {
            const topH = obs.wallGapTop ?? 0;
            const botY = obs.wallGapBottom ?? H;
            const botH = H - botY;
            return (
              <Group key={obs.id}>
                <Rect x={sx - 10} y={0} width={obs.width + 20} height={topH} color="rgba(136,0,204,0.06)" />
                <Rect x={sx} y={0} width={obs.width} height={topH}>
                  <LinearGradient start={vec(sx, 0)} end={vec(sx + obs.width, 0)} colors={[COLORS.wallGlow, COLORS.wallColor]} />
                </Rect>
                <Rect x={sx - 10} y={botY} width={obs.width + 20} height={botH} color="rgba(136,0,204,0.06)" />
                <Rect x={sx} y={botY} width={obs.width} height={botH}>
                  <LinearGradient start={vec(sx, botY)} end={vec(sx + obs.width, botY)} colors={[COLORS.wallGlow, COLORS.wallColor]} />
                </Rect>
              </Group>
            );
          }

          /* Lasers */
          const isLaser = obs.type === 'laser_static' || obs.type === 'laser_blink' || obs.type === 'laser_move';
          if (isLaser && obs.isVisible !== false) {
            const ly = obs.laserY ?? H * 0.5;
            const bv = obs.type === 'laser_blink' ? (obs.isVisible ? 1 : 0) : 1;
            if (bv === 0) return null;
            return (
              <Group key={obs.id} opacity={bv}>
                <Rect x={0} y={ly - 1} width={W} height={2} color="rgba(255,0,0,0.04)" />
                <Rect x={sx} y={ly - 3} width={W} height={6} color={`rgba(255,30,30,0.82)`} />
                <Rect x={sx} y={ly - 3} width={W} height={6} color="rgba(255,30,30,0.28)">
                  <BlurMask blur={7} style="outer" />
                </Rect>
                <Circle cx={sx} cy={ly} r={9} color="rgba(255,60,60,0.9)">
                  <BlurMask blur={6} style="outer" />
                </Circle>
                <Circle cx={sx} cy={ly} r={4.5} color="rgba(255,210,210,1)" />
              </Group>
            );
          }

          /* Rotating tunnel */
          if (obs.type === 'tunnel_rotate') {
            const R = obs.tunnelRadius ?? 80;
            const cx = sx + R;
            const cy = H * 0.5;
            const gapDeg = obs.tunnelGapDeg ?? 75;
            const angle = obs.tunnelAngle ?? 0;
            const gapRad = gapDeg * Math.PI / 180;

            const arcPath = Skia.Path.Make();
            arcPath.addArc(
              { x: cx - R, y: cy - R, width: R * 2, height: R * 2 },
              ((angle + gapRad / 2) * 180 / Math.PI),
              (360 - gapDeg)
            );

            return (
              <Group key={obs.id}>
                <Circle cx={cx} cy={cy} r={R + 10} color="rgba(0,255,136,0.05)">
                  <BlurMask blur={14} style="outer" />
                </Circle>
                <Path path={arcPath} color={COLORS.tunnelColor} style="stroke" strokeWidth={14} strokeCap="round" />
                <Path path={arcPath} color="rgba(0,255,136,0.2)" style="stroke" strokeWidth={24} strokeCap="round">
                  <BlurMask blur={8} style="outer" />
                </Path>
                {/* Gap indicator dots */}
                {[0, 1].map((side) => {
                  const a = angle + (side === 0 ? -gapRad / 2 : gapRad / 2);
                  const ax = cx + Math.cos(a) * (R + 18);
                  const ay = cy + Math.sin(a) * (R + 18);
                  return <Circle key={side} cx={ax} cy={ay} r={4} color="rgba(0,255,136,0.55)" />;
                })}
                <Circle cx={cx} cy={cy} r={R * 0.18} color={COLORS.tunnelColor} opacity={0.6} />
              </Group>
            );
          }

          /* Magnet pad */
          if (obs.type === 'magnet_pad') {
            const active = obs.magnetOnPhase;
            const r = obs.magnetRadius ?? 90;
            const pulse = (Math.sin(now * 0.005) + 1) * 0.5;
            return (
              <Group key={obs.id}>
                {active && (
                  <Circle cx={sx} cy={H * 0.5} r={r} color={`rgba(255,170,0,${0.10 + pulse * 0.07})`}>
                    <BlurMask blur={20} style="outer" />
                  </Circle>
                )}
                <Rect x={sx - 6} y={PHYSICS.minY} width={12} height={H - PHYSICS.minY - PHYSICS.maxYOffset}
                  color={active ? `rgba(255,170,0,${0.55 + pulse * 0.3})` : 'rgba(100,70,0,0.22)'} />
                <Circle cx={sx} cy={H * 0.5} r={6} color={active ? COLORS.magnetColor : 'rgba(100,70,0,0.4)'} />
              </Group>
            );
          }

          /* Portal */
          if (obs.type === 'portal' && !obs.portalUsed) {
            const entryY = obs.laserY ?? H * 0.5;
            const exitY = obs.portalExitY ?? H * 0.5;
            const pulse2 = (Math.sin(now * 0.008) + 1) * 0.5;
            return (
              <Group key={obs.id}>
                {/* Entry portal */}
                <Circle cx={sx} cy={entryY} r={18 + pulse2 * 5}
                  color={`rgba(0,255,200,${0.12 + pulse2 * 0.1})`}>
                  <BlurMask blur={12} style="outer" />
                </Circle>
                <Circle cx={sx} cy={entryY} r={14} color="transparent"
                  style="stroke" strokeWidth={2.5} />
                <Circle cx={sx} cy={entryY} r={14}
                  color={`rgba(0,255,200,${0.7 + pulse2 * 0.3})`}
                  style="stroke" strokeWidth={2} />
                <Circle cx={sx} cy={entryY} r={6} color={COLORS.portalColor} />
                {/* Dashed link to exit Y */}
                <Line p1={vec(sx + 16, entryY)} p2={vec(sx + 32, exitY)}
                  color="rgba(0,255,200,0.18)" strokeWidth={1} />
                {/* Exit marker */}
                <Circle cx={sx + 36} cy={exitY} r={7}
                  color="rgba(0,255,200,0.35)" style="stroke" strokeWidth={1.5} />
              </Group>
            );
          }

          return null;
        })}

        {/* ── Coins ──────────────────────── */}
        {coins.map((c) => {
          const sx = c.worldX - worldX;
          if (sx > W + 60 || sx < -60) return null;
          const glow = (Math.sin(c.glowPhase) + 1) * 0.5;
          const or = c.radius + 3 + glow * 4;
          return (
            <Group key={c.id}>
              <Circle cx={sx} cy={c.y} r={or} color={`rgba(255,215,0,${0.08 + glow * 0.1})`}>
                <BlurMask blur={8} style="outer" />
              </Circle>
              <Circle cx={sx} cy={c.y} r={c.radius}>
                <RadialGradient
                  c={vec(sx - c.radius * 0.3, c.y - c.radius * 0.35)} r={c.radius * 1.5}
                  colors={[COIN.innerColor, COIN.glowColor, '#b87000']}
                />
              </Circle>
              <Circle cx={sx - c.radius * 0.28} cy={c.y - c.radius * 0.28} r={c.radius * 0.3}
                color={`rgba(255,255,180,${0.5 + glow * 0.35})`} />
            </Group>
          );
        })}

        {/* ── Power-up orbs ──────────────── */}
        {powerUps.map((p) => {
          const sx = p.worldX - worldX;
          if (sx > W + 60 || sx < -60) return null;
          const def = POWERUPS.find((pw) => pw.id === p.kind);
          if (!def) return null;
          const pulse = (Math.sin(p.glowPhase) + 1) * 0.5;
          const r = 14 + pulse * 4;

          return (
            <Group key={p.id}>
              {/* Rotating outer ring */}
              <Circle cx={sx} cy={p.y} r={r + 8} color={`${def.glow}18`}>
                <BlurMask blur={14} style="outer" />
              </Circle>
              <Circle cx={sx} cy={p.y} r={r} color="transparent"
                style="stroke" strokeWidth={2} />
              <Circle cx={sx} cy={p.y} r={r} color={`${def.color}88`}
                style="stroke" strokeWidth={1.5} />
              {/* Core */}
              <Circle cx={sx} cy={p.y} r={10} color={def.color}>
                <RadialGradient
                  c={vec(sx - 3, p.y - 3)} r={12}
                  colors={['rgba(255,255,255,0.6)', def.color]}
                />
              </Circle>
            </Group>
          );
        })}

        {/* ── Death particles ─────────────── */}
        {deathParticles.map((p) => {
          const t = 1 - p.life / p.maxLife;
          const a = (1 - t) * 0.88;
          return (
            <Circle key={p.id} cx={p.x} cy={p.y}
              r={p.size * (1 - t * 0.6)}
              color={`rgba(${p.r},${p.g},${p.b},${a})`} />
          );
        })}

        {/* ── Ball trail ─────────────────── */}
        {visible && ball.trailPositions.map((ty, i) => {
          const a = (1 - i / GAME.trailLength) * 0.3;
          const r = ball.radius * (1 - i / GAME.trailLength) * 0.65;
          return r < 2 ? null : (
            <Circle key={i} cx={bx - i * 4.5} cy={ty} r={r}
              color={`rgba(0,190,255,${a})`} />
          );
        })}

        {/* ── Ball ───────────────────────── */}
        {visible && (
          <>
            {/* Shadow */}
            <Circle cx={bx + 2} cy={ball.y + ball.radius * 0.65}
              r={ball.radius * 0.55} color="rgba(0,0,0,0.3)" />
            {/* Glow */}
            <Circle cx={bx} cy={ball.y} r={ball.radius + 16} color="rgba(0,70,170,0.08)" />
            {/* Body */}
            <Circle cx={bx} cy={ball.y} r={ball.radius}>
              <RadialGradient
                c={vec(bx - ball.radius * 0.33, ball.y - ball.radius * 0.33)}
                r={ball.radius * 1.3}
                colors={[skin.innerColor, skin.color, skin.glow]}
              />
            </Circle>
            {/* Highlight */}
            <Circle cx={bx - ball.radius * 0.32} cy={ball.y - ball.radius * 0.32}
              r={ball.radius * 0.26} color="rgba(255,255,255,0.44)" />

            {/* Gravity direction arrow */}
            {(() => {
              const d = ball.gravityDir, hw = 5, hh = 6;
              const ax = bx, ay = ball.y + d * (ball.radius + 9);
              const p = Skia.Path.Make();
              p.moveTo(ax, ay + d * hh); p.lineTo(ax - hw, ay); p.lineTo(ax + hw, ay); p.close();
              return <Path path={p} color="rgba(255,255,255,0.38)" />;
            })()}

            {/* Shield ring */}
            {activePowerUp?.kind === 'shield' && (
              <Circle cx={bx} cy={ball.y} r={ball.radius + 8}
                color={`rgba(0,170,255,${0.2 + Math.sin(now * 0.015) * 0.12})`}>
                <BlurMask blur={5} style="outer" />
              </Circle>
            )}

            {/* Slow-mo aura */}
            {activePowerUp?.kind === 'slowmo' && (
              <Circle cx={bx} cy={ball.y} r={ball.radius + 12}
                color={`rgba(170,0,255,${0.15 + Math.sin(now * 0.008) * 0.1})`}>
                <BlurMask blur={8} style="outer" />
              </Circle>
            )}

            {/* Invincibility ring */}
            {ball.invincible > 0 && (
              <Circle cx={bx} cy={ball.y}
                r={ball.radius + 6 + Math.sin(now * 0.02) * 2}
                color={`rgba(255,255,0,0.18)`}>
                <BlurMask blur={4} style="outer" />
              </Circle>
            )}
          </>
        )}

      </Group>{/* end shake group */}

      {/* ── Spike strips ───────────────── */}
      <Path path={topSpikePath} color={COLORS.spikeNeon} />
      <Path path={topSpikePath} color="rgba(255,45,126,0.14)">
        <BlurMask blur={10} style="outer" />
      </Path>
      <Rect x={0} y={0} width={W} height={4} color={COLORS.spikeGlow} />

      <Path path={botSpikePath} color={COLORS.spikeNeon} />
      <Path path={botSpikePath} color="rgba(255,45,126,0.14)">
        <BlurMask blur={10} style="outer" />
      </Path>
      <Rect x={0} y={H - 4} width={W} height={4} color={COLORS.spikeGlow} />

      {/* ── Speed vignette ─────────────── */}
      {vignette > 0 && (
        <Rect x={0} y={0} width={W} height={H}>
          <RadialGradient
            c={vec(W * 0.5, H * 0.5)} r={Math.max(W, H) * 0.72}
            colors={['transparent', `rgba(0,0,0,${vignette})`]}
          />
        </Rect>
      )}

      {/* ── Floating texts ─────────────── */}
      {floatingTexts.map((ft) => {
        const rise = (1 - ft.life) * 38;
        const opacity = Math.min(ft.life * 2, 1);
        // Skia doesn't have a Text element without a loaded font,
        // so we approximate with small glowing circles spelling the gist
        // — replace with <SkiaText> once you have a font loaded.
        // For now, render a coloured pill as placeholder:
        return (
          <Group key={ft.id} opacity={opacity}
            transform={[{ translateY: -rise }]}>
            <Rect x={ft.x - 4} y={ft.y - 10} width={ft.text.length * 7 + 8} height={20}
              color={`${ft.color}33`} />
            <Rect x={ft.x - 4} y={ft.y - 10} width={ft.text.length * 7 + 8} height={20}
              color="transparent" style="stroke" strokeWidth={1}>
            </Rect>
          </Group>
        );
      })}

      {/* ── Chromatic aberration on death ── */}
      {flashAlpha > 0.4 && (
        <>
          <Circle cx={bx - 5} cy={ball.y} r={ball.radius}
            color={`rgba(255,0,0,${(flashAlpha - 0.4) * 0.6})`} />
          <Circle cx={bx + 5} cy={ball.y} r={ball.radius}
            color={`rgba(0,80,255,${(flashAlpha - 0.4) * 0.6})`} />
        </>
      )}

      {/* ── Death flash ────────────────── */}
      {flashAlpha > 0 && (
        <Rect x={0} y={0} width={W} height={H}
          color={`rgba(255,0,50,${flashAlpha})`} />
      )}

      {/* ── Portal teleport flash ──────── */}
      {portalAlpha > 0 && (
        <Rect x={0} y={0} width={W} height={H}
          color={`rgba(0,255,200,${portalAlpha})`} />
      )}

      {/* ── Boss warning red pulse ──────── */}
      {bossAlpha > 0 && (
        <Rect x={0} y={0} width={W} height={H}
          color={`rgba(255,0,0,${bossAlpha * 0.18})`} />
      )}
    </Canvas>
  );
};