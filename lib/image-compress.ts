export interface CompressedImage {
  apiBase64: string;
  thumbDataUrl: string;
  mimeType: 'image/jpeg';
  approxKb: number;
}

export async function compressHazardImage(file: File): Promise<CompressedImage> {
  if (file.size === 0) {
    throw new Error('Selected image file is empty.');
  }
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width <= 0 || bitmap.height <= 0) {
      throw new Error('Image has invalid dimensions.');
    }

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

    let apiDataUrl = encode(1024, 0.72);
    let apiBase64 = apiDataUrl.replace(/^data:image\/jpeg;base64,/, '');

    // Step down resolution/quality if a dense photo stays larger than ~1.35 MB base64
    if (apiBase64.length > 1_350_000) {
      apiDataUrl = encode(860, 0.6);
      apiBase64 = apiDataUrl.replace(/^data:image\/jpeg;base64,/, '');
    }

    const thumbDataUrl = encode(280, 0.55);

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
