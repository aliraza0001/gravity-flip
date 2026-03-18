/**
 * ComboDisplay — shows active combo chain + multiplier
 * Fades in on combo start, pulses on increase, slides out on reset
 */
import React, { useEffect, useRef } from 'react';
import { Animated, View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../game/config';

interface ComboDisplayProps {
    combo: number;
    multiplier: number;
    comboTimer: number;
    maxComboTimer?: number;
}

const MULTIPLIER_COLORS: Record<number, string> = {
    1: '#00eeff',
    2: '#ffcc00',
    3: '#ff8800',
    5: '#ff2d7e',
};

export const ComboDisplay: React.FC<ComboDisplayProps> = ({
    combo, multiplier, comboTimer, maxComboTimer = 2.2,
}) => {
    const opacity = useRef(new Animated.Value(0)).current;
    const scale = useRef(new Animated.Value(0.8)).current;
    const prevCombo = useRef(0);

    useEffect(() => {
        if (combo > 0 && prevCombo.current === 0) {
            // Fade in
            Animated.parallel([
                Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
                Animated.spring(scale, { toValue: 1, useNativeDriver: true, tension: 180, friction: 8 }),
            ]).start();
        } else if (combo === 0 && prevCombo.current > 0) {
            // Fade out
            Animated.parallel([
                Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }),
                Animated.timing(scale, { toValue: 0.8, duration: 300, useNativeDriver: true }),
            ]).start();
        } else if (combo > prevCombo.current) {
            // Pop on increase
            Animated.sequence([
                Animated.spring(scale, { toValue: 1.3, useNativeDriver: true, tension: 260, friction: 6 }),
                Animated.spring(scale, { toValue: 1.0, useNativeDriver: true, tension: 200, friction: 8 }),
            ]).start();
        }
        prevCombo.current = combo;
    }, [combo]);

    if (combo === 0) return null;

    const timerFrac = comboTimer / maxComboTimer;
    const color = MULTIPLIER_COLORS[multiplier] ?? '#ffffff';

    return (
        <Animated.View style={[styles.root, { opacity, transform: [{ scale }] }]}>
            {/* Multiplier badge */}
            <View style={[styles.badge, { borderColor: color }]}>
                <Text style={[styles.multiplier, { color }]}>×{multiplier}</Text>
            </View>

            {/* Combo count */}
            <View style={styles.info}>
                <Text style={[styles.comboCount, { color }]}>{combo} COMBO</Text>
                {/* Timer drain bar */}
                <View style={styles.timerTrack}>
                    <Animated.View style={[styles.timerFill, {
                        width: `${timerFrac * 100}%`,
                        backgroundColor: color,
                    }]} />
                </View>
            </View>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    root: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: 'rgba(5,2,18,0.75)',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
    },
    badge: {
        borderWidth: 1.5,
        borderRadius: 6,
        paddingHorizontal: 8,
        paddingVertical: 3,
        backgroundColor: 'rgba(0,0,0,0.3)',
    },
    multiplier: {
        fontSize: 18,
        fontWeight: '900',
        letterSpacing: 1,
    },
    info: {
        gap: 3,
    },
    comboCount: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 2,
    },
    timerTrack: {
        width: 72,
        height: 3,
        backgroundColor: 'rgba(255,255,255,0.12)',
        borderRadius: 2,
        overflow: 'hidden',
    },
    timerFill: {
        height: '100%',
        borderRadius: 2,
    },
});