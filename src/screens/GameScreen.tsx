/**
 * GameScreen v4 — Adventure Edition
 *
 * New HUD elements:
 *  - ComboDisplay (bottom-left): multiplier + combo chain + drain timer
 *  - PowerUpBar (bottom-centre): active power-up label + timer
 *  - Boss warning banner: flashes on boss wave trigger
 *  - Multiplied score colour (gold at ×2, orange at ×3, pink at ×5)
 *  - Floating text: near-miss, power-up label (rendered in Skia GameCanvas)
 *  - Speed lines + vignette (rendered in Skia GameCanvas)
 */
import React, { useEffect, useRef, useCallback, useState } from 'react';
import {
  View, Text, TouchableWithoutFeedback,
  StyleSheet, Dimensions, Animated, StatusBar,
} from 'react-native';

import { GameCanvas } from '../components/GameCanvas';
import { MilestoneBanner } from '../components/MilestoneBanner';
import { CoinCounter } from '../components/CoinCounter';
import { ComboDisplay } from '../components/ComboDisplay';
import { PowerUpBar } from '../components/PowerUpbar';
import {
  createInitialState, updateGame,
  flipGravity, startGame,
} from '../game/engine';
import type { GameState } from '../game/types';
import { COLORS, GAME } from '../game/config';
import type { Skin } from '../game/types';
import { AudioManager, SFX } from '../game/AudioManager';
import { HapticsManager } from '../game/HapticsManager';

const { width: W, height: H } = Dimensions.get('window');

const MULTIPLIER_SCORE_COLORS: Record<number, string> = {
  1: '#ffffff',
  2: '#ffd700',
  3: '#ff8800',
  5: '#ff2d7e',
};

interface GameScreenProps {
  skin: Skin;
  bestScore: number;
  sfxEnabled: boolean;
  hapticsEnabled: boolean;
  isDaily?: boolean;
  randomFn?: () => number;
  onGameOver: (score: number, best: number, coins: number) => void;
}

