import * as THREE from 'three';
import { Perlin } from '../utils/Perlin.js';

export class World {
    constructor() {
        this.worldSize = 64; // Render distance radius roughly
        this.perlin = new Perlin();
        this.blocks = new Map(); // "x,y,z" -> typeId

        // Materials will be set later
        this.materials = {};
        this.meshes = {};
        this.scene = null;
    }

    setMaterials(materials) {
        this.materials = materials;
    }

    generate() {
        console.log("Generating world...");
        const heightScale = 10;
        const noiseScale = 0.05;

        for (let x = -this.worldSize / 2; x < this.worldSize / 2; x++) {
            for (let z = -this.worldSize / 2; z < this.worldSize / 2; z++) {
                // Ground height
                const n = this.perlin.noise(x * noiseScale, 0, z * noiseScale);
                const h = Math.floor(n * heightScale);

                for (let y = -5; y <= h; y++) {
                    let type = 2; // Dirt
                    if (y === h) type = 1; // Grass
                    else if (y < h - 3) type = 3; // Stone

                    this.setBlock(x, y, z, type);
                }

                // Bedrock layer
                this.setBlock(x, -6, z, 3); // Stone/Bedrock

                // Trees
                if (Math.random() < 0.015 && x > -this.worldSize/2 + 2 && x < this.worldSize/2 - 2 && z > -this.worldSize/2 + 2 && z < this.worldSize/2 - 2) {
                    this.generateTree(x, h + 1, z);
                }
            }
        }
        console.log(`World generated with ${this.blocks.size} blocks.`);
    }

    generateTree(x, y, z) {
        const height = 4 + Math.floor(Math.random() * 3);
        // Trunk
        for (let i = 0; i < height; i++) {
            this.setBlock(x, y + i, z, 4); // Wood
        }
        // Leaves
        for (let lx = x - 2; lx <= x + 2; lx++) {
            for (let lz = z - 2; lz <= z + 2; lz++) {
                for (let ly = y + height - 2; ly <= y + height + 1; ly++) {
                    if (Math.abs(lx - x) + Math.abs(lz - z) + Math.abs(ly - (y + height)) <= 3) {
                         if (!this.getBlock(lx, ly, lz)) {
                             this.setBlock(lx, ly, lz, 5); // Leaves
                         }
                    }
                }
            }
        }
    }

    setBlock(x, y, z, type) {
        this.blocks.set(`${x},${y},${z}`, type);
    }

    getBlock(x, y, z) {
        return this.blocks.get(`${x},${y},${z}`);
    }

    removeBlock(x, y, z) {
        if (this.blocks.delete(`${x},${y},${z}`)) {
            this.buildMeshes(this.scene);
        }
    }

    addBlock(x, y, z, type) {
        this.blocks.set(`${x},${y},${z}`, type);
        this.buildMeshes(this.scene);
    }

    buildMeshes(scene) {
        if (scene) this.scene = scene;
        if (!this.scene) return;

        // Remove old meshes
        for (const key in this.meshes) {
            this.scene.remove(this.meshes[key]);
            if (this.meshes[key].geometry) this.meshes[key].geometry.dispose();
        }
        this.meshes = {};

        // Group blocks by type
        const blocksByType = {};
        for (const [key, type] of this.blocks) {
            if (!blocksByType[type]) blocksByType[type] = [];
            const [x, y, z] = key.split(',').map(Number);
            blocksByType[type].push({ x, y, z });
        }

        const baseGeometry = new THREE.BoxGeometry(1, 1, 1);

        for (const type in blocksByType) {
            const positions = blocksByType[type];
            const material = this.materials[type] || new THREE.MeshLambertMaterial({ color: 0xff00ff });

            let geometry = baseGeometry;
            // Handle multi-material groups for BoxGeometry
            if (Array.isArray(material)) {
                geometry = new THREE.BoxGeometry(1, 1, 1);
                geometry.clearGroups();
                // Material Index mapping for BoxGeometry: 0: px, 1: nx, 2: py, 3: ny, 4: pz, 5: nz
                // Each face has 2 triangles (6 vertices)
                geometry.addGroup(0, 6, 0); // px
                geometry.addGroup(6, 6, 1); // nx
                geometry.addGroup(12, 6, 2); // py
                geometry.addGroup(18, 6, 3); // ny
                geometry.addGroup(24, 6, 4); // pz
                geometry.addGroup(30, 6, 5); // nz
            }

            const mesh = new THREE.InstancedMesh(geometry, material, positions.length);
            mesh.castShadow = true;
            mesh.receiveShadow = true;

            const dummy = new THREE.Object3D();
            for (let i = 0; i < positions.length; i++) {
                const pos = positions[i];
                dummy.position.set(pos.x, pos.y, pos.z);
                dummy.updateMatrix();
                mesh.setMatrixAt(i, dummy.matrix);
            }

            mesh.instanceMatrix.needsUpdate = true;
            this.scene.add(mesh);
            this.meshes[type] = mesh;
        }
    }
}
