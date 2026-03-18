/**
 * NeonStrikeCanvas
 * Reads a RenderItem[] and draws it on a Skia Canvas.
 * No game logic here — pure rendering.
 */
import React, { useMemo } from 'react';
import {
    Canvas, Circle, Rect, Group, Skia,
    Fill, BlurMask, Path,
} from '@shopify/react-native-skia';
import { StyleSheet } from 'react-native';
import { NS_COLORS, ARENA } from '../game/neon-strike/config';
import type { RenderItem } from '../game/neon-strike/types';

interface Props {
    items: RenderItem[];
    W: number;
    H: number;
    stars: Array<{ x: number; y: number; r: number; a: number }>;
}

export const NeonStrikeCanvas: React.FC<Props> = ({ items, W, H, stars }) => {
    // Arena path (dashed border) — memoised
    const arenaPath = useMemo(() => {
        const p = Skia.Path.Make();
        const wp = ARENA.padding + ARENA.wallThickness / 2;
        const iw = W - wp * 2;
        const ih = H - wp * 2;
        p.moveTo(wp, wp);
        p.lineTo(wp + iw, wp);
        p.lineTo(wp + iw, wp + ih);
        p.lineTo(wp, wp + ih);
        p.close();
        return p;
    }, [W, H]);

    return (
        <Canvas style={StyleSheet.absoluteFill}>
            {/* Background */}
            <Fill color={NS_COLORS.bg} />

            {/* Stars */}
            {stars.map((s, i) => (
                <Circle key={i} cx={s.x} cy={s.y} r={s.r} color={`rgba(255,255,255,${s.a})`} />
            ))}

            {/* Arena border glow */}
            <Path path={arenaPath} color="rgba(102,0,255,0.15)" style="stroke" strokeWidth={20} />
            <Path path={arenaPath} color={NS_COLORS.arenaStroke} style="stroke" strokeWidth={1.5} />

            {/* Draw items sorted by layer */}
            {items.map((item) => {
                if (item.kind === 'circle') {
                    return (
                        <Group key={item.id} opacity={item.alpha ?? 1}>
                            {item.glowColor && item.glowR && (
                                <Circle cx={item.x} cy={item.y} r={item.glowR} color={item.glowColor}>
                                    <BlurMask blur={8} style="outer" />
                                </Circle>
                            )}
                            <Circle cx={item.x} cy={item.y} r={item.r} color={item.color} />
                        </Group>
                    );
                }

                if (item.kind === 'rect') {
                    return (
                        <Rect
                            key={item.id}
                            x={item.x} y={item.y}
                            width={item.w} height={item.h}
                            color={item.color}
                            opacity={item.alpha ?? 1}
                        />
                    );
                }

                return null;
            })}
        </Canvas>
    );
};