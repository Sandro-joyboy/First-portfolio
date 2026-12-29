// No fim do build, apaga as imagens que nenhuma página usa: as dos projetos guardados não chegam ao site publicado.
import { readdir, readFile, rm } from 'node:fs/promises';

/** @returns {import('astro').AstroIntegration} */
export const semSobras = () => ({
	name: 'sem-sobras',
	hooks: {
		'astro:build:done': async ({ dir, logger }) => {
			const files = await readdir(dir, { recursive: true });
			const texts = await Promise.all(files.filter((f) => /\.(html|css|js|json|xml|webmanifest)$/.test(f)).map((f) => readFile(new URL(f, dir), 'utf8')));
			const used = texts.join('\n');
			const extra = files.filter((f) => /^_astro\/.+\.(webp|avif|png|jpe?g)$/.test(f) && !used.includes(f.slice('_astro/'.length)));
			await Promise.all(extra.map((f) => rm(new URL(f, dir))));
			logger.info(`${extra.length} imagens sem uso apagadas`);
		},
	},
});
