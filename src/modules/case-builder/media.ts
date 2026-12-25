import {
  JPEG_QUALITY,
  MAX_IMAGE_DIMENSION,
  MAX_PDF_BYTES,
  type AttachmentMime
} from './schema';

export type AttachmentErrorCode = 'limit' | 'unsupported' | 'pdf_too_large' | 'decode_failed';

export class AttachmentProcessError extends Error {
  readonly code: AttachmentErrorCode;

  constructor(code: AttachmentErrorCode) {
    super(`Attachment processing failed: ${code}`);
    this.name = 'AttachmentProcessError';
    this.code = code;
  }
}

export interface ProcessedAttachment {
  bytes: Uint8Array<ArrayBuffer>;
  mime: AttachmentMime;
  sizeBytes: number;
  fileName?: string;
}

export function fitDimensions(
  width: number,
  height: number,
  maxSide = MAX_IMAGE_DIMENSION
): { width: number; height: number } {
  if (width <= 0 || height <= 0) return { width: 1, height: 1 };
  const longest = Math.max(width, height);
  if (longest <= maxSide) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  const scale = maxSide / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale))
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function hasPdfMagic(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

function isPdfCandidate(file: File): boolean {
  if (file.type === 'application/pdf') return true;
  return !file.type && file.name.toLowerCase().endsWith('.pdf');
}

function isImageCandidate(file: File): boolean {
  if (file.type.startsWith('image/')) return true;
  return !file.type && /\.(jpe?g|png|webp|gif|bmp)$/i.test(file.name);
}

async function decodeImageSource(
  file: File
): Promise<{ source: CanvasImageSource; width: number; height: number; cleanup: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close()
      };
    } catch {
      // fallback to HTMLImageElement
    }
  }

  const tempUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new AttachmentProcessError('decode_failed'));
      el.src = tempUrl;
    });
    return {
      source: img,
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      cleanup: () => URL.revokeObjectURL(tempUrl)
    };
  } catch (err) {
    URL.revokeObjectURL(tempUrl);
    throw err;
  }
}

async function compressImageToJpeg(file: File): Promise<Uint8Array<ArrayBuffer>> {
  const decoded = await decodeImageSource(file);
  const canvas = document.createElement('canvas');
  try {
    const target = fitDimensions(decoded.width, decoded.height, MAX_IMAGE_DIMENSION);
    canvas.width = target.width;
    canvas.height = target.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new AttachmentProcessError('decode_failed');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, target.width, target.height);
    ctx.drawImage(decoded.source, 0, 0, target.width, target.height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY)
    );
    if (!blob) throw new AttachmentProcessError('decode_failed');
    const buf = await blob.arrayBuffer();
    return new Uint8Array(buf);
  } finally {
    decoded.cleanup();
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function processAttachmentFile(file: File): Promise<ProcessedAttachment> {
  if (isPdfCandidate(file)) {
    if (file.size > MAX_PDF_BYTES) {
      throw new AttachmentProcessError('pdf_too_large');
    }
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_PDF_BYTES) {
      throw new AttachmentProcessError(bytes.byteLength > MAX_PDF_BYTES ? 'pdf_too_large' : 'decode_failed');
    }
    if (!hasPdfMagic(bytes)) {
      throw new AttachmentProcessError('unsupported');
    }
    return {
      bytes,
      mime: 'application/pdf',
      sizeBytes: bytes.byteLength,
      fileName: file.name.trim().slice(0, 120) || undefined
    };
  }

  if (isImageCandidate(file)) {
    try {
      const bytes = await compressImageToJpeg(file);
      return {
        bytes,
        mime: 'image/jpeg',
        sizeBytes: bytes.byteLength
      };
    } catch (err) {
      if (err instanceof AttachmentProcessError) throw err;
      throw new AttachmentProcessError('decode_failed');
    }
  }

  throw new AttachmentProcessError('unsupported');
}
