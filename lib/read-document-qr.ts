export async function readDocumentQr(file: File): Promise<string | null> {
  if (file.size > 25 * 1024 * 1024) throw new Error('Choose an image smaller than 25 MB.');
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 2400 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d', {willReadFrequently:true});
    if (!context) throw new Error('Image scanning is unavailable in this browser.');
    context.drawImage(image,0,0,canvas.width,canvas.height);
    const pixels = context.getImageData(0,0,canvas.width,canvas.height);
    const {default: jsQR} = await import('jsqr');
    return jsQR(pixels.data,pixels.width,pixels.height)?.data ?? null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
