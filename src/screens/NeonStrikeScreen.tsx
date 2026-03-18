/**
 * NeonStrikeScreen
 *
 * Full game screen. Uses:
 *  - NeonStrikeGame (engine-powered game logic)
 *  - VirtualJoystick + ActionButton from rn-game-engine
 *  - NeonStrikeCanvas (Skia rendering)
 *  - Native RN views for HUD + overlays
 */
import React, {
    useEffect, useRef, useState, useCallback, useMemo,
} from 'react';
import {
    View, Text, TouchableOpacity,
    StyleSheet, Animated, Dimensions, StatusBar,
} from 'react-native';
import { VirtualJoystick, ActionButton } from 'rn-game-engine';

import { NeonStrikeCanvas } from '../components/NeonStrikeCanvas';
import { NeonStrikeGame } from '../game/neon-strike/NeonStrikeGame';
import type { NSGameSnapshot } from '../game/neon-strike/types';
import { NS_COLORS, WAVES } from '../game/neon-strike/config';

const { width: W, height: H } = Dimensions.get('window');

// Generate fixed stars once
const STARS = Array.from({ length: 80 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: Math.random() * 1.8 + 0.3,
    a: Math.random() * 0.5 + 0.1,
}));

interface NeonStrikeScreenProps {
    onExit: () => void;
}

