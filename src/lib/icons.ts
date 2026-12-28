// Ícones Lucide (licença ISC) usados no site. Só entram os que estão na lista.
const raw = import.meta.glob<string>(
	'/node_modules/lucide-static/icons/{pen-tool,coffee,palette,camera,mouse-pointer-2,layout-grid,smartphone,megaphone,search,user-round,folder,message-circle,sliders-horizontal,sun,moon,arrow-right,x,chevron-left,chevron-right,plus,send,download,trophy,medal,map-pin,briefcase,graduation-cap,languages,sparkles,external-link,file-text,image,terminal,sticky-note,mail,calendar,globe,layers,award,app-window,circle-user-round,arrow-up,cloud,cloud-sun,images,gallery-vertical-end,arrow-up-right,navigation,heart,thumbs-up,lock}.svg',
	{ query: '?raw', import: 'default', eager: true }
);

const inner = new Map<string, string>();
for (const [path, svg] of Object.entries(raw)) {
	const name = path.split('/').pop()!.replace('.svg', '');
	const body = svg
		.replace(/<!--[\s\S]*?-->/g, '')
		.replace(/<svg[^>]*>/, '')
		.replace('</svg>', '')
		.replace(/\s+/g, ' ')
		.trim();
	inner.set(name, body);
}

export const iconBody = (name: string) => {
	const body = inner.get(name);
	if (!body) throw new Error(`Ícone em falta: ${name}`);
	return body;
};
