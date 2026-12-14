import { uploadMedia } from '../siteApi';

/** Shrinks a photo, uploads it and returns its web address. */
export async function compressAndReadImageFile(file, maxDimension, quality) {
  const dataUrl = await compressImage(file, maxDimension, quality);
  const blob = await (await fetch(dataUrl)).blob();
  return uploadMedia(blob, `image.${blob.type === 'image/jpeg' ? 'jpg' : blob.type.split('/')[1]}`);
}

export function compressImage(file, maxDimension = 1200, quality = 0.84) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected.'));
      return;
    }
    if (!file.type || !file.type.startsWith('image/')) {
      reject(new Error('Please choose a valid image file (PNG, JPG, WebP, etc.).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read the selected image file.'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        reject(new Error('Empty image data.'));
        return;
      }

      // Skip canvas re-encoding for SVGs
      if (file.type === 'image/svg+xml') {
        resolve(rawDataUrl);
        return;
      }

      const img = new Image();
      img.onload = () => {
        try {
          const { naturalWidth, naturalHeight } = img;
          if (!naturalWidth || !naturalHeight) {
            resolve(rawDataUrl);
            return;
          }

          let targetWidth = naturalWidth;
          let targetHeight = naturalHeight;
          if (naturalWidth > maxDimension || naturalHeight > maxDimension) {
            if (naturalWidth >= naturalHeight) {
              targetWidth = maxDimension;
              targetHeight = Math.round((naturalHeight / naturalWidth) * maxDimension);
            } else {
              targetHeight = maxDimension;
              targetWidth = Math.round((naturalWidth / naturalHeight) * maxDimension);
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = targetWidth;
          canvas.height = targetHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
          const compressed = canvas.toDataURL('image/jpeg', quality);
          resolve(compressed);
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Extracts a clean YouTube embed URL from common youtube.com or youtu.be URLs.
 */
export function getYouTubeEmbedUrl(url = '') {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('youtu.be')) {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      return id ? `https://www.youtube.com/embed/${id}` : '';
    }
    if (host.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (parsed.pathname.includes('/embed/')) {
        return parsed.toString();
      }
      if (parsed.pathname.includes('/shorts/')) {
        const id = parsed.pathname.split('/shorts/')[1]?.split('/')[0];
        return id ? `https://www.youtube.com/embed/${id}` : '';
      }
    }
  } catch {
    return '';
  }
  return '';
}

export function normalizeExternalUrl(url = '') {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

// Only web, email and phone links may be opened from saved content, never script or data links
export function safeUrl(url = '') {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  if (/^(https?:|mailto:|tel:)/i.test(trimmed) || /^\.?\/(?!\/)/.test(trimmed)) return trimmed;
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) || trimmed.startsWith('//')) return '';
  return `https://${trimmed}`;
}
