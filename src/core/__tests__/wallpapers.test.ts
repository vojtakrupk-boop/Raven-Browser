import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const wallpapersSourcePath = path.resolve(process.cwd(), 'src/data/wallpapers.ts');
const imagesDir = path.resolve(process.cwd(), 'src/assets/images');

test('wallpapers.ts contains zero external Unsplash URLs', () => {
  const source = fs.readFileSync(wallpapersSourcePath, 'utf8');
  assert.equal(
    /unsplash\.com/i.test(source),
    false,
    'src/data/wallpapers.ts must not reference broken images.unsplash.com URLs'
  );
});

test('all ES-imported local wallpaper JPG assets exist on disk', () => {
  const source = fs.readFileSync(wallpapersSourcePath, 'utf8');
  const matches = [...source.matchAll(/from\s+['"]\.\.\/assets\/images\/([^'"]+)['"]/g)];
  assert.ok(matches.length >= 7, `Expected at least 7 bundled local wallpapers, found ${matches.length}`);

  for (const m of matches) {
    const filePath = path.join(imagesDir, m[1]);
    assert.equal(fs.existsSync(filePath), true, `Missing local wallpaper asset: ${m[1]}`);
    const stat = fs.statSync(filePath);
    assert.ok(stat.size > 10_000, `Wallpaper asset ${m[1]} looks too small (${stat.size} bytes)`);
  }
});

test('wallpapers.ts exports required catalog symbols for HomeView and WallpaperLibraryModal', () => {
  const source = fs.readFileSync(wallpapersSourcePath, 'utf8');
  for (const sym of [
    'WALLPAPER_CATALOG',
    'WALLPAPER_LIBRARY',
    'WALLPAPER_CATEGORY_LABELS',
    'getWallpaperById',
    'findWallpaperById',
  ]) {
    assert.ok(source.includes(`export const ${sym}`) || source.includes(`export function ${sym}`), `Missing export ${sym}`);
  }
});
