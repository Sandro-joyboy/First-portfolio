// srcset em AVIF e WebP para imagens com fontes diferentes por ecrã.
import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';

export async function srcset(image: ImageMetadata, widths: number[], format: 'avif' | 'webp', quality = 70) {
	const sizes = widths.filter((w) => w <= image.width);
	const list = await Promise.all(sizes.map((width) => getImage({ src: image, width, format, quality })));
	return list.map((img, i) => `${img.src} ${sizes[i]}w`).join(', ');
}

export async function wallpaperSets(desktop: ImageMetadata, mobile: ImageMetadata) {
	return {
		mobileAvif: await srcset(mobile, [640, 960, 1290], 'avif', 62),
		mobileWebp: await srcset(mobile, [640, 960, 1290], 'webp', 74),
		desktopAvif: await srcset(desktop, [1280, 1920, 2880], 'avif', 62),
		desktopWebp: await srcset(desktop, [1280, 1920, 2880], 'webp', 74),
		fallback: (await getImage({ src: desktop, width: 1920, format: 'webp', quality: 74 })).src,
	};
}
