/**
 * EnemySystem
 * State machine: patrol → chase → attack
 * Shooters fire bullets, grunts/tanks do melee
 */
import type { World, System } from 'rn-game-engine';
import { TransformComponent } from 'rn-game-engine';
import { ENEMY_CONFIGS } from '../config';
import type { EnemyComp, PlayerComp } from '../types';
import { spawnBullet } from '../entities/factories';

export class EnemySystem implements System {
    private _W = 0;
    private _H = 0;

    setScreenSize(W: number, H: number): void {
        this._W = W; this._H = H;
    }

    update(world: World, delta: number): void {
        const playerList = world.getEntitiesByTag('player');
        const playerEntity = playerList[0];
        const playerT = playerEntity
            ? world.getComponent<TransformComponent>(playerEntity, 'Transform')
            : null;
        const playerComp = playerEntity
            ? world.getComponent<PlayerComp>(playerEntity, 'Player')
            : null;

        const enemies = world.getEntitiesByTag('enemy');

        for (const eid of enemies) {
            const t = world.getComponent<TransformComponent>(eid, 'Transform');
            const enemy = world.getComponent<EnemyComp>(eid, 'Enemy');
            if (!t || !enemy) continue;

            // Handle dying animation
            if (enemy.state === 'dying') {
                enemy.dyingTimer -= delta;
                if (enemy.dyingTimer <= 0) {
                    enemy.state = 'dead';
                    world.destroyEntity(eid);
                }
                continue;
            }
            if (enemy.state === 'dead') continue;

            enemy.fireTimer = Math.max(0, enemy.fireTimer - delta);

            if (!playerT || !playerComp || playerComp.state === 'dead') {
                // Patrol in place
                this._patrol(enemy, t, delta);
                continue;
            }

            const dx = playerT.x - t.x;
            const dy = playerT.y - t.y;
            const dist = Math.hypot(dx, dy) || 1;

            if (dist <= enemy.attackRadius) {
                // ── Attack range ─────────────────────
                enemy.state = 'attack';

                if (enemy.fireRate > 0) {
                    // Ranged: shooter backs off slightly
                    if (dist < 160) {
                        t.x -= (dx / dist) * enemy.speed * 0.5 * delta;
                        t.y -= (dy / dist) * enemy.speed * 0.5 * delta;
                    }
                    // Fire bullet
                    if (enemy.fireTimer <= 0) {
                        enemy.fireTimer = enemy.fireRate;
                        const nx = dx / dist, ny = dy / dist;
                        spawnBullet(
                            world,
                            t.x + nx * (enemy.radius + 8),
                            t.y + ny * (enemy.radius + 8),
                            nx * (enemy.bulletSpeed ?? 280),
                            ny * (enemy.bulletSpeed ?? 280),
                            enemy.damage,
                            enemy.bulletLife ?? 1.4,
                            false
                        );
                    }
                } else {
                    // Melee: damage player on contact
                    if (enemy.fireTimer <= 0 && playerComp.invincible <= 0) {
                        enemy.fireTimer = 1.0;
                        playerComp.hp -= enemy.damage;
                        playerComp.invincible = 0.8;
                        playerComp.state = 'hurt';
                        (world as any).events?.emit('player:hurt', { damage: enemy.damage });
                    }
                }
            } else if (dist <= enemy.detectionRadius) {
                // ── Chase ─────────────────────────────
                enemy.state = 'chase';
                t.x += (dx / dist) * enemy.speed * delta;
                t.y += (dy / dist) * enemy.speed * delta;
            } else {
                // ── Patrol ────────────────────────────
                this._patrol(enemy, t, delta);
            }

            // Keep enemies inside arena
            t.x = Math.max(60, Math.min(this._W - 60, t.x));
            t.y = Math.max(60, Math.min(this._H - 60, t.y));
        }
    }

    private _patrol(enemy: EnemyComp, t: TransformComponent, delta: number): void {
        enemy.state = 'patrol';
        enemy.patrolTimer -= delta;
        if (enemy.patrolTimer <= 0) {
            enemy.patrolAngle = Math.random() * Math.PI * 2;
            enemy.patrolTimer = 1.0 + Math.random() * 1.5;
        }
        t.x += Math.cos(enemy.patrolAngle) * enemy.speed * 0.35 * delta;
        t.y += Math.sin(enemy.patrolAngle) * enemy.speed * 0.35 * delta;
    }
}