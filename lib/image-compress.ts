export interface CompressedImage {
  apiBase64: string;
  thumbDataUrl: string;
  mimeType: 'image/jpeg';
  approxKb: number;
}

export async function compressHazardImage(file: File): Promise<CompressedImage> {
  const bitmap = await createImageBitmap(file);
  try {
    const encode = (maxW: number, quality: number): string => {
      const scale = Math.min(1, maxW / bitmap.width);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Could not initialize image canvas.');
      }
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', quality);
    };

    const apiDataUrl = encode(1024, 0.72);
    const thumbDataUrl = encode(280, 0.55);
    const apiBase64 = apiDataUrl.replace(/^data:image\/jpeg;base64,/, '');

    return {
      apiBase64,
      thumbDataUrl,
      mimeType: 'image/jpeg',
      approxKb: Math.max(1, Math.round((apiBase64.length * 0.75) / 1024)),
    };
  } finally {
    bitmap.close();
  }
}
