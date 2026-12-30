import { mapApiContent, type ApiContent } from '@/types/content';
import { describe, expect, it } from 'vitest';
import { parseSearchQuery } from './content.service';

describe('parseSearchQuery', () => {
  it.each([
    ['bánh mì, ngon', { keyword: 'bánh mì, ngon', type: undefined }],
    ['ăn @image', { keyword: 'ăn', type: 'image' }],
    ['@v  cat   dog', { keyword: 'cat dog', type: 'video' }],
    ['@text', { keyword: undefined, type: 'text' }],
    ['', { keyword: undefined, type: undefined }],
  ])('parses %j', (query, expected) => {
    expect(parseSearchQuery(query)).toMatchObject(expected);
  });
});

describe('mapApiContent', () => {
  const api: ApiContent = {
    id: 1,
    title: null,
    text_data: 'body',
    ocr_text: null,
    caption: null,
    link: 'https://x/y.png',
    type: 'image',
    rank: 0,
    is_hidden: false,
    created_at: null,
    updated_at: null,
  };

  it('defaults nullable fields and picks the content for the type', () => {
    expect(mapApiContent(api)).toMatchObject({ id: '1', title: '', content: 'https://x/y.png' });
    expect(mapApiContent({ ...api, type: 'text' }).content).toBe('body');
    expect(mapApiContent({ ...api, link: null }).content).toBe('');
  });
});
