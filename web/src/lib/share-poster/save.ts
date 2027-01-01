export interface SharePosterAsset {
  dataUrl: string;
  blob: Blob;
}

export function dataUrlToPngBlob(dataUrl: string): Blob {
  const comma = dataUrl.indexOf(',');
  const raw = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  const binary = atob(raw);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: 'image/png' });
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  if (typeof canvas.toBlob !== 'function') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob && blob.size > 0 ? blob : null), 'image/png');
    } catch {
      resolve(null);
    }
  });
}

export async function blobFromCanvas(canvas: HTMLCanvasElement, dataUrl: string): Promise<Blob> {
  const fromCanvas = await canvasToPngBlob(canvas);
  if (fromCanvas) return fromCanvas;
  return dataUrlToPngBlob(dataUrl);
}

export function createPosterFile(blob: Blob, fileName: string): File {
  const type = blob.type || 'image/png';
  try {
    if (typeof File === 'function') {
      return new File([blob], fileName, { type, lastModified: Date.now() });
    }
  } catch {
    // Older WebViews may expose File without a usable constructor.
  }
  const fallback = blob.slice(0, blob.size, type) as File;
  try {
    Object.defineProperties(fallback, {
      name: { configurable: true, value: fileName },
      lastModified: { configurable: true, value: Date.now() },
    });
  } catch {
    // Ignore if the Blob cannot be annotated.
  }
  return fallback;
}

export function isAbortError(error: unknown): boolean {
  return Boolean(error && typeof error === 'object' && 'name' in error && (error as { name?: string }).name === 'AbortError');
}

export function canSharePosterFile(file: File): boolean {
  if (typeof navigator === 'undefined') return false;
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') return false;
  try {
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

export function downloadPosterBlob(blob: Blob, fileName: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 5000);
}
