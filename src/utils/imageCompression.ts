export interface CompressedImageResult {
  base64: string;
  dataUrl: string;
  mimeType: 'image/jpeg' | 'image/webp';
  width: number;
  height: number;
  byteLength: number;
}

const MAX_INPUT_FILE_BYTES = 18 * 1024 * 1024; // 18 MB

/**
 * Seçilen fotoğrafı tarayıcıda canvas ile yeniden boyutlandırıp JPEG olarak sıkıştırır.
 * Hem AI Vision API kotasını/hızını optimize eder hem de cihaz depolamasını verimli kullanır.
 */
export async function compressImageFileForUpload(
  file: File,
  options?: { maxDimension?: number; quality?: number }
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Lütfen yalnızca geçerli bir resim dosyası (JPG, PNG, WebP) seçin.');
  }
  if (file.size > MAX_INPUT_FILE_BYTES) {
    throw new Error('Seçilen görsel çok büyük (maksimum 18 MB).');
  }

  const maxDimension = options?.maxDimension ?? 1080;
  const quality = options?.quality ?? 0.82;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Görsel okunamadı.'));
      el.src = objectUrl;
    });

    const scale = Math.min(
      1,
      maxDimension / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
    );
    const width = Math.max(1, Math.round((img.naturalWidth || 800) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || 600) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Tarayıcı görsel işleme motoru başlatılamadı.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    const mimeType: 'image/jpeg' = 'image/jpeg';
    const dataUrl = canvas.toDataURL(mimeType, quality);
    const commaIdx = dataUrl.indexOf(',');
    const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
    if (!base64) {
      throw new Error('Görsel sıkıştırılamadı.');
    }

    const byteLength = Math.floor((base64.length * 3) / 4);
    return {
      base64,
      dataUrl,
      mimeType,
      width,
      height,
      byteLength,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
