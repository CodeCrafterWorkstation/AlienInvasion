/**
 * Alien Invasion - Sky Battle System (Jets, UFOs, Tracers)
 */

export function initSkyBattle(scene, SHIP_COUNT_PER_SIDE, skyShips, skyTracers) {
    try {
        if (typeof THREE.BufferGeometryUtils === 'undefined') {
            console.warn("BufferGeometryUtils not loaded yet, retrying...");
            setTimeout(() => initSkyBattle(scene, SHIP_COUNT_PER_SIDE, skyShips, skyTracers), 500);
            return;
        }

        const THREE_LOCAL = THREE;

        // --- UFO MODELL (Instanced) ---
        const diskGeom = new THREE.CylinderGeometry(4, 4, 1.2, 12);
        const domeGeom = new THREE.SphereGeometry(2, 8, 8, 0, Math.PI * 2, 0, Math.PI / 2);
        domeGeom.translate(0, 0.6, 0);
        const ringGeom = new THREE.TorusGeometry(5, 0.2, 8, 16);
        ringGeom.rotateX(Math.PI / 2);

        const ufoBaseGeom = THREE.BufferGeometryUtils.mergeBufferGeometries([diskGeom, domeGeom, ringGeom]);
        const ufoMat = new THREE.MeshPhongMaterial({
            color: 0x555555,
            emissive: 0x00f0ff,
            emissiveIntensity: 0.5,
            shininess: 100
        });
        const ufoInstancedMesh = new THREE.InstancedMesh(ufoBaseGeom, ufoMat, SHIP_COUNT_PER_SIDE);
        ufoInstancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        scene.add(ufoInstancedMesh);

        // --- REALISTISCHES JET MODELL (3. Gen Fighter Style) ---
        const fuselageGeom = new THREE.CylinderGeometry(0.5, 0.7, 8, 6);
        fuselageGeom.rotateX(Math.PI / 2);

        const noseGeom = new THREE.ConeGeometry(0.5, 2.5, 6);
        noseGeom.rotateX(Math.PI / 2);
        noseGeom.translate(0, 0, 5.25);

        const wingGeom = new THREE.BoxGeometry(9, 0.1, 3.5);
        wingGeom.translate(0, -0.1, 0.5);

        const tailFinGeom = new THREE.BoxGeometry(0.1, 2, 2);
        tailFinGeom.translate(0, 1, -3);

        const horizTailGeom = new THREE.BoxGeometry(4, 0.1, 1.5);
        horizTailGeom.translate(0, -0.1, -3.5);

        const planeBaseGeom = THREE.BufferGeometryUtils.mergeBufferGeometries([
            fuselageGeom, noseGeom, wingGeom, tailFinGeom, horizTailGeom
        ]);

        const planeMat = new THREE.MeshPhongMaterial({
            color: 0x556655, // Militärisches Graugrün
            specular: 0x444444,
            shininess: 50
        });
        const planeInstancedMesh = new THREE.InstancedMesh(planeBaseGeom, planeMat, SHIP_COUNT_PER_SIDE);
        planeInstancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        scene.add(planeInstancedMesh);

        for (let i = 0; i < SHIP_COUNT_PER_SIDE * 2; i++) {
            const isUfo = i < SHIP_COUNT_PER_SIDE;
            const ship = {
                type: isUfo ? 'ufo' : 'plane',
                index: isUfo ? i : i - SHIP_COUNT_PER_SIDE,
                position: new THREE.Vector3(
                    (Math.random() - 0.5) * 2500,
                    250 + Math.random() * 400,
                    (Math.random() - 0.5) * 2500
                ),
                velocity: new THREE.Vector3(),
                phase: Math.random() * Math.PI * 2,
                seed: Math.random(),
                fireCooldown: 0,
                burstCount: 0
            };
            skyShips.push(ship);
        }

        // Erhöhter Tracer-Pool für intensives segmentiertes Feuer
        for (let i = 0; i < 500; i++) {
            const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending });
            const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 1)]);
            const line = new THREE.Line(lineGeo, lineMat);
            line.visible = false;
            scene.add(line);
            skyTracers.push({ mesh: line, life: 0, pos: new THREE.Vector3(), vel: new THREE.Vector3() });
        }

        return { ufoInstancedMesh, planeInstancedMesh };
    } catch (e) {
        console.error("Critical error in initSkyBattle:", e);
    }
}

