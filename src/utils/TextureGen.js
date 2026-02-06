import * as THREE from 'three';

export class TextureGen {
    constructor() {
        this.size = 64;
    }

    createCanvas() {
        const canvas = document.createElement('canvas');
        canvas.width = this.size;
        canvas.height = this.size;
        return canvas;
    }

    getNoise(ctx, colorBase, density = 1) {
        const w = this.size;
        const h = this.size;
        const idata = ctx.createImageData(w, h);
        const buffer32 = new Uint32Array(idata.data.buffer);
        const len = buffer32.length;

        // Parse base color
        const baseColor = new THREE.Color(colorBase);
        const r = Math.floor(baseColor.r * 255);
        const g = Math.floor(baseColor.g * 255);
        const b = Math.floor(baseColor.b * 255);

        for (let i = 0; i < len; i++) {
            const grain = (Math.random() - 0.5) * 40 * density;
            const r_ = Math.min(255, Math.max(0, r + grain));
            const g_ = Math.min(255, Math.max(0, g + grain));
            const b_ = Math.min(255, Math.max(0, b + grain));

            // ABGR order for little-endian
            buffer32[i] = (255 << 24) | (b_ << 16) | (g_ << 8) | r_;
        }
        ctx.putImageData(idata, 0, 0);
    }

    generateTexture(type) {
        if (type === 'grass_side') return this.generateGrassSide();
        if (type === 'wood_side') return this.generateWoodSide();
        if (type === 'wood_top') return this.generateWoodTop();

        const canvas = this.createCanvas();
        const ctx = canvas.getContext('2d');

        let color = '#ffffff';
        let density = 1;

        switch(type) {
            case 'grass_top': color = '#55aa55'; density = 1.0; break;
            case 'dirt': color = '#6b4e34'; density = 1.2; break;
            case 'stone': color = '#777777'; density = 1.5; break;
            case 'leaves': color = '#228822'; density = 1.8; break;
            case 'bedrock': color = '#333333'; density = 2.5; break;
            default: color = '#ff00ff';
        }

        this.getNoise(ctx, color, density);

        const texture = new THREE.CanvasTexture(canvas);
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.NearestFilter;
        texture.colorSpace = THREE.SRGBColorSpace;
        return texture;
    }

    generateGrassSide() {
        const canvas = this.createCanvas();
        const ctx = canvas.getContext('2d');

        // Dirt base
        this.getNoise(ctx, '#6b4e34', 1.2);

        // Grass top overlay
        const topCanvas = this.createCanvas();
        const topCtx = topCanvas.getContext('2d');
        // Make sure this matches grass_top color roughly
        this.getNoise(topCtx, '#55aa55', 1.0);

        // Draw grass hanging down
        ctx.drawImage(topCanvas, 0, 0, this.size, this.size / 3);

        // Add some noise drippings
        for(let i=0; i<20; i++) {
            const x = Math.random() * this.size;
            const h = Math.random() * (this.size/2);
            ctx.fillStyle = '#55aa55';
            ctx.fillRect(x, this.size/3, 2, h * 0.2);
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.NearestFilter;
        texture.colorSpace = THREE.SRGBColorSpace;
        return texture;
    }

    generateWoodSide() {
        const canvas = this.createCanvas();
        const ctx = canvas.getContext('2d');

        // Base wood color
        ctx.fillStyle = '#5c4033';
        ctx.fillRect(0, 0, this.size, this.size);

        // Streaks
        ctx.fillStyle = '#4a332a';
        for(let i=0; i<10; i++) {
            const w = Math.random() * 5 + 2;
            const x = Math.random() * this.size;
            ctx.fillRect(x, 0, w, this.size);
        }

        // Add noise
        const nCanvas = this.createCanvas();
        const nCtx = nCanvas.getContext('2d');
        this.getNoise(nCtx, '#5c4033', 0.5);

        ctx.globalAlpha = 0.3;
        ctx.drawImage(nCanvas, 0,0);
        ctx.globalAlpha = 1.0;

        const texture = new THREE.CanvasTexture(canvas);
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.NearestFilter;
        texture.colorSpace = THREE.SRGBColorSpace;
        return texture;
    }

    generateWoodTop() {
         // Cross section (rings)
        const canvas = this.createCanvas();
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#5c4033';
        ctx.fillRect(0,0,this.size,this.size);

        ctx.strokeStyle = '#4a332a';
        ctx.lineWidth = 3;
        for(let r=4; r<this.size/2; r+=6) {
             ctx.beginPath();
             ctx.arc(this.size/2, this.size/2, r, 0, Math.PI*2);
             ctx.stroke();
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.NearestFilter;
        texture.colorSpace = THREE.SRGBColorSpace;
        return texture;
    }
}
