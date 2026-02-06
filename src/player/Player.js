import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

export class Player {
    constructor(camera, domElement, world, scene) {
        this.camera = camera;
        this.world = world;
        this.scene = scene;
        this.controls = new PointerLockControls(camera, domElement);

        this.velocity = new THREE.Vector3();
        this.direction = new THREE.Vector3();

        this.moveForward = false;
        this.moveBackward = false;
        this.moveLeft = false;
        this.moveRight = false;
        this.canJump = false;

        this.speed = 10;
        this.jumpForce = 15;
        this.gravity = 30;

        this.height = 1.7;
        this.radius = 0.3;

        // Interaction
        this.raycaster = new THREE.Raycaster();
        this.raycaster.far = 6;

        const geometry = new THREE.BoxGeometry(1.01, 1.01, 1.01);
        const edges = new THREE.EdgesGeometry(geometry);
        this.highlightMesh = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x000000 }));
        this.scene.add(this.highlightMesh);
        this.highlightMesh.visible = false;

        this.targetBlock = null;
        this.placeBlockPos = null;
        this.selectedBlockType = 2; // Default Dirt

        this.setupInputs();
    }

    setupInputs() {
        const onKeyDown = (event) => {
            switch (event.code) {
                case 'ArrowUp':
                case 'KeyW': this.moveForward = true; break;
                case 'ArrowLeft':
                case 'KeyA': this.moveLeft = true; break;
                case 'ArrowDown':
                case 'KeyS': this.moveBackward = true; break;
                case 'ArrowRight':
                case 'KeyD': this.moveRight = true; break;
                case 'Space':
                    if (this.canJump === true) {
                        this.velocity.y += this.jumpForce;
                        this.canJump = false;
                    }
                    break;
            }
            // Block selection
            if (event.key >= '1' && event.key <= '5') {
                this.selectedBlockType = parseInt(event.key);
                // Optional: Show UI update
            }
        };

        const onKeyUp = (event) => {
            switch (event.code) {
                case 'ArrowUp':
                case 'KeyW': this.moveForward = false; break;
                case 'ArrowLeft':
                case 'KeyA': this.moveLeft = false; break;
                case 'ArrowDown':
                case 'KeyS': this.moveBackward = false; break;
                case 'ArrowRight':
                case 'KeyD': this.moveRight = false; break;
            }
        };

        const onMouseDown = (event) => {
            if (!this.controls.isLocked) return;
            if (!this.targetBlock) return;

            if (event.button === 0) { // Left Click: Destroy
                this.world.removeBlock(this.targetBlock.x, this.targetBlock.y, this.targetBlock.z);
            } else if (event.button === 2) { // Right Click: Place
                const px = this.placeBlockPos.x;
                const py = this.placeBlockPos.y;
                const pz = this.placeBlockPos.z;

                // Prevent placing inside player
                const playerX = this.camera.position.x;
                const playerY = this.camera.position.y;
                const playerZ = this.camera.position.z;

                // Simple AABB check
                // Player box: x-0.3 to x+0.3, y-1.7 to y, z-0.3 to z+0.3
                // Block box: px to px+1, py to py+1, pz to pz+1

                const pBoxMinX = playerX - 0.3;
                const pBoxMaxX = playerX + 0.3;
                const pBoxMinY = playerY - 1.7;
                const pBoxMaxY = playerY;
                const pBoxMinZ = playerZ - 0.3;
                const pBoxMaxZ = playerZ + 0.3;

                const bBoxMinX = px;
                const bBoxMaxX = px + 1;
                const bBoxMinY = py;
                const bBoxMaxY = py + 1;
                const bBoxMinZ = pz;
                const bBoxMaxZ = pz + 1;

                const overlap = (pBoxMinX < bBoxMaxX && pBoxMaxX > bBoxMinX) &&
                                (pBoxMinY < bBoxMaxY && pBoxMaxY > bBoxMinY) &&
                                (pBoxMinZ < bBoxMaxZ && pBoxMaxZ > bBoxMinZ);

                if (!overlap) {
                     this.world.addBlock(px, py, pz, this.selectedBlockType);
                }
            }
        };

        document.addEventListener('keydown', onKeyDown);
        document.addEventListener('keyup', onKeyUp);
        document.addEventListener('mousedown', onMouseDown);

        // Click to lock
        const ui = document.getElementById('ui');
        const instructions = document.getElementById('instructions');

        ui.addEventListener('click', () => {
            this.controls.lock();
        });

        this.controls.addEventListener('lock', () => {
            instructions.style.display = 'none';
        });

        this.controls.addEventListener('unlock', () => {
            instructions.style.display = 'block';
        });
    }

    update(delta) {
        if (!this.controls.isLocked) return;

        // Apply Damping
        this.velocity.x -= this.velocity.x * 10.0 * delta;
        this.velocity.z -= this.velocity.z * 10.0 * delta;

        // Gravity
        this.velocity.y -= this.gravity * delta;

        // Input Direction
        this.direction.z = Number(this.moveForward) - Number(this.moveBackward);
        this.direction.x = Number(this.moveRight) - Number(this.moveLeft);
        this.direction.normalize();

        if (this.moveForward || this.moveBackward) this.velocity.z -= this.direction.z * this.speed * 10.0 * delta;
        if (this.moveLeft || this.moveRight) this.velocity.x -= this.direction.x * this.speed * 10.0 * delta;

        // Move and Collide
        this.controls.moveRight(-this.velocity.x * delta);
        if (this.checkCollision(this.camera.position)) {
            this.controls.moveRight(this.velocity.x * delta);
            this.velocity.x = 0;
        }

        this.controls.moveForward(this.velocity.z * delta);
        if (this.checkCollision(this.camera.position)) {
            this.controls.moveForward(-this.velocity.z * delta);
            this.velocity.z = 0;
        }

        this.camera.position.y += this.velocity.y * delta;

        if (this.checkCollision(this.camera.position)) {
            if (this.velocity.y < 0) {
                this.canJump = true;
                this.velocity.y = 0;
                this.camera.position.y = Math.ceil(this.camera.position.y - this.height) + this.height + 0.001;
            } else {
                this.velocity.y = 0;
                this.camera.position.y = Math.floor(this.camera.position.y) - 0.001;
            }
        }

        if (this.camera.position.y < -20) {
             this.velocity.y = 0;
             this.camera.position.y = 20;
        }

        this.updateInteraction();
    }

    updateInteraction() {
        this.highlightMesh.visible = false;
        this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);

        const meshes = Object.values(this.world.meshes);
        const intersects = this.raycaster.intersectObjects(meshes);

        if (intersects.length > 0) {
            const hit = intersects[0];
            const p = hit.point;
            const n = hit.face.normal;

            // Adjust point slightly inside block for destroy, outside for place
            // Important: THREE.Raycaster intersection on InstancedMesh returns point in world space.

            // Target (Break)
            const tx = Math.round(p.x - n.x * 0.001);
            const ty = Math.round(p.y - n.y * 0.001);
            const tz = Math.round(p.z - n.z * 0.001);

            this.targetBlock = { x: tx, y: ty, z: tz };

            // Place
            const px = Math.round(p.x + n.x * 0.001);
            const py = Math.round(p.y + n.y * 0.001);
            const pz = Math.round(p.z + n.z * 0.001);

            this.placeBlockPos = { x: px, y: py, z: pz };

            this.highlightMesh.position.set(tx + 0.5, ty + 0.5, tz + 0.5);
            this.highlightMesh.visible = true;
        } else {
            this.targetBlock = null;
        }
    }

    checkCollision(pos) {
        const x = pos.x;
        const y = pos.y - this.height + 0.5;
        const z = pos.z;

        if (this.world.getBlock(Math.round(x), Math.round(y), Math.round(z))) return true;
        if (this.world.getBlock(Math.round(x), Math.round(y + 1), Math.round(z))) return true;

        return false;
    }
}
