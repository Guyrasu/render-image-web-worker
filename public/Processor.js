self.onmessage = async (e) => {
    const { bitmap, alias, ext } = e.data;
    
    // 1. Setup Offscreen Canvas
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = canvas.getContext('2d');
    
    // 2. Draw and Process
    ctx.drawImage(bitmap, 0, 0);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(0, 255, 100, 0.15)'; // "Friendly" green tint
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 3. Transfer back
    const processed = canvas.transferToImageBitmap();
    self.postMessage({ processed, alias, ext }, [processed]);
};