export const GameScreen: React.FC<GameScreenProps> = ({
  skin, bestScore, sfxEnabled, hapticsEnabled,
  isDaily = false, randomFn, onGameOver,
}) => {
  const stateRef = useRef<GameState>(
    createInitialState(W, H, skin.id, bestScore, isDaily, randomFn)
  );
  const [renderState, setRenderState] = useState<GameState>(stateRef.current);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(performance.now());

  const [countdown, setCountdown] = useState(3);
  const [started, setStarted] = useState(false);
  const [showFlip, setShowFlip] = useState(false);

  // Animated values
  const flipPromptOpacity = useRef(new Animated.Value(0)).current;
  const countdownScale = useRef(new Animated.Value(1.6)).current;
  const scoreScale = useRef(new Animated.Value(1)).current;
  const speedBarWidth = useRef(new Animated.Value(0)).current;
  const bossWarningOpacity = useRef(new Animated.Value(0)).current;
  const bossWarningScale = useRef(new Animated.Value(0.8)).current;

  // Tracking refs for side effects
  const prevCoinCount = useRef(0);
  const prevMilestone = useRef<number | null>(null);
  const prevMultiplier = useRef(1);
  const prevZoneName = useRef('');
  const prevPowerUp = useRef<string | null>(null);
  const bossShownRef = useRef(false);

  useEffect(() => {
    AudioManager.setSfxEnabled(sfxEnabled);
    HapticsManager.setEnabled(hapticsEnabled);
  }, [sfxEnabled, hapticsEnabled]);

  // ── Countdown ──────────────────────────
  useEffect(() => {
    let count = 3;
    const animateCount = () => {
      Animated.sequence([
        Animated.timing(countdownScale, { toValue: 1.6, duration: 0, useNativeDriver: true }),
        Animated.spring(countdownScale, { toValue: 1.0, useNativeDriver: true, tension: 120, friction: 8 }),
      ]).start();
    };
    animateCount();
    const tick = () => {
      count--;
      if (count > 0) {
        setCountdown(count);
        animateCount();
        setTimeout(tick, 1000);
      } else {
        setTimeout(() => {
          const newState = startGame(stateRef.current);
          stateRef.current = newState;
          setStarted(true);
          setCountdown(0);
          prevZoneName.current = newState.zoneName;

          Animated.sequence([
            Animated.timing(flipPromptOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
            Animated.delay(2200),
            Animated.timing(flipPromptOpacity, { toValue: 0, duration: 500, useNativeDriver: true }),
          ]).start(() => setShowFlip(false));
          setShowFlip(true);
          beginLoop();
        }, 800);
      }
    };
    setTimeout(tick, 1000);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, []);

  // ── Game loop ──────────────────────────
  const beginLoop = useCallback(() => {
    lastTimeRef.current = performance.now();

    const loop = () => {
      const now = performance.now();
      const delta = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;

      const current = stateRef.current;
      if (current.status !== 'playing') return;

      const next = updateGame(current, delta, W, H);
      stateRef.current = next;

      // ── Coin SFX + haptics ───────────
      if (next.coinsThisRun > prevCoinCount.current) {
        prevCoinCount.current = next.coinsThisRun;
        AudioManager.playSfx(SFX.COIN, 0.8);
        HapticsManager.medium();
      }

      // ── Power-up collect ─────────────
      if (next.activePowerUp?.kind !== prevPowerUp.current) {
        prevPowerUp.current = next.activePowerUp?.kind ?? null;
        if (next.activePowerUp) HapticsManager.success();
      }

      // ── Milestone ────────────────────
      if (next.milestoneEvent && next.milestoneEvent.score !== prevMilestone.current) {
        prevMilestone.current = next.milestoneEvent.score;
        AudioManager.playSfx(SFX.MILESTONE);
        HapticsManager.success();
      }

      // ── Boss wave warning ─────────────
      if (next.bossActive && !bossShownRef.current) {
        bossShownRef.current = true;
        Animated.parallel([
          Animated.spring(bossWarningOpacity, { toValue: 1, useNativeDriver: true, tension: 120, friction: 8 }),
          Animated.spring(bossWarningScale, { toValue: 1, useNativeDriver: true, tension: 120, friction: 8 }),
        ]).start();
        setTimeout(() => {
          Animated.parallel([
            Animated.timing(bossWarningOpacity, { toValue: 0, duration: 600, useNativeDriver: true }),
            Animated.timing(bossWarningScale, { toValue: 0.8, duration: 600, useNativeDriver: true }),
          ]).start(() => { bossShownRef.current = false; });
        }, 1200);
        HapticsManager.heavy();
      }

      // ── Multiplier change haptic ──────
      if (next.multiplier > prevMultiplier.current) {
        HapticsManager.warning();
      }
      prevMultiplier.current = next.multiplier;

      // ── Score pop ────────────────────
      if (Math.floor(next.score / 10) > Math.floor(current.score / 10)) {
        Animated.sequence([
          Animated.timing(scoreScale, { toValue: 1.3, duration: 70, useNativeDriver: true }),
          Animated.spring(scoreScale, { toValue: 1.0, useNativeDriver: true, tension: 200, friction: 8 }),
        ]).start();
      }

      // ── Speed bar ────────────────────
      const speedFrac = (next.speed - GAME.initialSpeed) / (GAME.maxSpeed - GAME.initialSpeed);
      Animated.timing(speedBarWidth, { toValue: speedFrac * W, duration: 300, useNativeDriver: false }).start();

      setRenderState({ ...next });

      if (next.status === 'dead') {
        AudioManager.playSfx(SFX.DEATH);
        HapticsManager.error();
        setTimeout(() => {
          onGameOver(next.score, Math.max(next.score, bestScore), next.coinsThisRun);
        }, 850);
        return;
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
  }, [bestScore, onGameOver]);

  // ── Tap handler ────────────────────────
  const handleTap = useCallback(() => {
    if (!started || stateRef.current.status !== 'playing') return;
    stateRef.current = flipGravity(stateRef.current);
    AudioManager.playSfx(SFX.FLIP, 0.7);
    HapticsManager.light();
  }, [started]);

  // ── Derived ────────────────────────────
  const { score, coinsThisRun, zoneName, milestoneEvent, zoneChangedAt,
    multiplier, combo, comboTimer, activePowerUp } = renderState;
  const scoreColor = MULTIPLIER_SCORE_COLORS[multiplier] ?? '#ffffff';

  return (
    <TouchableWithoutFeedback onPress={handleTap}>
      <View style={styles.root}>
        <StatusBar hidden />

        <GameCanvas state={renderState} screenWidth={W} screenHeight={H} />

        {/* Speed bar */}
        <View style={styles.speedTrack} pointerEvents="none">
          <Animated.View style={[styles.speedBar, { width: speedBarWidth }]} />
        </View>

        {/* Top HUD */}
        {started && (
          <View style={styles.hud} pointerEvents="none">
            <Animated.Text style={[styles.score, { color: scoreColor, transform: [{ scale: scoreScale }] }]}>
              {score}
            </Animated.Text>
            {multiplier > 1 && <Text style={[styles.multiplierBadge, { color: scoreColor }]}>×{multiplier}</Text>}
            <View style={styles.coinHud}><CoinCounter count={coinsThisRun} /></View>
            <Text style={styles.zoneName}>{zoneName}{isDaily ? ' · DAILY' : ''}</Text>
          </View>
        )}

        {/* Bottom HUD row */}
        {started && (
          <View style={styles.bottomHud} pointerEvents="none">
            {/* Combo */}
            <ComboDisplay combo={combo} multiplier={multiplier} comboTimer={comboTimer} />
            {/* Power-up */}
            <View style={styles.powerUpSlot}>
              <PowerUpBar activePowerUp={activePowerUp} />
            </View>
          </View>
        )}

        {/* Milestone + zone banners */}
        {started && (
          <MilestoneBanner
            event={milestoneEvent}
            zoneName={zoneName !== prevZoneName.current ? zoneName : undefined}
            zoneChangedAt={zoneChangedAt}
          />
        )}

        {/* Boss wave warning */}
        <Animated.View
          style={[styles.bossWarning, { opacity: bossWarningOpacity, transform: [{ scale: bossWarningScale }] }]}
          pointerEvents="none"
        >
          <Text style={styles.bossText}>⚠ DANGER WAVE</Text>
        </Animated.View>

        {/* Countdown */}
        {countdown > 0 && (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <View style={styles.countdownContainer}>
              <Animated.Text style={[styles.countdown, { transform: [{ scale: countdownScale }] }]}>
                {countdown}
              </Animated.Text>
            </View>
          </View>
        )}

        {/* TAP TO FLIP */}
        {showFlip && started && (
          <Animated.View style={[styles.flipPrompt, { opacity: flipPromptOpacity }]} pointerEvents="none">
            <View style={styles.flipLine} />
            <Text style={styles.flipText}>TAP TO FLIP</Text>
            <View style={styles.flipLine} />
          </Animated.View>
        )}
      </View>
    </TouchableWithoutFeedback>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  hud: { position: 'absolute', top: 16, left: 0, right: 0, alignItems: 'center', zIndex: 10 },
  score: { fontSize: 38, fontWeight: '900', letterSpacing: 2, textShadowColor: COLORS.ballNeon, textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 12 },
  multiplierBadge: { fontSize: 13, fontWeight: '900', letterSpacing: 2, marginTop: -4, opacity: 0.9 },
  zoneName: { fontSize: 10, color: 'rgba(255,255,255,0.38)', letterSpacing: 3, marginTop: 2 },
  coinHud: { position: 'absolute', right: 18, top: 6 },
  bottomHud: { position: 'absolute', bottom: 14, left: 14, right: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 10 },
  powerUpSlot: { flex: 1, alignItems: 'flex-end' },
  speedTrack: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 3, backgroundColor: 'rgba(255,255,255,0.06)' },
  speedBar: { height: 3, backgroundColor: COLORS.uiPrimary, shadowColor: COLORS.uiPrimary, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.9, shadowRadius: 6 },
  bossWarning: { position: 'absolute', top: H * 0.38, left: 0, right: 0, alignItems: 'center' },
  bossText: { fontSize: 22, fontWeight: '900', color: '#ff4444', letterSpacing: 4, textShadowColor: '#ff0000', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 16 },
  countdownContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  countdown: { fontSize: 110, fontWeight: '900', color: '#ffffff', textShadowColor: COLORS.ballNeon, textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 32, opacity: 0.88 },
  flipPrompt: { position: 'absolute', bottom: H * 0.19, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, pointerEvents: 'none' },
  flipLine: { flex: 1, height: 1.5, backgroundColor: 'rgba(255,255,255,0.38)', maxWidth: 56, marginHorizontal: 8 },
  flipText: { color: 'rgba(255,255,255,0.82)', fontSize: 12, fontWeight: '800', letterSpacing: 6, textShadowColor: COLORS.ballNeon, textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 9 },
});