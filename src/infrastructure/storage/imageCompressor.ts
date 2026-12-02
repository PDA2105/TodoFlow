import { UI_TEXT } from '../../constants/i18n';
import { db, type AttachmentRecord } from '../persistence/TodoFlowDatabase';
import { StorageQuotaError } from '../persistence/LocalDexieRepository';

const MAX_IMAGE_WIDTH = 1600;
const MAX_INPUT_IMAGE_BYTES = 20 * 1024 * 1024;
const WEBP_QUALITY = 0.85;

/**
 * Re-encodes any image File/Blob through <canvas> into image/webp to strip metadata
 * and minimize IndexedDB footprint.
 */
export async function compressImageToWebP(file: Blob): Promise<Blob> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Only image files are supported');
  }
  if (file.size > MAX_INPUT_IMAGE_BYTES) {
    throw new Error('Image exceeds maximum allowed size (20MB)');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode pasted image'));
      el.src = objectUrl;
    });

    const scale = img.width > MAX_IMAGE_WIDTH ? MAX_IMAGE_WIDTH / img.width : 1;
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }
    ctx.drawImage(img, 0, 0, width, height);

    const webpBlob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), 'image/webp', WEBP_QUALITY);
    });

    if (!webpBlob) {
      throw new Error('Failed to encode WebP image');
    }
    return webpBlob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function saveWebPAttachment(
  todoId: string,
  imageFile: Blob
): Promise<AttachmentRecord> {
  const webpBlob = await compressImageToWebP(imageFile);
  const record: AttachmentRecord = {
    id: crypto.randomUUID(),
    todoId,
    mimeType: 'image/webp',
    sizeBytes: webpBlob.size,
    blob: webpBlob,
    createdAt: Date.now(),
  };

  try {
    await db.attachments.put(record);
    return record;
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      throw new StorageQuotaError(UI_TEXT.errors.storageFull);
    }
    throw err;
  }
}

export async function getAttachmentsByIds(ids: string[]): Promise<AttachmentRecord[]> {
  if (ids.length === 0) return [];
  const results = await db.attachments.bulkGet(ids);
  return results.filter((r): r is AttachmentRecord => r !== undefined);
}

export async function deleteAttachmentRecord(attachmentId: string): Promise<void> {
  await db.attachments.delete(attachmentId);
}

export const BACKGROUND_ATTACHMENT_ID = 'todoflow-custom-background';

export async function saveBackgroundBlob(webpBlob: Blob): Promise<Blob> {
  const record: AttachmentRecord = {
    id: BACKGROUND_ATTACHMENT_ID,
    todoId: 'system-background',
    mimeType: 'image/webp',
    sizeBytes: webpBlob.size,
    blob: webpBlob,
    createdAt: Date.now(),
  };

  try {
    await db.attachments.put(record);
    return webpBlob;
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      throw new StorageQuotaError(UI_TEXT.errors.storageFull);
    }
    throw err;
  }
}

export async function saveBackgroundImage(imageFile: Blob): Promise<Blob> {
  const webpBlob = await compressImageToWebP(imageFile);
  return saveBackgroundBlob(webpBlob);
}

export async function loadBackgroundImageBlob(): Promise<Blob | null> {
  const record = await db.attachments.get(BACKGROUND_ATTACHMENT_ID);
  return record?.blob ?? null;
}

export async function clearBackgroundImage(): Promise<void> {
  await db.attachments.delete(BACKGROUND_ATTACHMENT_ID);
}
