/**
 * Alien Invasion - UFO and Mothership Entities
 */

export function createUfoPrototype(scene, envCubeMap) {
    const group = new THREE.Group();
    const ufoMat = new THREE.MeshStandardMaterial({
        color: 0x888899,
        metalness: 0.9,
        roughness: 0.2,
        envMap: envCubeMap
    });
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(6, 8, 1.2, 32), ufoMat);
    group.add(saucer);

    const domeMat = new THREE.MeshBasicMaterial({
        color: 0x00f0ff,
        transparent: true,
        opacity: 0.6
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.5, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), domeMat);
    dome.position.y = 0.6;
    group.add(dome);

    const ringMat = new THREE.MeshBasicMaterial({ color: 0xff00aa, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(6.2, 6.8, 32), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.6;
    group.add(ring);

    // Organische Tentakel (Refined & Individualized)
    const tentacles = [];
    const tentacleCount = 8;
    const baseTentacleMat = new THREE.MeshStandardMaterial({
        color: 0x1a0022,
        emissive: 0x330044,
        roughness: 0.8,
        metalness: 0.2
    });

    for (let i = 0; i < tentacleCount; i++) {
        const tentacleGroup = new THREE.Group();
        const angle = (i / tentacleCount) * Math.PI * 2;
        const radius = 3.8;
        tentacleGroup.position.set(Math.cos(angle) * radius, -0.4, Math.sin(angle) * radius);

        const tMat = baseTentacleMat.clone();
        const tipMat = new THREE.MeshStandardMaterial({
            color: 0x00f0ff,
            emissive: 0x00f0ff,
            emissiveIntensity: 2
        });

        const segments = [];
        let parent = tentacleGroup;
        const segmentCount = 20;

        for (let j = 0; j < segmentCount; j++) {
            const thickness = 0.45 * Math.pow(1 - j / segmentCount, 0.7);
            const segHeight = 1.3;
            const segGeo = new THREE.CylinderGeometry(thickness * 0.8, thickness, segHeight, 8);
            const segment = new THREE.Mesh(segGeo, tMat);
            segment.position.y = -segHeight / 2;

            const pivot = new THREE.Group();
            parent.add(pivot);
            pivot.add(segment);

            if (j > 0) pivot.position.y = -segHeight;

            if (j === segmentCount - 1) {
                const tip = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8), tipMat);
                tip.position.y = -segHeight * 0.6;
                pivot.add(tip);
                segments.tip = tip;
            }

            segments.push(pivot);
            parent = pivot;
        }
        group.add(tentacleGroup);
        tentacles.push({ segments, mat: tMat, tipMat });
    }

    const launchLight = new THREE.PointLight(0xff00aa, 0, 40);
    launchLight.position.y = -1;
    group.add(launchLight);

    group.position.set(120, 80, -150);
    if (scene) scene.add(group);

    const ufoData = { group, ringMat, launchLight, tentacles };
    return ufoData;
}

