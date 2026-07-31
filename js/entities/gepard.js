/**
 * Alien Invasion - Gepard Tank Entity
 */

export function createGepard(scene, trackSegments) {
    const gepardGroup = new THREE.Group();
    scene.add(gepardGroup);

    function createGlowComponent(geometry, color, bgColor = 0x050515, isEmissive = true, intensity = 1.5) {
        const group = new THREE.Group();
        const material = new THREE.MeshStandardMaterial({
            color: bgColor,
            metalness: 0.9,
            roughness: 0.1,
            emissive: isEmissive ? color : 0x000000,
            emissiveIntensity: intensity
        });
        const mesh = new THREE.Mesh(geometry, material);
        group.add(mesh);

        const edges = new THREE.EdgesGeometry(geometry);
        const lineMat = new THREE.LineBasicMaterial({
            color: color,
            linewidth: 4
        });
        const line = new THREE.LineSegments(edges, lineMat);
        group.add(line);
        return group;
    }

    // --- Hauptwanne (Chassis) ---
    const hull = createGlowComponent(new THREE.BoxGeometry(3.6, 1.2, 6.2), 0x00f0ff);
    hull.position.y = 1.0;
    gepardGroup.add(hull);

    const hullTop = createGlowComponent(new THREE.BoxGeometry(3.4, 0.2, 5.8), 0x00f0ff);
    hullTop.position.y = 1.7;
    gepardGroup.add(hullTop);

    const exhaust = createGlowComponent(new THREE.BoxGeometry(2.8, 0.6, 0.4), 0x00f0ff);
    exhaust.position.set(0, 1.3, 3.2);
    gepardGroup.add(exhaust);

    const skirtGeo = new THREE.BoxGeometry(0.1, 0.9, 6.2);
    const leftSkirt = createGlowComponent(skirtGeo, 0x00f0ff, 0x020a15);
    leftSkirt.position.set(-2.6, 0.9, 0);
    gepardGroup.add(leftSkirt);
    const rightSkirt = createGlowComponent(skirtGeo, 0x00f0ff, 0x020a15);
    rightSkirt.position.set(2.6, 0.9, 0);
    gepardGroup.add(rightSkirt);

    // --- Ketten & Laufwerk ---
    function createTrack(side) {
        const trackGroup = new THREE.Group();
        const coreGeo = new THREE.BoxGeometry(0.9, 0.72, 6.3);
        const trackCore = createGlowComponent(coreGeo, 0x0088ff, 0x050a10, false, 1.0);
        trackGroup.add(trackCore);

        const numSegments = 55;
        const linkGeo = new THREE.BoxGeometry(1.05, 0.12, 0.32);
        for (let i = 0; i < numSegments; i++) {
            const seg = createGlowComponent(linkGeo, 0x00f0ff, 0x101a20, false, 1.0);
            trackGroup.add(seg);
            trackSegments.push({
                mesh: seg,
                index: i,
                side: side,
                total: numSegments
            });
        }

        const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.4, 12);
        for(let i = 0; i < 6; i++) {
            const wheel = createGlowComponent(wheelGeo, 0x00f0ff, 0x020a15);
            wheel.rotation.z = Math.PI / 2;
            wheel.position.set(0, -0.05, -2.5 + i * 1.0);
            wheel.userData.isWheel = true;
            wheel.userData.side = (side === -1) ? 'left' : 'right';
            trackGroup.add(wheel);
        }

        const fender = createGlowComponent(new THREE.BoxGeometry(1.1, 0.15, 6.6), 0x00f0ff);
        fender.position.y = 0.55;
        trackGroup.add(fender);

        trackGroup.position.set(side * 2.1, 0.5, 0);
        return trackGroup;
    }
    gepardGroup.add(createTrack(-1));
    gepardGroup.add(createTrack(1));

    // --- Turm ---
    const tankTurret = new THREE.Group();
    tankTurret.position.set(0, 1.8, 0.3);
    gepardGroup.add(tankTurret);

    const turretBody = createGlowComponent(new THREE.BoxGeometry(2.7, 1.3, 3.4), 0x00f0ff);
    turretBody.position.y = 0.65;
    tankTurret.add(turretBody);

    const hatch = createGlowComponent(new THREE.CylinderGeometry(0.5, 0.5, 0.15, 16), 0x00f0ff);
    hatch.position.set(0.6, 1.35, -0.2);
    tankTurret.add(hatch);

    const radarPole = createGlowComponent(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 8), 0x00f0ff);
    radarPole.position.set(0, 1.2, 1.5);
    tankTurret.add(radarPole);

    const radarDishGroup = new THREE.Group();
    radarDishGroup.position.set(0, 1.8, 1.5);
    tankTurret.add(radarDishGroup);
    const dish = createGlowComponent(new THREE.BoxGeometry(2.0, 0.6, 0.1), 0x00f0ff);
    radarDishGroup.add(dish);

    const radarBeamGeo = new THREE.PlaneGeometry(1.5, 3.0);
    const radarBeam = new THREE.Mesh(radarBeamGeo, new THREE.MeshBasicMaterial({
        color: 0x00ffcc,
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
    }));
    radarBeam.rotation.x = -Math.PI / 2.5;
    radarBeam.position.z = -1.5;
    radarDishGroup.add(radarBeam);

    const antennaBase = createGlowComponent(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), 0x00f0ff);
    antennaBase.position.set(-0.8, 1.3, 0.8);
    tankTurret.add(antennaBase);
    const antennaWire = createGlowComponent(new THREE.CylinderGeometry(0.01, 0.02, 2.5, 6), 0x00f0ff);
    antennaWire.position.y = 1.25;
    antennaBase.add(antennaWire);

    const barrelPivot = new THREE.Group();
    barrelPivot.position.set(0, 0.8, -1.0);
    tankTurret.add(barrelPivot);

    const gunGeo = new THREE.CylinderGeometry(0.12, 0.15, 5.0, 12);
    function createGepardGun(side) {
        const gun = createGlowComponent(gunGeo, 0x00ffff);
        gun.rotation.x = Math.PI / 2;
        gun.position.set(side * 1.5, 0.1, -1.8);
        const muzzle = createGlowComponent(new THREE.CylinderGeometry(0.18, 0.12, 0.4, 12), 0x00ffff);
        muzzle.position.y = -2.6;
        gun.add(muzzle);
        return gun;
    }
    barrelPivot.add(createGepardGun(-1));
    barrelPivot.add(createGepardGun(1));

    const mgBaseGroup = new THREE.Group();
    mgBaseGroup.position.set(-0.6, 2.5, -0.2);
    gepardGroup.add(mgBaseGroup);
    const mgPivot = new THREE.Group();
    mgBaseGroup.add(mgPivot);
    const mgBody = createGlowComponent(new THREE.BoxGeometry(0.25, 0.25, 1.0), 0xff00aa);
    mgPivot.add(mgBody);
    const mgBarrelMat = new THREE.MeshBasicMaterial({ color: 0xff00aa });
    const mgBarrelMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), mgBarrelMat);
    mgBarrelMesh.rotation.x = Math.PI / 2;
    mgBarrelMesh.position.set(0, 0, -0.9);
    mgPivot.add(mgBarrelMesh);
    const mgMuzzleLight = new THREE.PointLight(0xff00aa, 0, 15);
    mgMuzzleLight.position.set(0, 0, -1.8);
    mgPivot.add(mgMuzzleLight);

    const frontLightGeo = new THREE.BoxGeometry(0.4, 0.2, 0.1);
    const leftLight = createGlowComponent(frontLightGeo, 0x00ffff, 0x00ffff);
    leftLight.position.set(-1.4, 1.4, -3.1);
    gepardGroup.add(leftLight);
    const rightLight = createGlowComponent(frontLightGeo, 0x00ffff, 0x00ffff);
    rightLight.position.set(1.4, 1.4, -3.1);
    gepardGroup.add(rightLight);

    const backLightGeo = new THREE.BoxGeometry(0.4, 0.2, 0.1);
    const leftBackLight = createGlowComponent(backLightGeo, 0xff0000, 0xff0000);
    leftBackLight.position.set(-1.4, 1.4, 3.4);
    gepardGroup.add(leftBackLight);
    const rightBackLight = createGlowComponent(backLightGeo, 0xff0000, 0xff0000);
    rightBackLight.position.set(1.4, 1.4, 3.4);
    gepardGroup.add(rightBackLight);

    function createFlashTex() {
        const c = document.createElement(\'canvas\');
        c.width = 128;
        c.height = 128;
        const ctx = c.getContext(\'2d\');
        const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0.0, \'rgba(255, 255, 255, 1)\');
        g.addColorStop(0.3, \'rgba(0, 240, 255, 1)\');
        g.addColorStop(1.0, \'rgba(0, 0, 0, 0)\');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(c);
    }
    const flashSprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: createFlashTex(),
        color: 0x00ffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending
    }));
    flashSprite.scale.set(4, 4, 1);
    flashSprite.position.set(0, 0, -3.5);
    barrelPivot.add(flashSprite);

    return {
        group: gepardGroup,
        tankTurret,
        barrelPivot,
        mgBaseGroup, // Ensure this exists or is passed correctly
        mgPivot,
        mgMuzzleLight,
        mgBarrelMat, // Ensure this exists or is passed correctly
        flashSprite,
        radarDishGroup,
        antennaWire,
        trackSegments,
        trackOffsets: { L: 0, R: 0 },
        currentTilt: { x: 0, z: 0 },
        currentYaw: 0,
        currentPitch: 0,
        currentMgYaw: 0,
        currentMgPitch: 0
    };
}

