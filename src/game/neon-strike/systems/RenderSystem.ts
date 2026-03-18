/**
 * RenderSystem
 * Reads all entities from World and builds a sorted RenderItem[]
 * that the Skia canvas can draw without touching ECS directly.
 */
import type { World, System } from 'rn-game-engine';
import { TransformComponent } from 'rn-game-engine';
import { NS_COLORS, PLAYER_CFG, ENEMY_CONFIGS, ARENA } from '../config';
import type { PlayerComp, EnemyComp, BulletComp, RenderItem } from '../types';

let _frameCount = 0;

export class RenderSystem implements System {
    public items: RenderItem[] = [];
    private _W = 0;
    private _H = 0;

    setScreenSize(W: number, H: number): void {
        this._W = W; this._H = H;
    }

    update(world: World, _delta: number): void {
        _frameCount++;
        const items: RenderItem[] = [];
        const W = this._W, H = this._H;
        const now = Date.now();

        // ── Arena walls ────────────────────────
        const wp = ARENA.padding;
        const wt = ARENA.wallThickness;
        const iw = W - wp * 2;
        const ih = H - wp * 2;
        // Top, Bottom, Left, Right
        for (let i = 0; i < 4; i++) {
            const wallData = [
                { x: wp, y: wp, w: iw, h: wt },
                { x: wp, y: H - wp - wt, w: iw, h: wt },
                { x: wp, y: wp, w: wt, h: ih },
                { x: W - wp - wt, y: wp, w: wt, h: ih },
            ][i];
            items.push({ kind: 'rect', id: `wall${i}`, ...wallData, color: NS_COLORS.arenaStroke, alpha: 0.7, layer: 1 });
        }

        // ── Enemy bullets ──────────────────────
        for (const bid of world.getEntitiesByTag('enemy_bullet')) {
            const bt = world.getComponent<TransformComponent>(bid, 'Transform');
            const bc = world.getComponent<BulletComp>(bid, 'Bullet');
            if (!bt || !bc) continue;
            items.push({ kind: 'circle', id: `eb${bid}`, x: bt.x, y: bt.y, r: 5, color: NS_COLORS.bulletEnemy, glowColor: 'rgba(255,68,34,0.25)', glowR: 10, layer: 4 });
        }

        // ── Player bullets ─────────────────────
        for (const bid of world.getEntitiesByTag('player_bullet')) {
            const bt = world.getComponent<TransformComponent>(bid, 'Transform');
            if (!bt) continue;
            items.push({ kind: 'circle', id: `pb${bid}`, x: bt.x, y: bt.y, r: 6, color: NS_COLORS.bulletPlayer, glowColor: 'rgba(255,238,0,0.3)', glowR: 12, layer: 4 });
        }

        // ── Enemies ────────────────────────────
        for (const eid of [...world.getEntitiesByTag('enemy')]) {
            const t = world.getComponent<TransformComponent>(eid, 'Transform');
            const enemy = world.getComponent<EnemyComp>(eid, 'Enemy');
            if (!t || !enemy) continue;

            const cfg = ENEMY_CONFIGS[enemy.kind];
            const hpFrac = Math.max(0, enemy.hp / enemy.maxHp);
            const isDying = enemy.state === 'dying';
            const alpha = isDying ? Math.max(0, enemy.dyingTimer / 0.25) : 1;

            // Glow
            items.push({ kind: 'circle', id: `eg${eid}`, x: t.x, y: t.y, r: cfg.radius + 10, color: cfg.color + '22', layer: 2, alpha });
            // Body
            items.push({ kind: 'circle', id: `eb${eid}`, x: t.x, y: t.y, r: cfg.radius, color: isDying ? '#ffffff' : cfg.color, layer: 3, alpha });
            // Eye (faces toward player direction)
            if (!isDying) {
                items.push({ kind: 'circle', id: `ee${eid}`, x: t.x + 6, y: t.y - 5, r: 5, color: '#ffffff', layer: 3 });
                items.push({ kind: 'circle', id: `ep${eid}`, x: t.x + 7, y: t.y - 5, r: 2.5, color: '#000', layer: 3 });
            }

            // HP bar (only when damaged)
            if (hpFrac < 1 && !isDying) {
                const bw = cfg.radius * 2.2;
                const bx = t.x - bw / 2;
                const by = t.y - cfg.radius - 12;
                items.push({ kind: 'rect', id: `hb${eid}`, x: bx, y: by, w: bw, h: 4, color: 'rgba(0,0,0,0.5)', layer: 5 });
                const hpColor = hpFrac > 0.5 ? NS_COLORS.hpGreen : hpFrac > 0.25 ? NS_COLORS.hpYellow : NS_COLORS.hpRed;
                items.push({ kind: 'rect', id: `hf${eid}`, x: bx, y: by, w: bw * hpFrac, h: 4, color: hpColor, layer: 5 });
            }
        }

        // ── Player ─────────────────────────────
        const players = world.getEntitiesByTag('player');
        if (players.length) {
            const t = world.getComponent<TransformComponent>(players[0], 'Transform');
            const player = world.getComponent<PlayerComp>(players[0], 'Player');

            if (t && player && player.state !== 'dead') {
                const flicker = player.invincible > 0 && Math.sin(now * 0.025) > 0;
                const alpha = flicker ? 0.35 : 1;

                // Shadow
                items.push({ kind: 'circle', id: 'p_shadow', x: t.x + 3, y: t.y + PLAYER_CFG.radius * 0.6, r: PLAYER_CFG.radius * 0.55, color: 'rgba(0,0,0,0.35)', layer: 2 });
                // Glow
                items.push({ kind: 'circle', id: 'p_glow', x: t.x, y: t.y, r: PLAYER_CFG.radius + 12, color: 'rgba(0,150,200,0.12)', layer: 2 });
                // Body
                items.push({ kind: 'circle', id: 'p_body', x: t.x, y: t.y, r: PLAYER_CFG.radius, color: NS_COLORS.player, alpha, layer: 6 });

                // Aim direction indicator
                items.push({ kind: 'circle', id: 'p_aim', x: t.x + player.facingX * (PLAYER_CFG.radius + 6), y: t.y + player.facingY * (PLAYER_CFG.radius + 6), r: 5, color: '#ffffff', alpha: 0.7, layer: 6 });

                // Invincibility ring
                if (player.invincible > 0) {
                    const pulse = (Math.sin(now * 0.02) + 1) * 0.5;
                    items.push({ kind: 'circle', id: 'p_inv', x: t.x, y: t.y, r: PLAYER_CFG.radius + 8 + pulse * 4, color: `rgba(255,255,0,${0.25 + pulse * 0.15})`, layer: 6 });
                }

                // HP bar at top of player
                const hpFrac = player.hp / player.maxHp;
                const bw = PLAYER_CFG.radius * 2.4;
                const bx = t.x - bw / 2;
                const by = t.y + PLAYER_CFG.radius + 8;
                items.push({ kind: 'rect', id: 'p_hpbg', x: bx, y: by, w: bw, h: 5, color: 'rgba(0,0,0,0.5)', layer: 7 });
                const hpColor = hpFrac > 0.5 ? NS_COLORS.hpGreen : hpFrac > 0.25 ? NS_COLORS.hpYellow : NS_COLORS.hpRed;
                items.push({ kind: 'rect', id: 'p_hp', x: bx, y: by, w: bw * Math.max(0, hpFrac), h: 5, color: hpColor, layer: 7 });
            }
        }

        // Sort by layer
        this.items = items.sort((a, b) => a.layer - b.layer);
    }
}