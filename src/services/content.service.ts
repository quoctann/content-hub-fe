/**
 * Content Service
 *
 * Public, read-only access to content: GET /contents?keywords&type&num&cursor.
 */

import type {
  ApiSearchResponse,
  ContentItem,
  ContentType,
  SearchFilter,
  SearchPage,
} from '@/types/content';
import { mapApiContent } from '@/types/content';
import { apiGet } from '@/lib/api-client';

const PAGE_SIZE = 10;

/**
 * Parse search query string into structured filter
 * Supports: @image/@text/@video for type filtering
 */
export function parseSearchQuery(query: string): SearchFilter {
  let keyword = query;
  let type: ContentType | undefined;

  // Extract type filter (e.g., @image, @text, @video, @i, @t, @v)
  const typeMatches = query.match(/@(image|text|video|i|t|v)\b/gi);
  if (typeMatches) {
    const typeStr = typeMatches[0].slice(1).toLowerCase();
    type =
      typeStr === 'i' || typeStr === 'image'
        ? 'image'
        : typeStr === 'v' || typeStr === 'video'
          ? 'video'
          : 'text';
    typeMatches.forEach((t) => {
      keyword = keyword.replace(t, '');
    });
  }

  // Clean up keyword
  keyword = keyword.trim().replace(/\s+/g, ' ');

  return {
    keyword: keyword || undefined,
    type,
  };
}

interface PageOptions {
  /** `nextCursor` of the previous page; omit for the first page. */
  cursor?: string;
  signal?: AbortSignal;
}

/** Fetch one page of search results. */
export async function searchContent(
  filter: SearchFilter,
  { cursor, signal }: PageOptions = {},
): Promise<SearchPage> {
  const { items, pagination } = await apiGet<ApiSearchResponse>('/contents', {
    params: { num: PAGE_SIZE, keywords: filter.keyword, type: filter.type, cursor },
    signal,
  });
  return {
    items: items.map(mapApiContent),
    total: pagination.total_count,
    nextCursor: pagination.next_cursor || undefined,
  };
}

/**
 * Download content as a file
 */
export function downloadContent(item: ContentItem): void {
  if (!item.content) return;

  if (item.type === 'text') {
    const blob = new Blob([item.content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const baseName = item.title.trim().replace(/\s+/g, '-').toLowerCase() || `content-${item.id}`;
    link.download = `${baseName}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } else if (item.type === 'image' || item.type === 'video') {
    // For images/videos, open the CDN URL in a new tab (in real app, would trigger actual download)
    window.open(item.content, '_blank', 'noopener,noreferrer');
  }
}

/**
 * Copy content to clipboard
 * For images, copies the actual image data so it can be pasted in apps like Facebook, Telegram, etc.
 */
export async function copyToClipboard(item: ContentItem): Promise<boolean> {
  if (!item.content) return false;

  try {
    if (item.type === 'text') {
      await navigator.clipboard.writeText(item.content);
      return true;
    } else if (item.type === 'image') {
      // Fetch the image and copy as blob data
      const response = await fetch(item.content);
      const blob = await response.blob();

      // Convert to PNG if needed (clipboard API works best with PNG)
      let imageBlob = blob;
      if (blob.type !== 'image/png') {
        imageBlob = await convertToPng(blob);
      }

      await navigator.clipboard.write([
        new ClipboardItem({
          'image/png': imageBlob,
        }),
      ]);
      return true;
    } else if (item.type === 'video') {
      // No clipboard API exists for video blobs; copy the CDN URL as text instead.
      await navigator.clipboard.writeText(item.content);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    return false;
  }
}

/**
 * Convert an image blob to PNG format
 */
async function convertToPng(blob: Blob): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Failed to get canvas context'));
        return;
      }
      ctx.drawImage(img, 0, 0);
      canvas.toBlob((pngBlob) => {
        if (pngBlob) {
          resolve(pngBlob);
        } else {
          reject(new Error('Failed to convert to PNG'));
        }
      }, 'image/png');
    };
    img.onerror = () => reject(new Error('Failed to load image'));
    img.crossOrigin = 'anonymous';
    img.src = URL.createObjectURL(blob);
  });
}
