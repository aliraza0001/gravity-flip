/**
 * BulletSystem
 * Moves all bullets, checks collision against enemies (player bullets)
 * and player (enemy bullets), destroys expired bullets
 */
import type { World, System } from 'rn-game-engine';
import { TransformComponent } from 'rn-game-engine';
import { PLAYER_CFG, ENEMY_CONFIGS } from '../config';
import type { BulletComp, EnemyComp, PlayerComp } from '../types';

export class BulletSystem implements System {
    private _W = 0;
    private _H = 0;
    onEnemyKilled?: (score: number, x: number, y: number) => void;
    onPlayerHurt?: () => void;

    setScreenSize(W: number, H: number): void {
        this._W = W; this._H = H;
    }

    update(world: World, delta: number): void {
        // ── Player bullets ──────────────────────
        for (const bid of world.getEntitiesByTag('player_bullet')) {
            const bt = world.getComponent<TransformComponent>(bid, 'Transform');
            const bc = world.getComponent<BulletComp>(bid, 'Bullet');
            if (!bt || !bc) continue;

            bc.life -= delta;
            bt.x += bc.vx * delta;
            bt.y += bc.vy * delta;

            // Expired or off-screen
            if (bc.life <= 0 || bt.x < 0 || bt.x > this._W || bt.y < 0 || bt.y > this._H) {
                world.destroyEntity(bid);
                continue;
            }

            // Hit enemy?
            let hit = false;
            for (const eid of world.getEntitiesByTag('enemy')) {
                if (hit) break;
                const et = world.getComponent<TransformComponent>(eid, 'Transform');
                const enemy = world.getComponent<EnemyComp>(eid, 'Enemy');
                if (!et || !enemy || enemy.state === 'dying' || enemy.state === 'dead') continue;

                const cfg = ENEMY_CONFIGS[enemy.kind];
                const dist = Math.hypot(bt.x - et.x, bt.y - et.y);
                if (dist < cfg.radius + 6) {
                    hit = true;
                    enemy.hp -= bc.damage;
                    world.destroyEntity(bid);

                    if (enemy.hp <= 0) {
                        enemy.state = 'dying';
                        enemy.dyingTimer = 0.25;
                        this.onEnemyKilled?.(enemy.score, et.x, et.y);
                        world.removeTag(eid, 'enemy'); // stop targeting
                    }
                }
            }
        }

        // ── Enemy bullets ───────────────────────
        for (const bid of world.getEntitiesByTag('enemy_bullet')) {
            const bt = world.getComponent<TransformComponent>(bid, 'Transform');
            const bc = world.getComponent<BulletComp>(bid, 'Bullet');
            if (!bt || !bc) continue;

            bc.life -= delta;
            bt.x += bc.vx * delta;
            bt.y += bc.vy * delta;

            if (bc.life <= 0 || bt.x < 0 || bt.x > this._W || bt.y < 0 || bt.y > this._H) {
                world.destroyEntity(bid);
                continue;
            }

            // Hit player?
            const players = world.getEntitiesByTag('player');
            if (!players.length) continue;
            const pt = world.getComponent<TransformComponent>(players[0], 'Transform');
            const player = world.getComponent<PlayerComp>(players[0], 'Player');
            if (!pt || !player || player.state === 'dead' || player.invincible > 0) continue;

            const dist = Math.hypot(bt.x - pt.x, bt.y - pt.y);
            if (dist < PLAYER_CFG.radius + 4) {
                player.hp -= bc.damage;
                player.invincible = 0.8;
                player.state = 'hurt';
                world.destroyEntity(bid);
                this.onPlayerHurt?.();
                (world as any).events?.emit('player:hurt', { damage: bc.damage });
            }
        }
    }
}