export const NeonStrikeScreen: React.FC<NeonStrikeScreenProps> = ({ onExit }) => {
    const gameRef = useRef<NeonStrikeGame | null>(null);
    const [snap, setSnap] = useState<NSGameSnapshot>({
        status: 'countdown', score: 0, wave: 1,
        totalWaves: WAVES.length,
        playerHp: 100, playerMaxHp: 100,
        enemiesLeft: 0, countdown: 3,
        waveClearTimer: 0, items: [],
    });

    // Animated values for overlays
    const overlayOpacity = useRef(new Animated.Value(0)).current;
    const scoreScale = useRef(new Animated.Value(1)).current;
    const prevScoreRef = useRef(0);

    // ── Init game ─────────────────────────────────────────────────────────────
    useEffect(() => {
        const game = new NeonStrikeGame(W, H);

        game.onSnapshot = (s) => {
            setSnap({ ...s });

            // Score pop
            if (s.score !== prevScoreRef.current) {
                prevScoreRef.current = s.score;
                Animated.sequence([
                    Animated.timing(scoreScale, { toValue: 1.4, duration: 80, useNativeDriver: true }),
                    Animated.spring(scoreScale, { toValue: 1, useNativeDriver: true, tension: 200, friction: 8 }),
                ]).start();
            }
        };

        gameRef.current = game;
        game.start();

        return () => {
            game.destroy();
            gameRef.current = null;
        };
    }, []);

    // ── Input handlers ────────────────────────────────────────────────────────
    const handleJoystick = useCallback(({ x, y }: { x: number; y: number }) => {
        gameRef.current?.setJoystick(x, y);
    }, []);

    const handleJoystickRelease = useCallback(() => {
        gameRef.current?.setJoystick(0, 0);
    }, []);

    const handleFirePress = useCallback(() => {
        gameRef.current?.setFirePressed(true);
    }, []);

    const handleFireRelease = useCallback(() => {
        gameRef.current?.setFirePressed(false);
    }, []);

    // ── Overlays ──────────────────────────────────────────────────────────────
    const isDead = snap.status === 'dead';
    const isVictory = snap.status === 'victory';
    const isClear = snap.status === 'wave_clear';
    const isCountdown = snap.status === 'countdown' && snap.countdown > 0;

    // HP bar color
    const hpFrac = snap.playerHp / snap.playerMaxHp;
    const hpColor = hpFrac > 0.5 ? NS_COLORS.hpGreen : hpFrac > 0.25 ? NS_COLORS.hpYellow : NS_COLORS.hpRed;

    return (
        <View style={styles.root}>
            <StatusBar hidden />

            {/* ── Skia game canvas ─────────────────────── */}
            <NeonStrikeCanvas items={snap.items} W={W} H={H} stars={STARS} />

            {/* ── HUD ──────────────────────────────────── */}
            {snap.status === 'playing' || snap.status === 'wave_clear' ? (
                <View style={styles.hud} pointerEvents="none">
                    {/* Score */}
                    <Animated.Text style={[styles.score, { transform: [{ scale: scoreScale }] }]}>
                        {snap.score}
                    </Animated.Text>

                    {/* Wave + enemies */}
                    <Text style={styles.waveText}>
                        WAVE {snap.wave}/{snap.totalWaves}  ·  {snap.enemiesLeft} enemies
                    </Text>

                    {/* Player HP bar */}
                    <View style={styles.hpBar}>
                        <View style={[styles.hpFill, { width: `${Math.max(0, hpFrac * 100)}%`, backgroundColor: hpColor }]} />
                    </View>
                </View>
            ) : null}

            {/* ── Controls ─────────────────────────────── */}
            {(snap.status === 'playing' || snap.status === 'wave_clear') && (
                <View style={styles.controls} pointerEvents="box-none">
                    {/* Left joystick — movement */}
                    <VirtualJoystick
                        size={130}
                        mode="analog"
                        onMove={handleJoystick}
                        onRelease={handleJoystickRelease}
                        ringColor="rgba(0,230,255,0.15)"
                        knobColor="rgba(0,230,255,0.55)"
                    />

                    {/* Right button — fire */}
                    <ActionButton
                        label="FIRE"
                        size={80}
                        color="rgba(255,45,126,0.75)"
                        onPress={handleFirePress}
                        onRelease={handleFireRelease}
                    />
                </View>
            )}

            {/* ── Countdown overlay ─────────────────────── */}
            {isCountdown && (
                <View style={styles.centreOverlay} pointerEvents="none">
                    <Text style={styles.countdownNum}>{snap.countdown}</Text>
                    <Text style={styles.countdownSub}>GET READY</Text>
                </View>
            )}

            {/* ── Wave clear banner ─────────────────────── */}
            {isClear && (
                <View style={styles.centreOverlay} pointerEvents="none">
                    <Text style={styles.waveClearText}>WAVE {snap.wave} CLEAR!</Text>
                    <Text style={styles.waveClearSub}>Next wave in {Math.ceil(snap.waveClearTimer)}s</Text>
                </View>
            )}

            {/* ── Game Over ─────────────────────────────── */}
            {isDead && (
                <View style={styles.fullOverlay}>
                    <Text style={styles.gameOverTitle}>GAME OVER</Text>
                    <Text style={styles.finalScore}>{snap.score}</Text>
                    <Text style={styles.finalLabel}>SCORE</Text>
                    <View style={styles.overlayButtons}>
                        <TouchableOpacity style={styles.retryBtn} onPress={() => {
                            gameRef.current?.destroy();
                            const g = new NeonStrikeGame(W, H);
                            g.onSnapshot = (s) => setSnap({ ...s });
                            gameRef.current = g;
                            g.start();
                        }}>
                            <Text style={styles.retryText}>RETRY</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.menuBtn} onPress={onExit}>
                            <Text style={styles.menuText}>MENU</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}

            {/* ── Victory ───────────────────────────────── */}
            {isVictory && (
                <View style={styles.fullOverlay}>
                    <Text style={styles.victoryTitle}>VICTORY!</Text>
                    <Text style={styles.finalScore}>{snap.score}</Text>
                    <Text style={styles.finalLabel}>FINAL SCORE</Text>
                    <TouchableOpacity style={styles.retryBtn} onPress={onExit}>
                        <Text style={styles.retryText}>MAIN MENU</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* Pause / exit button */}
            {snap.status === 'playing' && (
                <TouchableOpacity style={styles.pauseBtn} onPress={onExit}>
                    <Text style={styles.pauseText}>✕</Text>
                </TouchableOpacity>
            )}
        </View>
    );
};

// ─────────────────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: NS_COLORS.bg,
    },
    hud: {
        position: 'absolute',
        top: 20,
        left: 0,
        right: 0,
        alignItems: 'center',
        gap: 4,
    },
    score: {
        fontSize: 36,
        fontWeight: '900',
        color: '#ffffff',
        letterSpacing: 3,
        textShadowColor: NS_COLORS.player,
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 10,
    },
    waveText: {
        fontSize: 11,
        color: NS_COLORS.uiMuted,
        letterSpacing: 3,
    },
    hpBar: {
        width: 160,
        height: 6,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: 3,
        overflow: 'hidden',
        marginTop: 4,
    },
    hpFill: {
        height: '100%',
        borderRadius: 3,
    },
    controls: {
        position: 'absolute',
        bottom: 36,
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        paddingHorizontal: 36,
    },
    centreOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 10,
    },
    countdownNum: {
        fontSize: 120,
        fontWeight: '900',
        color: '#ffffff',
        opacity: 0.85,
        textShadowColor: NS_COLORS.player,
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 30,
    },
    countdownSub: {
        fontSize: 14,
        fontWeight: '700',
        color: NS_COLORS.uiMuted,
        letterSpacing: 5,
    },
    waveClearText: {
        fontSize: 38,
        fontWeight: '900',
        color: '#ffffff',
        letterSpacing: 3,
        textShadowColor: '#7744ff',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 16,
    },
    waveClearSub: {
        fontSize: 13,
        color: NS_COLORS.uiMuted,
        letterSpacing: 2,
    },
    fullOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(5,2,15,0.88)',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 10,
    },
    gameOverTitle: {
        fontSize: 46,
        fontWeight: '900',
        color: NS_COLORS.enemyGrunt,
        letterSpacing: 4,
        textShadowColor: NS_COLORS.enemyGrunt,
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 18,
    },
    victoryTitle: {
        fontSize: 46,
        fontWeight: '900',
        color: '#ffd700',
        letterSpacing: 4,
        textShadowColor: '#ffd700',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 18,
    },
    finalScore: {
        fontSize: 64,
        fontWeight: '900',
        color: '#ffffff',
        letterSpacing: 2,
        marginTop: 8,
    },
    finalLabel: {
        fontSize: 12,
        color: NS_COLORS.uiMuted,
        letterSpacing: 4,
    },
    overlayButtons: {
        flexDirection: 'row',
        gap: 16,
        marginTop: 16,
    },
    retryBtn: {
        backgroundColor: NS_COLORS.uiPrimary ?? '#ff2d7e',
        paddingHorizontal: 44,
        paddingVertical: 16,
        borderRadius: 8,
        shadowColor: '#ff2d7e',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.7,
        shadowRadius: 12,
        elevation: 8,
    },
    retryText: {
        fontSize: 18,
        fontWeight: '900',
        color: '#fff',
        letterSpacing: 3,
    },
    menuBtn: {
        borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.3)',
        paddingHorizontal: 28,
        paddingVertical: 16,
        borderRadius: 8,
        backgroundColor: 'rgba(20,6,50,0.5)',
    },
    menuText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#fff',
        letterSpacing: 2,
    },
    pauseBtn: {
        position: 'absolute',
        top: 18,
        right: 18,
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    pauseText: {
        fontSize: 16,
        color: 'rgba(255,255,255,0.5)',
        fontWeight: '700',
    },
});

// ── Add uiPrimary to NS_COLORS if missing ──
declare module '../game/neon-strike/config' {
    interface NSColorsExtended {
        uiPrimary?: string;
    }
}