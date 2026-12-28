// Mapa do site com as versões em português e inglês de cada página.
import type { APIRoute } from 'astro';
import { profile } from '../data/profile';
import { projectPath, projects } from '../data/projects';

const pairs: [string, string][] = [['/', '/en/'], ...projects.map((p): [string, string] => [projectPath('pt', p.slug), projectPath('en', p.slug)])];

export const GET: APIRoute = () => {
	const url = (path: string) => new URL(path, profile.site).href;
	const today = new Date().toISOString().slice(0, 10);
	const entries = pairs
		.flatMap(([pt, en]) =>
			[pt, en].map(
				(loc) => `  <url>
    <loc>${url(loc)}</loc>
    <lastmod>${today}</lastmod>
    <xhtml:link rel="alternate" hreflang="pt" href="${url(pt)}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${url(en)}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${url(pt)}"/>
  </url>`
			)
		)
		.join('\n');
	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries}
</urlset>
`;
	return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