export function updateSkyBattle(params) {
    const {
        ufoInstancedMesh,
        planeInstancedMesh,
        skyShips,
        skyTracers,
        camera,
        difficultyFactor,
        playFlyBy,
        playSkyFire,
        playShipExplosion,
        createMiniExplosion,
        spawnAmbientFlak,
        playSkyExplosion,
        triggerPlayerTakeHit
    } = params;

    if (!ufoInstancedMesh || !planeInstancedMesh) return;

    const time = Date.now() * 0.0005;
    const nowMs = Date.now();
    const tempMatrix = new THREE.Matrix4();
    const tempQuat = new THREE.Quaternion();
    const tempScale = new THREE.Vector3(1, 1, 1);
    const lookTarget = new THREE.Vector3();

    skyShips.forEach(ship => {
        const s = ship.seed * 100;
        const t = time * (0.2 + ship.seed * 0.2) + ship.phase;

        let targetX, targetY, targetZ;
        let speedScale = ship.type === 'ufo' ? 4.5 : 6.0;

        if (ship.type === 'plane') {
            targetX = Math.sin(t * 0.3 + s) * 2500 + Math.cos(t * 0.1) * 800;
            targetZ = Math.cos(t * 0.2 + s) * 2500 + Math.sin(t * 0.1) * 800;
            targetY = 250 + (Math.sin(t * 0.5 + s) * 0.5 + 0.5) * 800;

            if (((t + s) % 10) > 8) targetY += 400;

            const targetPos = new THREE.Vector3(targetX, targetY, targetZ);
            const desiredVelocity = targetPos.sub(ship.position).normalize().multiplyScalar(speedScale);
            ship.velocity.lerp(desiredVelocity, 0.008);
        } else {
            targetX = Math.sin(t * 0.7 + s) * 1200 + Math.cos(t * 0.3) * 400;
            targetZ = Math.cos(t * 0.5 + s) * 1200 + Math.sin(t * 0.4) * 400;
            targetY = 150 + (Math.sin(t * 0.4 + s * 2) * 0.5 + 0.5) * 600;

            const targetPos = new THREE.Vector3(targetX, targetY, targetZ);
            const desiredVelocity = targetPos.sub(ship.position).normalize().multiplyScalar(speedScale);
            ship.velocity.lerp(desiredVelocity, 0.04);
        }

        ship.position.add(ship.velocity);

        lookTarget.copy(ship.position).add(ship.velocity);
        tempMatrix.lookAt(ship.position, lookTarget, THREE.Object3D.DefaultUp);
        tempQuat.setFromRotationMatrix(tempMatrix);

        if (ship.type === 'plane') {
            const forward = ship.velocity.clone().normalize();
            const up = THREE.Object3D.DefaultUp;
            const right = new THREE.Vector3().crossVectors(up, forward).normalize();

            const targetPos = new THREE.Vector3(targetX, targetY, targetZ);
            const desiredDir = targetPos.sub(ship.position).normalize();
            const bankingFactor = desiredDir.dot(right);

            const rollAngle = bankingFactor * 1.8;
            const rollingQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -rollAngle);

            const pitchAngle = (ship.velocity.y / speedScale) * 0.5;
            const pitchingQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -pitchAngle);

            tempQuat.multiply(rollingQuat).multiply(pitchingQuat);
        } else {
            const sideSteer = Math.sin(t * 2.0) * 0.2;
            const rollingQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), sideSteer);
            tempQuat.multiply(rollingQuat);
        }

        tempMatrix.compose(ship.position, tempQuat, tempScale);
        if (ship.type === 'ufo') {
            ufoInstancedMesh.setMatrixAt(ship.index, tempMatrix);
        } else {
            planeInstancedMesh.setMatrixAt(ship.index, tempMatrix);
        }

        const dist = ship.position.distanceTo(camera.position);
        if (dist < 150) {
            if (nowMs - (ship.lastFlyByTime || 0) > 1500 && Math.random() > 0.98) {
                if (typeof playFlyBy === 'function') {
                    playFlyBy(ship.position, ship.velocity);
                    ship.lastFlyByTime = nowMs;
                }
            }
        }
    });

    ufoInstancedMesh.instanceMatrix.needsUpdate = true;
    planeInstancedMesh.instanceMatrix.needsUpdate = true;

    // Combat Logic
    skyShips.forEach(ship => {
        if (ship.fireCooldown > 0) {
            ship.fireCooldown--;
        } else {
            if (Math.random() > 0.05) {
                ship.fireCooldown = 5 + Math.random() * 10;
                return;
            }

            const isUfo = (ship.type === 'ufo');
            const SHIP_COUNT_PER_SIDE = skyShips.length / 2;
            const firstEnemyIdx = isUfo ? SHIP_COUNT_PER_SIDE : 0;
            const targetIdx = firstEnemyIdx + Math.floor(Math.random() * SHIP_COUNT_PER_SIDE);
            const target = skyShips[targetIdx];

            const performanceDifficultyFactor = Math.min(difficultyFactor, 2.5);

            if (target && target.position.distanceToSquared(ship.position) < 2250000) {
                const tracer = getSkyTracer(skyTracers);
                if (tracer) {
                    tracer.isMG = (ship.type === 'plane');
                    tracer.mesh.visible = true;
                    tracer.mesh.material.opacity = 1.0;

                    if (tracer.isMG) {
                        tracer.pos.copy(ship.position);
                        tracer.vel.subVectors(target.position, ship.position).normalize().multiplyScalar(22.0);
                        tracer.life = 60;
                        ship.fireCooldown = (20 + Math.random() * 30) / performanceDifficultyFactor;
                        if (typeof playSkyFire === 'function') playSkyFire(ship.position, true);
                    } else {
                        const positions = tracer.mesh.geometry.attributes.position;
                        positions.setXYZ(0, ship.position.x, ship.position.y, ship.position.z);
                        positions.setXYZ(1, target.position.x, target.position.y, target.position.z);
                        positions.needsUpdate = true;
                        tracer.life = 10;
                        ship.fireCooldown = (150 + Math.random() * 100) / performanceDifficultyFactor;
                        if (typeof playSkyFire === 'function') playSkyFire(ship.position, false);
                    }

                    if (Math.random() > 0.90) {
                        if (typeof playShipExplosion === 'function') playShipExplosion(target.position.clone(), target.type, target.velocity);
                        target.position.set((Math.random() - 0.5) * 4000, 800 + Math.random() * 400, (Math.random() - 0.5) * 4000);
                    } else if (Math.random() > 0.4) {
                        if (typeof createMiniExplosion === 'function') createMiniExplosion(target.position, ship.type === 'ufo' ? 0x00f0ff : 0xffaa00);
                    }
                }
            }
        }
    });

    // Tracer-Animation
    skyTracers.forEach(tracer => {
        if (tracer.life > 0) {
            tracer.life--;
            if (tracer.isMG) {
                tracer.pos.add(tracer.vel);
                const positions = tracer.mesh.geometry.attributes.position;
                const tLen = 0.15;
                positions.setXYZ(0, tracer.pos.x, tracer.pos.y, tracer.pos.z);
                positions.setXYZ(1,
                    tracer.pos.x - tracer.vel.x * tLen,
                    tracer.pos.y - tracer.vel.y * tLen,
                    tracer.pos.z - tracer.vel.z * tLen
                );
                positions.needsUpdate = true;
                tracer.mesh.material.opacity = Math.random() > 0.1 ? 1.0 : 0.2;

                if (tracer.pos.distanceTo(camera.position) < 4.5 && Math.random() > 0.98) {
                    if (typeof triggerPlayerTakeHit === 'function') triggerPlayerTakeHit();
                    tracer.life = 0;
                }
            } else {
                tracer.mesh.material.opacity *= 0.85;
                const positions = tracer.mesh.geometry.attributes.position;
                for (let i = 0; i < 6; i++) {
                    positions.array[i] += (Math.random() - 0.5) * 0.8;
                }
                positions.needsUpdate = true;
            }

            if (tracer.life <= 0) {
                tracer.mesh.visible = false;
                tracer.mesh.material.opacity = 0;
            }
        }
    });

    if (Math.random() > 0.96) {
        const flakPos = new THREE.Vector3(
            (Math.random() - 0.5) * 2500,
            300 + Math.random() * 600,
            (Math.random() - 0.5) * 2500
        );
        spawnAmbientFlak(scene, flakPos, createMiniExplosion);
        if (typeof playSkyExplosion === 'function') playSkyExplosion(flakPos, true);
    }
}

let skyTracerIdx = 0;
function getSkyTracer(skyTracers) {
    for (let i = 0; i < skyTracers.length; i++) {
        const idx = (skyTracerIdx + i) % skyTracers.length;
        if (skyTracers[idx].life <= 0) {
            skyTracerIdx = (idx + 1) % skyTracers.length;
            return skyTracers[idx];
        }
    }
    return null;
}

export function spawnAmbientFlak(scene, customPos = null, createMiniExplosion) {
    const pos = customPos || new THREE.Vector3(
        (Math.random() - 0.5) * 2000,
        300 + Math.random() * 500,
        (Math.random() - 0.5) * 2000
    );

    if (typeof createMiniExplosion === 'function') createMiniExplosion(pos, 0xffaa00);

    const light = new THREE.PointLight(0xffaa00, 50, 400);
    light.position.copy(pos);
    scene.add(light);

    let frames = 0;
    const animateLight = () => {
        frames++;
        light.intensity *= 0.85;
        if (frames > 20) {
            scene.remove(light);
            light.dispose();
        } else {
            requestAnimationFrame(animateLight);
        }
    };
    animateLight();
}
