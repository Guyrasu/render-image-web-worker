self.onmessage = async (e) => {
    const { bitmaps } = e.data
    
    // Assume all tiles are the same size
    const tw = bitmaps[0].width // Tile width
    const th = bitmaps[0].height // Tile height

    // Create a large canvas (3x3 grid)
    const canvas = new OffscreenCanvas(tw * 3, th * 3)
    const ctx = canvas.getContext('2d')
    
    // Loop through and draw in grid positions
    bitmaps.forEach( (bitmap, index) => {
        const x = (index % 3) * tw
        const y = Math.floor(index / 3) * th
        ctx.drawImage( bitmap, x, y )
    } )

    // Add a subtle "Friendly" overlay to the whole map
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = 'rgba(0, 200, 255, 0.05)' // "Friendly" green tint
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Transfer back
    const mergedBitmap = canvas.transferToImageBitmap()
    self.postMessage({ mergedBitmap }, [mergedBitmap])
};