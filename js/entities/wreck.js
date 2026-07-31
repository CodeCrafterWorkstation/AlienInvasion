/**
 * Alien Invasion - Wreckage and Debris
 */

const wreckGeom = new THREE.BoxGeometry(2, 1, 4);
const wreckMat = new THREE.MeshPhongMaterial({ color: 0x222222 });

export function spawnWreck(scene, pos, vel, type, wrecks, MAX_WRECKS, createMiniExplosion) {
    const mesh = new THREE.Mesh(wreckGeom, wreckMat);
    mesh.position.copy(pos);
    mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    scene.add(mesh);

    wrecks.push({
        mesh: mesh,
        vel: vel.clone().multiplyScalar(0.5),
        rotVel: new THREE.Vector3((Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.2),
        onGround: false,
        life: 1200 // Bleibt ca. 20 Sekunden liegen
    });

    if (wrecks.length > MAX_WRECKS) {
        const old = wrecks.shift();
        scene.remove(old.mesh);
        // We don't dispose geometry/material here as they are shared
    }
}

export function updateWrecks(scene, wrecks, createMiniExplosion) {
    wrecks.forEach(w => {
        if (!w.onGround) {
            w.vel.y -= 0.05; // Schwerkraft
            w.mesh.position.add(w.vel);
            w.mesh.rotation.x += w.rotVel.x;
            w.mesh.rotation.y += w.rotVel.y;
            w.mesh.rotation.z += w.rotVel.z;

            if (w.mesh.position.y <= 0.5) {
                w.mesh.position.y = 0.5;
                w.onGround = true;
                w.vel.set(0, 0, 0);
                if (typeof createMiniExplosion === 'function') {
                    createMiniExplosion(w.mesh.position, 0x333333);
                }
            }
        } else {
            w.life--;
            if (w.life < 100) {
                w.mesh.material.transparent = true;
                w.mesh.material.opacity = w.life / 100;
            }
        }
    });

    for (let i = wrecks.length - 1; i >= 0; i--) {
        if (wrecks[i].life <= 0) {
            scene.remove(wrecks[i].mesh);
            wrecks.splice(i, 1);
        }
    }
}