export function updateGepard(gepardData, state, CONFIG, keys, THREE) {
    const { group, mgMuzzleLight, mgBarrelMat, mgPivot, trackSegments, trackOffsets } = gepardData;

    if (mgMuzzleLight) mgMuzzleLight.intensity *= 0.6;
    state.mgHeat = Math.max(0, state.mgHeat - 0.008);
    if (mgBarrelMat) mgBarrelMat.color.setHSL(0.95 - state.mgHeat * 0.1, 1.0, 0.5 + state.mgHeat * 0.4);
    if (mgPivot) mgPivot.position.lerp(new THREE.Vector3(0, 0, 0), 0.2);

    if (state.isInsideTank) {
        const prevSpeed = state.speed;
        state.turnVelocity = 0;

        if (!state.isGameOver && !state.isVictory) {
            if (keys.w) state.speed = Math.min(state.speed + CONFIG.acceleration, CONFIG.maxSpeed);
            if (keys.s) state.speed = Math.max(state.speed - CONFIG.acceleration, -CONFIG.maxSpeed * 0.6);
            if (keys.a) { group.rotation.y += CONFIG.turnSpeed; state.turnVelocity = CONFIG.turnSpeed; }
            if (keys.d) { group.rotation.y -= CONFIG.turnSpeed; state.turnVelocity = -CONFIG.turnSpeed; }
        }

        if (isNaN(state.speed)) state.speed = 0;
        state.speed *= CONFIG.friction;

        const accelerationDelta = state.speed - prevSpeed;
        group.translateZ(-state.speed);

        trackOffsets.L -= (state.speed + state.turnVelocity * 2.0) * 0.12;
        trackOffsets.R -= (state.speed - state.turnVelocity * 2.0) * 0.12;

        const trackLen = 6.4;
        const trackHeight = 0.82;

        if (trackSegments) {
            trackSegments.forEach(seg => {
                const offset = (seg.side === 'left') ? trackOffsets.L : trackOffsets.R;
                const progress = ((seg.index / seg.total) + offset) % 1.0;
                const p = (progress < 0) ? 1.0 + progress : progress;

                let y = 0, z = 0, rotX = 0;
                const halfLen = trackLen * 0.46;
                const radius = trackHeight * 0.5;

                if (p < 0.4) {
                    z = -halfLen + (p / 0.4) * (halfLen * 2); y = radius; rotX = 0;
                } else if (p < 0.5) {
                    const angle = ((p - 0.4) / 0.1) * Math.PI;
                    z = halfLen + Math.sin(angle) * radius; y = Math.cos(angle) * radius; rotX = angle;
                } else if (p < 0.9) {
                    z = halfLen - ((p - 0.5) / 0.4) * (halfLen * 2); y = -radius; rotX = Math.PI;
                } else {
                    const angle = Math.PI + ((p - 0.9) / 0.1) * Math.PI;
                    z = -halfLen + Math.sin(angle) * radius; y = Math.cos(angle) * radius; rotX = angle;
                }
                seg.mesh.position.set(0, y, z);
                seg.mesh.rotation.x = rotX;
            });
        }

        group.traverse(obj => {
            if (obj.userData && obj.userData.isWheel) {
                const wheelSpeed = (obj.userData.side === 'left') ? (state.speed + state.turnVelocity * 2.0) : (state.speed - state.turnVelocity * 2.0);
                obj.rotation.x += wheelSpeed * 2;
            }
        });

        const targetTiltX = -accelerationDelta * 1.5 + Math.sin(Date.now() * 0.015) * 0.02 * Math.abs(state.speed);
        const targetTiltZ = -state.turnVelocity * 0.8;
        gepardData.currentTilt.x = THREE.MathUtils.lerp(gepardData.currentTilt.x, targetTiltX, 0.15);
        gepardData.currentTilt.z = THREE.MathUtils.lerp(gepardData.currentTilt.z, targetTiltZ, 0.15);
        group.rotation.x = gepardData.currentTilt.x;
        group.rotation.z = gepardData.currentTilt.z;
    }
}
