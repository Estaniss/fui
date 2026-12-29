export interface ImageCompressionOptions {
  maxDimension?: number;
  quality?: number;
  mimeType?: 'image/jpeg' | 'image/webp';
}

export async function compressImage(file: File, options: ImageCompressionOptions = {}): Promise<Blob> {
  const maxDimension = options.maxDimension ?? 1400;
  const quality = options.quality ?? 0.84;
  const mimeType = options.mimeType ?? 'image/jpeg';
  if (!file.type.startsWith('image/')) throw new Error('O arquivo selecionado não é uma imagem.');
  if (typeof document === 'undefined') throw new Error('A compressão de imagem exige um navegador.');

  const source = await createImageBitmap(file).catch(() => { throw new Error('Não foi possível abrir esta imagem.'); });
  try {
    const scale = Math.min(1, maxDimension / Math.max(source.width, source.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(source.width * scale));
    canvas.height = Math.max(1, Math.round(source.height * scale));
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Não foi possível preparar a imagem para compressão.');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => {
      try {
        canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Falha ao comprimir a imagem.')), mimeType, quality);
      } catch { reject(new Error('Falha ao exportar a imagem comprimida.')); }
    });
  } finally { source.close(); }
}