export function updateUfo(ufoData, state, THREE) {
    const ufoPrototype = ufoData.group;
    const t = Date.now() * 0.001;

    // Physikalisch unmöglicher Flug: Sanfte aber extrem schnelle Sprints ohne Trägheit
    const snapX = Math.sign(Math.sin(t * 0.8)) * Math.pow(Math.abs(Math.sin(t * 0.8)), 0.2) * 450;
    const snapZ = Math.sign(Math.cos(t * 0.5)) * Math.pow(Math.abs(Math.cos(t * 0.5)), 0.2) * 350 - 500;
    const targetY = 180 + Math.sin(t * 0.4) * 80;

    ufoPrototype.position.x = THREE.MathUtils.lerp(ufoPrototype.position.x, snapX, 0.1);
    ufoPrototype.position.z = THREE.MathUtils.lerp(ufoPrototype.position.z, snapZ, 0.1);
    ufoPrototype.position.y = THREE.MathUtils.lerp(ufoPrototype.position.y, targetY, 0.05);

    // Dezentes Zappeln
    ufoPrototype.position.x += (Math.random() - 0.5) * 2.5;
    ufoPrototype.position.y += (Math.random() - 0.5) * 2.5;
    ufoPrototype.position.z += (Math.random() - 0.5) * 2.5;

    ufoPrototype.rotation.y += 0.2;
    ufoPrototype.rotation.x = THREE.MathUtils.lerp(ufoPrototype.rotation.x, (ufoPrototype.position.z - snapZ) * 0.002, 0.1);
    ufoPrototype.rotation.z = THREE.MathUtils.lerp(ufoPrototype.rotation.z, (ufoPrototype.position.x - snapX) * -0.002, 0.1);

    // Seltene, kleinere Quantensprünge
    if (Math.random() > 0.996) {
        ufoPrototype.position.x += (Math.random() - 0.5) * 40;
        ufoPrototype.position.z += (Math.random() - 0.5) * 40;
    }

    // Tentakel-Animation
    if (ufoData.tentacles) {
        const playerPos = state.isInsideTank ? state.gepardGroup.position : state.playerPos;
        const distToPlayer = ufoPrototype.position.distanceTo(playerPos);
        const reachIntensity = Math.max(0, 1.0 - (distToPlayer / 150));

        ufoData.tentacles.forEach((tent, tIdx) => {
            const waveSpeed = 1.1 + reachIntensity * 1.0;
            const tPulse = Math.sin(t * 2 + tIdx) * 0.5 + 0.5;

            tent.mat.emissiveIntensity = 0.5 + tPulse * 1.5;
            tent.tipMat.emissiveIntensity = 2.0 + tPulse * 5.0;

            tent.segments.forEach((pivot, sIdx) => {
                const wavePhase = t * waveSpeed - sIdx * 0.25 + tIdx * (Math.PI * 2 / 8);
                const amp = (0.1 + sIdx * 0.02) * (1.0 + reachIntensity * 0.4);

                pivot.rotation.x = Math.sin(wavePhase) * amp;
                pivot.rotation.z = Math.cos(wavePhase * 0.7) * amp;

                if (reachIntensity > 0.1) {
                    pivot.rotation.x += reachIntensity * 0.04;
                }
            });
        });
    }

    ufoPrototype.children.forEach(child => {
        if (child.material && child !== ufoData.ringMat) {
            child.material.emissiveIntensity = 2.0 + (Math.random() - 0.5) * 1.0;
        }
    });

    ufoData.ringMat.color.lerp(new THREE.Color(0xff00aa), 0.1);
    ufoData.launchLight.intensity *= 0.85;
}

export function createMothership(scene, envCubeMap, mothershipParts) {
    const group = new THREE.Group();

    // Core Disk - Massive
    const coreGeo = new THREE.CylinderGeometry(80, 100, 20, 32);
    const coreMat = new THREE.MeshStandardMaterial({
        color: 0x111111,
        metalness: 0.9,
        roughness: 0.2,
        envMap: envCubeMap
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    group.add(core);

    // Glowing Rings
    const ringCount = 3;
    for(let i=0; i<ringCount; i++) {
        const ringGeo = new THREE.TorusGeometry(120 + i*30, 2, 16, 100);
        const ringMat = new THREE.MeshBasicMaterial({ color: 0xff0055, transparent: true, opacity: 0.5 });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI/2;
        group.add(ring);
        mothershipParts.push({ mesh: ring, type: 'decorative', phase: i * 2 });
    }

    // Destructible Turrets (Mothership Parts)
    const turretCount = 8;
    for(let i=0; i<turretCount; i++) {
        const angle = (i / turretCount) * Math.PI * 2;
        const dist = 90;
        const tGroup = new THREE.Group();
        tGroup.position.set(Math.cos(angle) * dist, -10, Math.sin(angle) * dist);

        const base = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 10), coreMat);
        tGroup.add(base);

        const gun = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 15, 8), coreMat);
        gun.rotation.x = Math.PI/2;
        gun.position.z = -5;
        tGroup.add(gun);

        const glow = new THREE.PointLight(0xff0055, 0, 100);
        tGroup.add(glow);

        group.add(tGroup);
        mothershipParts.push({
            mesh: tGroup,
            type: 'turret',
            health: 100,
            maxHealth: 100,
            lastFire: 0,
            fireInterval: 2000 + Math.random() * 2000
        });
    }

    group.position.set(0, 400, -1500);
    if (scene) scene.add(group);
    return group;
}

export function createEnemyOrb(scene, envCubeMap) {
    const group = new THREE.Group();
    const chromeMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        metalness: 1.0,
        roughness: 0.05,
        envMap: envCubeMap,
        envMapIntensity: 2.5
    });
    group.add(new THREE.Mesh(new THREE.SphereGeometry(2.5, 32, 32), chromeMat));
    group.add(new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(3.1, 2)),
        new THREE.LineBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.5 })
    ));
    if (scene) scene.add(group);
    return group;
}
