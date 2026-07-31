/**
 * Alien Invasion - Collision System
 */
import * as THREE from 'three';

export function checkCollisions(state, entities, audio, particles) {
    const { bullets, enemyOrb, ufoPrototype, skyShips, mothership, mothershipParts, miniOrbs } = entities;
    const { gepardGroup, playerPos, isInsideTank, camera } = state;

    for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        let bulletRemoved = false;

        // 1. Check Enemy Orb
        if (enemyOrb && b.mesh.position.distanceTo(enemyOrb.position) < 3.8) {
            particles.createHitSparks(b.mesh.position);
            const recoil = b.velocity.clone().normalize().multiplyScalar(2.2);
            entities.spawnMiniOrbs(enemyOrb.position, recoil);
            entities.returnBullet(b);
            bullets.splice(i, 1);
            entities.respawnOrb();
            state.lockQuality = Math.min(1.0, state.lockQuality + 0.1);
            bulletRemoved = true;
        }
        if (bulletRemoved) continue;

        // 2. Check UFO Prototype
        if (ufoPrototype && b.mesh.position.distanceTo(ufoPrototype.position) < 12.0) {
            particles.createHitSparks(b.mesh.position);
            entities.returnBullet(b);
            bullets.splice(i, 1);
            entities.ufoData.ringMat.color.setHex(0xffffff);
            entities.ufoData.launchLight.intensity = 15;
            bulletRemoved = true;
        }
        if (bulletRemoved) continue;

        // 3. Check Sky Ships
        for (let s of skyShips) {
            const hitRadius = s.type === 'ufo' ? 12.0 : 9.5;
            if (b.mesh.position.distanceTo(s.position) < hitRadius) {
                particles.createHitSparks(b.mesh.position);
                audio.playShipExplosion(s.position);

                // Screen Shake
                state.shakeIntensity += 5.0;

                // Respawn logic for ship
                s.position.set((Math.random() - 0.5) * 4000, 500 + Math.random() * 500, (Math.random() - 0.5) * 4000);
                s.velocity.set((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 2);

                state.ufoKills++;
                state.waveKills++;
                // UI update will happen in main or via callback
                entities.returnBullet(b);
                bullets.splice(i, 1);
                bulletRemoved = true;
                break;
            }
        }
        if (bulletRemoved) continue;

        // 4. Check Mothership Parts
        if (state.isBossWave && mothership) {
            for (let p of mothershipParts) {
                if (p.type === 'turret' && p.health > 0) {
                    const worldPos = new THREE.Vector3().setFromMatrixPosition(p.mesh.matrixWorld);
                    if (b.mesh.position.distanceTo(worldPos) < 15.0) {
                        particles.createHitSparks(b.mesh.position);
                        p.health -= state.activeWeapon === 1 ? 20 : 2.5;
                        if (p.health <= 0) {
                            audio.playShipExplosion(worldPos, 'turret', new THREE.Vector3(0,-0.5,0));
                            p.mesh.visible = false;
                        }
                        entities.returnBullet(b);
                        bullets.splice(i, 1);
                        bulletRemoved = true;
                        break;
                    }
                }
            }
        }
    }

    // Mini-Orbs Update & Collisions
    const targetPos = isInsideTank ? gepardGroup.position.clone().add(new THREE.Vector3(0, 1.5, 0)) : playerPos.clone().add(new THREE.Vector3(0, 1, 0));

    for (let i = miniOrbs.length - 1; i >= 0; i--) {
        const mo = miniOrbs[i];

        if (mo.mesh.position.distanceTo(targetPos) < 2.5) {
            if (mo.isHeal) {
                state.armorHealth = Math.min(100, state.armorHealth + 15);
                particles.createMiniExplosion(mo.mesh.position, 0x00ffaa);
            } else {
                state.triggerPlayerTakeHit();
                particles.createMiniExplosion(mo.mesh.position, 0xff3300);
            }
            entities.returnMiniOrb(mo);
            miniOrbs.splice(i, 1);
            continue;
        }

        for (let j = bullets.length - 1; j >= 0; j--) {
            const b = bullets[j];
            if (b.mesh.position.distanceTo(mo.mesh.position) < 1.8) {
                particles.createHitSparks(mo.mesh.position);
                entities.returnBullet(b);
                bullets.splice(j, 1);

                mo.shot = true;
                if (!mo.isHeal && Math.random() > 0.8) {
                    entities.spawnMiniOrbs(mo.mesh.position, new THREE.Vector3(0, 0.2, 0), true, 1);
                }
                entities.returnMiniOrb(mo);
                miniOrbs.splice(i, 1);
                break;
            }
        }
    }
}
