// Pré-visualização desfocada (24 px, em base64) para as imagens aparecerem já com cor.
import { join } from 'node:path';
import sharp from 'sharp';

const cache = new Map<string, string>();

export async function lqip(file: string) {
	const hit = cache.get(file);
	if (hit) return hit;
	const buffer = await sharp(join(process.cwd(), 'src/assets', file)).resize(24).webp({ quality: 45 }).toBuffer();
	const url = `data:image/webp;base64,${buffer.toString('base64')}`;
	cache.set(file, url);
	return url;
}
