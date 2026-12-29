// @ts-check
import { defineConfig } from 'astro/config';
import { semSobras } from './src/lib/sobras.mjs';

// https://astro.build/config
export default defineConfig({
	site: 'https://sandro-joyboy.vercel.app',
	trailingSlash: 'ignore',
	build: { format: 'directory', inlineStylesheets: 'auto' },
	image: { responsiveStyles: false },
	prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
	integrations: [semSobras()],
});
