// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
	site: 'https://sandro-joyboy.vercel.app',
	trailingSlash: 'ignore',
	build: { format: 'directory', inlineStylesheets: 'auto' },
	image: { responsiveStyles: false },
	prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
});
