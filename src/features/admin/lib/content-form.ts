import type {
  AdminContent,
  AdminContentCreatePayload,
  AdminContentUpdatePayload,
} from '@/types/admin';
import type { ContentType } from '@/types/content';

export const CONTENT_FIELDS = ['title', 'caption', 'text_data', 'ocr_text', 'link'] as const;
export type ContentField = (typeof CONTENT_FIELDS)[number];

/** What the inputs hold: always strings, with '' standing for a null column. */
export type ContentValues = Record<ContentField, string>;
export type ContentErrors = Partial<Record<ContentField, string>>;

export const EMPTY_VALUES: ContentValues = {
  title: '',
  caption: '',
  text_data: '',
  ocr_text: '',
  link: '',
};

export function valuesOf(item: AdminContent): ContentValues {
  return {
    title: item.title ?? '',
    caption: item.caption ?? '',
    text_data: item.text_data ?? '',
    ocr_text: item.ocr_text ?? '',
    link: item.link ?? '',
  };
}

export function linkLabel(type: ContentType): string {
  return type === 'video' ? 'Video URL (CDN link)' : 'Image URL';
}

/** Mirrors the backend rules in content-hub internal/usecase/content_validation.go. */
export function validateContent(type: ContentType, values: ContentValues): ContentErrors {
  const errors: ContentErrors = {};
  if (type === 'text' && !values.text_data.trim()) {
    errors.text_data = 'Text content cannot be empty.';
  }
  const link = values.link.trim();
  if (link && !isHttpUrl(link)) {
    errors.link = 'Enter a valid http or https URL.';
  }
  return errors;
}

function isHttpUrl(value: string): boolean {
  return URL.canParse(value) && ['http:', 'https:'].includes(new URL(value).protocol);
}

export function toCreatePayload(
  type: ContentType,
  values: ContentValues,
): AdminContentCreatePayload {
  const payload: AdminContentCreatePayload = { type };
  for (const field of CONTENT_FIELDS) {
    const value = values[field].trim();
    if (value) payload[field] = value;
  }
  return payload;
}

/** Only changed fields: an omitted field is left alone, and null clears it. */
export function toUpdatePayload(
  item: AdminContent,
  values: ContentValues,
): AdminContentUpdatePayload {
  const original = valuesOf(item);
  const payload: AdminContentUpdatePayload = {};
  for (const field of CONTENT_FIELDS) {
    if (values[field] !== original[field]) payload[field] = values[field].trim() || null;
  }
  return payload;
}
