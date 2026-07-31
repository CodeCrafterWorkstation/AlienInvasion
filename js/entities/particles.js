/**
 * Alien Invasion - Particle Systems and Pools
 */

export function initPools(scene, pools, constants) {
    const {
        MAX_BULLETS,
        MAX_SHELLS,
        MAX_SPARKS,
        MAX_MINI_ORBS
    } = constants;

    // Bullet Pool
    const bGeo = new THREE.CylinderGeometry(0.15, 0.15, 1.2, 8);
    bGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < MAX_BULLETS; i++) {
        const mesh = new THREE.Mesh(bGeo, new THREE.MeshBasicMaterial({ color: 0x00ffff }));
        mesh.visible = false;
        scene.add(mesh);
        pools.bulletPool.push({ mesh, velocity: new THREE.Vector3(), life: 0, active: false });
    }

    // Shell Pool
    for (let i = 0; i < MAX_SHELLS; i++) {
        const geo = new THREE.CylinderGeometry(0.02, 0.02, 0.1, 6);
        const mat = new THREE.MeshBasicMaterial({ color: 0xffcc00 });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.visible = false;
        scene.add(mesh);
        pools.shellPool.push({ mesh, vel: new THREE.Vector3(), rotVel: new THREE.Vector3(), life: 0, active: false });
    }

    // Spark Pool
    for (let i = 0; i < MAX_SPARKS; i++) {
        const geo = new THREE.IcosahedronGeometry(0.1, 1);
        const mat = new THREE.MeshBasicMaterial({
            color: 0x00ffff,
            transparent: true,
            opacity: 1.0,
            depthWrite: false
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.visible = false;
        scene.add(mesh);
        pools.sparkPool.push({ mesh, vel: new THREE.Vector3(), life: 0, active: false, type: 'default' });
    }

    // Mini Orb Pool
    const orbGeo = new THREE.SphereGeometry(0.8, 12, 12);
    for (let i = 0; i < MAX_MINI_ORBS; i++) {
        const mat = new THREE.MeshStandardMaterial({
            color: 0x00f0ff,
            metalness: 0.9,
            roughness: 0.1,
            emissive: 0x004466
        });
        const mesh = new THREE.Mesh(orbGeo, mat);
        mesh.visible = false;
        scene.add(mesh);
        pools.miniOrbPool.push({ mesh, vel: new THREE.Vector3(), life: 0, active: false, isHeal: false, shot: false });
    }

    const radarContainer = document.getElementById('radar-container');
    if (radarContainer) {
        for (let i = 0; i < 64; i++) {
            const blip = document.createElement('div');
            blip.className = 'sky-blip';
            blip.style.position = 'absolute';
            blip.style.width = '3px';
            blip.style.height = '3px';
            blip.style.borderRadius = '50%';
            blip.style.display = 'none';
            blip.style.zIndex = '101';
            blip.style.boxShadow = '0 0 4px #00f0ff';
            radarContainer.appendChild(blip);
            pools.radarBlipPool.push(blip);
        }
    }
}

export function getFromPool(pool) {
    for (let item of pool) {
        if (!item.active) {
            item.active = true;
            item.mesh.visible = true;
            return item;
        }
    }
    return null;
}

export function createMiniExplosion(pos, color, sparkPool) {
    // Deutlich mehr und größere Funken für Fernsichtbarkeit
    let count = 0;
    for (let sp of sparkPool) {
        if (count >= 30) break;
        if (!sp.active) {
            sp.active = true;
            sp.mesh.visible = true;
            sp.mesh.position.copy(pos);
            sp.mesh.material.color.setHex(color);
            sp.vel.set((Math.random() - 0.5) * 6.0, (Math.random() - 0.5) * 6.0, (Math.random() - 0.5) * 6.0);
            sp.life = 40 + Math.random() * 30;
            sp.mesh.scale.set(2.5, 2.5, 2.5);
            count++;
        }
    }
}
