/**
 * PowerUpBar — shows active power-up name + drain timer
 */
import React, { useEffect, useRef } from 'react';
import { Animated, View, Text, StyleSheet } from 'react-native';
import { POWERUPS } from '../game/config';
import type { ActivePowerUp } from '../game/types';

interface PowerUpBarProps {
    activePowerUp: ActivePowerUp | null;
}

export const PowerUpBar: React.FC<PowerUpBarProps> = ({ activePowerUp }) => {
    const opacity = useRef(new Animated.Value(0)).current;
    const scale = useRef(new Animated.Value(0.7)).current;
    const prevKind = useRef<string | null>(null);

    useEffect(() => {
        const kind = activePowerUp?.kind ?? null;
        if (kind && kind !== prevKind.current) {
            opacity.setValue(0);
            scale.setValue(0.7);
            Animated.parallel([
                Animated.timing(opacity, { toValue: 1, duration: 250, useNativeDriver: true }),
                Animated.spring(scale, { toValue: 1, useNativeDriver: true, tension: 180, friction: 8 }),
            ]).start();
        } else if (!kind && prevKind.current) {
            Animated.timing(opacity, { toValue: 0, duration: 350, useNativeDriver: true }).start();
        }
        prevKind.current = kind;
    }, [activePowerUp?.kind]);

    if (!activePowerUp) return null;

    const def = POWERUPS.find((p) => p.id === activePowerUp.kind);
    if (!def) return null;

    const frac = activePowerUp.timeLeft / activePowerUp.maxTime;
    const urgent = frac < 0.25;

    return (
        <Animated.View style={[styles.root, { opacity, transform: [{ scale }], borderColor: def.color + '55' }]}>
            {/* Label */}
            <Text style={[styles.label, { color: def.color }]}>{def.label}</Text>

            {/* Timer bar */}
            <View style={styles.track}>
                <Animated.View style={[styles.fill, {
                    width: `${frac * 100}%`,
                    backgroundColor: urgent ? '#ff4444' : def.color,
                }]} />
            </View>

            {/* Time remaining */}
            <Text style={[styles.timeLeft, { color: urgent ? '#ff4444' : def.color }]}>
                {activePowerUp.timeLeft.toFixed(1)}s
            </Text>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    root: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: 'rgba(5,2,18,0.8)',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderWidth: 1.5,
    },
    label: {
        fontSize: 11,
        fontWeight: '900',
        letterSpacing: 2,
        minWidth: 64,
    },
    track: {
        flex: 1,
        height: 4,
        backgroundColor: 'rgba(255,255,255,0.1)',
        borderRadius: 2,
        overflow: 'hidden',
    },
    fill: {
        height: '100%',
        borderRadius: 2,
    },
    timeLeft: {
        fontSize: 10,
        fontWeight: '700',
        minWidth: 26,
        textAlign: 'right',
    },
});