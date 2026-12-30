import type { AdminContent } from '@/types/admin';
import { describe, expect, it } from 'vitest';
import {
  EMPTY_VALUES,
  toCreatePayload,
  toUpdatePayload,
  validateContent,
  valuesOf,
} from './content-form';

const item: AdminContent = {
  id: 1,
  title: 'title',
  text_data: null,
  ocr_text: 'ocr',
  caption: null,
  link: 'https://x/y.png',
  type: 'image',
  is_hidden: false,
  rank: 0,
  created_at: null,
  updated_at: null,
};

describe('validateContent', () => {
  it('requires a body for text only', () => {
    expect(validateContent('text', EMPTY_VALUES)).toHaveProperty('text_data');
    expect(validateContent('image', EMPTY_VALUES)).toEqual({});
  });

  it.each(['javascript:alert(1)', 'data:text/html,x', 'not a url'])('rejects the link %s', (link) =>
    expect(validateContent('image', { ...EMPTY_VALUES, link })).toHaveProperty('link'),
  );
});

describe('payloads', () => {
  it('creates with the filled fields only', () => {
    expect(toCreatePayload('text', { ...EMPTY_VALUES, text_data: ' x ' })).toEqual({
      type: 'text',
      text_data: 'x',
    });
  });

  it('updates changed fields only and clears with null', () => {
    const values = valuesOf(item);
    expect(toUpdatePayload(item, values)).toEqual({});
    expect(toUpdatePayload(item, { ...values, title: '  ', caption: 'c' })).toEqual({
      title: null,
      caption: 'c',
    });
  });
});
