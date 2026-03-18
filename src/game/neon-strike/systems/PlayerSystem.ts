/**
 * PlayerSystem
 * Reads joystick input → moves player transform
 * Auto-aims at nearest enemy and fires
 */
import type { World, System } from 'rn-game-engine';
import { TransformComponent } from 'rn-game-engine';
import { PLAYER_CFG, ARENA } from '../config';
import type { PlayerComp } from '../types';
import { spawnBullet } from '../entities/factories';

export class PlayerSystem implements System {
    private _joyX = 0;
    private _joyY = 0;
    private _firePressed = false;
    private _W = 0;
    private _H = 0;

    setInput(joyX: number, joyY: number): void {
        this._joyX = joyX;
        this._joyY = joyY;
    }

    setFirePressed(v: boolean): void {
        this._firePressed = v;
    }

    setScreenSize(W: number, H: number): void {
        this._W = W;
        this._H = H;
    }

    update(world: World, delta: number): void {
        const players = world.getEntitiesByTag('player');
        if (!players.length) return;

        const entity = players[0];
        const t = world.getComponent<TransformComponent>(entity, 'Transform');
        const player = world.getComponent<PlayerComp>(entity, 'Player');
        if (!t || !player || player.state === 'dead') return;

        // ── Invincibility countdown ───────────
        player.invincible = Math.max(0, player.invincible - delta);
        player.fireTimer = Math.max(0, player.fireTimer - delta);

        // ── Movement ──────────────────────────
        const mag = Math.sqrt(this._joyX ** 2 + this._joyY ** 2);
        if (mag > 0.1) {
            const nx = this._joyX / Math.max(mag, 1);
            const ny = this._joyY / Math.max(mag, 1);
            player.facingX = nx;
            player.facingY = ny;
            player.state = 'run';

            t.x += nx * player.speed * delta;
            t.y += ny * player.speed * delta;
        } else {
            if (player.state === 'run') player.state = 'idle';
        }

        // ── Clamp to arena ────────────────────
        const minX = ARENA.padding + ARENA.wallThickness + PLAYER_CFG.radius;
        const minY = ARENA.padding + ARENA.wallThickness + PLAYER_CFG.radius;
        const maxX = this._W - minX;
        const maxY = this._H - minY;
        t.x = Math.max(minX, Math.min(maxX, t.x));
        t.y = Math.max(minY, Math.min(maxY, t.y));

        // ── Auto-aim at nearest enemy ─────────
        let nearestEnemy: TransformComponent | null = null;
        let nearestDist = Infinity;
        for (const eid of world.getEntitiesByTag('enemy')) {
            const et = world.getComponent<TransformComponent>(eid, 'Transform');
            if (!et) continue;
            const d = Math.hypot(et.x - t.x, et.y - t.y);
            if (d < nearestDist) { nearestDist = d; nearestEnemy = et; }
        }

        if (nearestEnemy) {
            const dx = nearestEnemy.x - t.x;
            const dy = nearestEnemy.y - t.y;
            const d = Math.hypot(dx, dy) || 1;
            player.facingX = dx / d;
            player.facingY = dy / d;
        }

        // ── Shoot (auto if enemy nearby, or on button press) ─────
        const shouldShoot = (this._firePressed || nearestEnemy !== null) && player.fireTimer <= 0;
        if (shouldShoot) {
            player.fireTimer = PLAYER_CFG.fireRate;
            spawnBullet(
                world,
                t.x + player.facingX * (PLAYER_CFG.radius + 8),
                t.y + player.facingY * (PLAYER_CFG.radius + 8),
                player.facingX * PLAYER_CFG.bulletSpeed,
                player.facingY * PLAYER_CFG.bulletSpeed,
                PLAYER_CFG.bulletDamage,
                PLAYER_CFG.bulletLife,
                true
            );
            // Emit shoot event (for SFX/haptics)
            (world as any).events?.emit('player:shoot');
        }
    }
}