// Static web renditions only. Preserve the source art for sharing and fallbacks.
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const seal = sharp('images/study-seal.png');
await seal.clone().resize(48).png({ compressionLevel: 9 }).toFile('images/study-seal-48.png');
await seal.clone().resize(192).png({
  palette: true, colours: 256, effort: 10, compressionLevel: 9, dither: 0.8,
}).toFile('images/study-seal-192.png');
await seal.clone().resize(128).webp({ quality: 92 }).toFile('images/study-seal-128.webp');

// Use an ordinary single-image AVIF. Some browsers cannot decode HEIF image grids.
async function generateAvif(file, quality) {
  const output = file.replace(/\.(jpg|png)$/, '.avif');
  const result = await sharp(file).avif({ quality, effort: 6, chromaSubsampling: '4:4:4' }).toFile(output);
  console.log(output, result.size);
}

await generateAvif('images/seoul-indies-hero.jpg', 65);
for (const folder of await readdir('images/news', { withFileTypes: true })) {
  if (!folder.isDirectory()) continue;
  const path = join('images/news', folder.name);
  for (const file of await readdir(path)) {
    if (file === 'cover.png') await generateAvif(join(path, file), 64);
    if (file.endsWith('.jpg')) await generateAvif(join(path, file), 58);
  }
}
