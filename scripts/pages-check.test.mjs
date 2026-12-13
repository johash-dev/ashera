import { describe, expect, it } from 'vitest';
import { urlsOutsideBase } from './pages-check.mjs';

const page = (head) => `<!doctype html><html><head>${head}</head><body><div id="root"></div></body></html>`;

describe('urlsOutsideBase', () => {
  it('passes a page whose scripts and styles are under the base', () => {
    const html = page(
      '<script type="module" crossorigin src="/ashera/assets/index-a1.js"></script>' +
        '<link rel="stylesheet" crossorigin href="/ashera/assets/index-b2.css">',
    );
    expect(urlsOutsideBase(html, '/ashera/')).toEqual([]);
  });

  it('lists a script or style served from the site root', () => {
    const html = page(
      '<script type="module" src="/assets/index-a1.js"></script>' +
        '<link rel="stylesheet" href="/ashera/assets/index-b2.css">',
    );
    expect(urlsOutsideBase(html, '/ashera/')).toEqual(['/assets/index-a1.js']);
  });

  it('ignores full web addresses and data URLs', () => {
    const html = page('<link rel="icon" href="data:,"><script src="https://example.com/x.js"></script>');
    expect(urlsOutsideBase(html, '/ashera/')).toEqual([]);
  });
});
