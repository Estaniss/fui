export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1920;

export interface StoryExportOptions {
  fileName?: string;
  background?: string;
  draw: (context: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => void | Promise<void>;
}

export async function renderStoryPng(options: StoryExportOptions): Promise<Blob> {
  if (typeof document === 'undefined') throw new Error('A exportação exige um navegador.');
  const canvas = document.createElement('canvas');
  canvas.width = STORY_WIDTH;
  canvas.height = STORY_HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Não foi possível criar o canvas da retrospectiva.');
  context.fillStyle = options.background ?? '#0E0A14';
  context.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
  await options.draw(context, canvas);
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Não foi possível gerar o PNG.')), 'image/png');
    } catch { reject(new Error('Falha ao gerar o PNG.')); }
  });
}

export async function downloadStory(blob: Blob, fileName = 'fui-retrospectiva.png'): Promise<'download' | 'share' | 'manual'> {
  if (typeof window === 'undefined') return 'manual';
  const file = new File([blob], fileName, { type: 'image/png' });
  try {
    if (navigator.canShare?.({ files: [file] }) && navigator.share) {
      await navigator.share({ files: [file], title: 'Fui! · sua retrospectiva' });
      return 'share';
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return 'manual';
  }
  try {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
    return 'download';
  } catch { return 'manual'; }
}
