// Projetos do Sandro. A história de cada um está em forma de conversa,
// como no resto do site. Muda os textos aqui; as páginas acompanham.
import type { ImageMetadata } from 'astro';
import { artsOf, type Art } from './arts';
import type { Lang, Text } from './profile';

const images = import.meta.glob<{ default: ImageMetadata }>('../assets/{capas,sites,marcas}/*.webp', { eager: true });
export type Pic = { image: ImageMetadata; file: string };
const img = (path: string): Pic => {
	const found = images[`../assets/${path}.webp`];
	if (!found) throw new Error(`Imagem em falta: ${path}`);
	return { image: found.default, file: `${path}.webp` };
};

export type Category = 'produto' | 'social' | 'branding' | 'outros';
/** No telemóvel, `top` é a cor do topo do site (por trás das horas) e `tone` diz se é escura. */
export type Shot = { pic: Pic; frame: 'browser' | 'phone' | 'art' | 'plain'; caption: Text; top?: string; tone?: 'light' | 'dark' };
export type Project = {
	slug: string;
	title: string;
	category: Category;
	role: Text;
	summary: Text;
	color: string;
	url?: string;
	/** Capa do cartão; com o projeto aberto, a mesma imagem aparece em grande, recortada. */
	cover: Pic;
	/** Altura do recorte da capa em grande: 0 mostra o topo da imagem, 1 a base. */
	focus: number;
	/** Versão larga, para partilhas nas redes. */
	coverWide: Pic;
	story: Record<Lang, { q: string; a: string }[]>;
	/** As imagens aparecem por baixo desta resposta (a primeira é a 0). */
	shotsAt: number;
	shots: Shot[];
};

/**
 * `updating`: a categoria aparece na barra como "Em atualização", com este aviso no lugar dos cartões, e os
 * projetos dela ficam guardados, sem aparecer no site. Para os mostrar, basta apagar o `updating` da categoria.
 */
export const categories: { id: Category | 'tudo'; label: Text; icon: string; updating?: Text }[] = [
	{ id: 'tudo', label: { pt: 'Tudo', en: 'All' }, icon: 'layout-grid' },
	{ id: 'produto', label: { pt: 'Produto', en: 'Product' }, icon: 'smartphone' },
	{ id: 'social', label: { pt: 'Social media', en: 'Social media' }, icon: 'megaphone' },
	{ id: 'branding', label: { pt: 'Branding', en: 'Branding' }, icon: 'pen-tool', updating: { pt: 'Branding em atualização', en: 'Branding is being updated' } },
	{ id: 'outros', label: { pt: 'Outros', en: 'Other' }, icon: 'shapes', updating: { pt: 'Outros projetos em atualização', en: 'Other projects are being updated' } },
];

const artShots = (list: Art[]): Shot[] => list.map((a) => ({ pic: { image: a.image, file: a.file }, frame: 'art', caption: a.alt }));

/** Todos os projetos, incluindo os das categorias em atualização. */
export const allProjects: Project[] = [
	{
		slug: 'moco',
		title: 'Moco',
		category: 'produto',
		role: { pt: 'Branding, UI e código', en: 'Branding, UI and code' },
		summary: {
			pt: 'Loja online, pagamentos e faturação AGT para negócios em Angola',
			en: 'Online store, payments and AGT invoicing for businesses in Angola',
		},
		color: '#0153ff',
		url: 'https://moco-lp.vercel.app/',
		cover: img('capas/moco'),
		focus: 0.34,
		coverWide: img('capas/moco-wide'),
		story: {
			pt: [
				{ q: 'o que é a Moco?', a: 'uma plataforma para criar e gerir um negócio em Angola: loja online, pagamentos por Multicaixa Express, faturação AGT e stock, tudo num só lugar.' },
				{ q: 'o que fizeste?', a: 'a identidade visual, a interface do site e da app, e o código do site.' },
				{ q: 'e agora?', a: 'o site está no ar. Podes visitá-lo aqui.' },
			],
			en: [
				{ q: 'what is Moco?', a: 'a platform to start and run a business in Angola: an online store, Multicaixa Express payments, AGT invoicing and stock, all in one place.' },
				{ q: 'what did you do?', a: 'the visual identity, the interface of the site and the app, and the code of the site.' },
				{ q: 'and now?', a: 'the site is live. You can visit it here.' },
			],
		},
		shotsAt: 1,
		shots: [
			{ pic: img('sites/moco-desktop-long'), frame: 'browser', caption: { pt: 'O site da Moco', en: 'The Moco website' } },
			{ pic: img('sites/moco-mobile-long'), frame: 'phone', top: '#ffffff', tone: 'light', caption: { pt: 'O site no telemóvel', en: 'The site on a phone' } },
			...artShots(artsOf('moco')),
		],
	},
	{
		slug: 'nuvi',
		title: 'Nuvi',
		category: 'produto',
		role: { pt: 'Branding, UI e código', en: 'Branding, UI and code' },
		summary: { pt: 'Campanhas entre marcas e criadores, do briefing ao pagamento', en: 'Campaigns between brands and creators, from brief to payment' },
		color: '#4da3ea',
		url: 'https://nuvi-lp.vercel.app/',
		cover: img('capas/nuvi'),
		focus: 0.34,
		coverWide: img('capas/nuvi-wide'),
		story: {
			pt: [
				{ q: 'o que é a Nuvi?', a: 'uma plataforma onde uma marca trata de toda a campanha com criadores: escolhe quem grava, combina o valor e os direitos, recebe os vídeos, paga em Kwanzas e vê os resultados.' },
				{ q: 'o que fizeste?', a: 'o branding, com a nuvem que serve de mascote, a interface e o código.' },
				{ q: 'e agora?', a: 'o site está no ar, e dá para experimentar a Nuvi grátis durante 24 horas.' },
			],
			en: [
				{ q: 'what is Nuvi?', a: 'a platform where a brand runs a whole creator campaign: it picks who films, agrees on the fee and the rights, receives the videos, pays in Kwanzas and sees the results.' },
				{ q: 'what did you do?', a: 'the branding, with the cloud that works as its mascot, the interface and the code.' },
				{ q: 'and now?', a: 'the site is live, and you can try Nuvi free for 24 hours.' },
			],
		},
		shotsAt: 1,
		shots: [
			{ pic: img('sites/nuvi-desktop-long'), frame: 'browser', caption: { pt: 'O site da Nuvi', en: 'The Nuvi website' } },
			{ pic: img('sites/nuvi-mobile-long'), frame: 'phone', top: '#4ba6eb', tone: 'light', caption: { pt: 'O site no telemóvel', en: 'The site on a phone' } },
			{ pic: img('marcas/nuvi'), frame: 'plain', caption: { pt: 'A nuvem, mascote da Nuvi', en: 'The cloud, Nuvi’s mascot' } },
			...artShots(artsOf('nuvi')),
		],
	},
	{
		slug: 'cinice',
		title: 'Cinice',
		category: 'produto',
		role: { pt: 'Branding, UI e código', en: 'Branding, UI and code' },
		summary: { pt: 'Reserva de lugares no cinema, com a vista de cada lugar em 3D', en: 'Cinema seat booking, with a 3D view from every seat' },
		color: '#3b82f6',
		url: 'https://cinice.vercel.app/',
		cover: img('capas/cinice'),
		focus: 0.6,
		coverWide: img('capas/cinice-wide'),
		story: {
			pt: [
				{ q: 'o que é a Cinice?', a: 'uma app para reservar lugares no cinema. Escolhes a sessão e o lugar, e vês a sala em 3D a partir dele antes de pagares.' },
				{ q: 'o que fizeste?', a: 'a identidade visual, a interface e o código, com a sala em 3D e os bilhetes em código QR.' },
				{ q: 'e agora?', a: 'está no ar em modo de teste, com os filmes do Cine Belas: ainda não cobra dinheiro, nem os bilhetes dão entrada.' },
			],
			en: [
				{ q: 'what is Cinice?', a: 'an app to book cinema seats. You pick the screening and the seat, and see the hall in 3D from there before you pay.' },
				{ q: 'what did you do?', a: 'the visual identity, the interface and the code, including the 3D hall and the QR code tickets.' },
				{ q: 'and now?', a: 'it is live in test mode, with the films showing at Cine Belas: it does not charge money yet, and the tickets do not get you in.' },
			],
		},
		shotsAt: 1,
		shots: [
			{ pic: img('sites/cinice-desktop-long'), frame: 'browser', caption: { pt: 'O site da Cinice', en: 'The Cinice website' } },
			{ pic: img('sites/cinice-mobile-long'), frame: 'phone', top: '#151515', tone: 'dark', caption: { pt: 'O site no telemóvel', en: 'The site on a phone' } },
			{ pic: img('sites/cinice-lugares'), frame: 'phone', top: '#0c0c0c', tone: 'dark', caption: { pt: 'A escolha dos lugares', en: 'Choosing the seats' } },
			{ pic: img('sites/cinice-ecra'), frame: 'phone', top: '#090909', tone: 'dark', caption: { pt: 'A sala, vista do lugar escolhido', en: 'The hall, seen from the chosen seat' } },
		],
	},
	{
		slug: 'nillaris',
		title: 'Nillaris',
		category: 'branding',
		role: { pt: 'Branding', en: 'Branding' },
		summary: { pt: 'Facturação, ponto de venda e stock para negócios em Angola', en: 'Invoicing, point of sale and stock for businesses in Angola' },
		color: '#4a3aff',
		url: 'https://www.nillaris.com/',
		cover: img('capas/nillaris'),
		focus: 0.24,
		coverWide: img('capas/nillaris-wide'),
		story: {
			pt: [
				{ q: 'o que é a Nillaris?', a: 'um software de facturação e ponto de venda (PDV), certificado pela AGT, para negócios em Angola.' },
				{ q: 'o que fizeste?', a: 'o branding da Nillaris.' },
				{ q: 'e agora?', a: 'a marca está no site da Nillaris, que está no ar.' },
			],
			en: [
				{ q: 'what is Nillaris?', a: 'invoicing and point of sale (POS) software, certified by AGT, for businesses in Angola.' },
				{ q: 'what did you do?', a: 'the Nillaris branding.' },
				{ q: 'and now?', a: 'the brand is on the Nillaris website, which is live.' },
			],
		},
		shotsAt: 1,
		shots: [
			{ pic: img('sites/nillaris-desktop-long'), frame: 'browser', caption: { pt: 'A marca no site da Nillaris', en: 'The brand on the Nillaris website' } },
			{ pic: img('sites/nillaris-mobile-long'), frame: 'phone', top: '#f2f2fd', tone: 'light', caption: { pt: 'O site no telemóvel', en: 'The site on a phone' } },
		],
	},
	{
		slug: 'lazy',
		title: 'Lazy',
		category: 'branding',
		role: { pt: 'Branding', en: 'Branding' },
		summary: { pt: 'Estúdio de sites, apps, identidade visual e motion', en: 'A studio for websites, apps, visual identity and motion' },
		color: '#22c172',
		url: 'https://lazy.moco.ao/',
		cover: img('capas/lazy'),
		focus: 0.4,
		coverWide: img('capas/lazy-wide'),
		story: {
			pt: [
				{ q: 'o que é a Lazy?', a: 'um estúdio que transforma ideias em experiências: sites e apps, identidade visual, motion e UI/UX.' },
				{ q: 'o que fizeste?', a: 'o branding da Lazy.' },
				{ q: 'e agora?', a: 'a marca está no site da Lazy, que está no ar.' },
			],
			en: [
				{ q: 'what is Lazy?', a: 'a studio that turns ideas into experiences: websites and apps, visual identity, motion and UI/UX.' },
				{ q: 'what did you do?', a: 'the Lazy branding.' },
				{ q: 'and now?', a: 'the brand is on the Lazy website, which is live.' },
			],
		},
		shotsAt: 1,
		shots: [
			{ pic: img('sites/lazy-desktop-long'), frame: 'browser', caption: { pt: 'A marca no site da Lazy', en: 'The brand on the Lazy website' } },
			{ pic: img('sites/lazy-mobile-long'), frame: 'phone', top: '#171717', tone: 'dark', caption: { pt: 'O site no telemóvel', en: 'The site on a phone' } },
		],
	},
	{
		slug: 'legacy',
		title: 'Legacy',
		category: 'social',
		role: { pt: 'Social media', en: 'Social media' },
		summary: { pt: 'Artes para as redes de uma plataforma de emprego', en: 'Social media for a jobs platform' },
		color: '#7ccf3a',
		cover: img('capas/legacy'),
		focus: 0.42,
		coverWide: img('capas/legacy-wide'),
		story: {
			pt: [
				{ q: 'o que é a Legacy?', a: 'uma plataforma onde cada pessoa junta a experiência, as competências e os certificados num perfil profissional, e fica a saber de novas vagas.' },
				{ q: 'o que fizeste?', a: 'artes para as redes sociais: campanhas de registo, sorteios, vagas e o que a plataforma faz.' },
				{ q: 'como ficou?', a: 'aqui estão algumas das peças.' },
			],
			en: [
				{ q: 'what is Legacy?', a: 'a platform where people bring their experience, skills and certificates together in one professional profile, and hear about new openings.' },
				{ q: 'what did you do?', a: 'social media artwork: sign-up campaigns, giveaways, job openings and what the platform does.' },
				{ q: 'how did it turn out?', a: 'here are some of the pieces.' },
			],
		},
		shotsAt: 2,
		shots: artShots(artsOf('legacy')),
	},
	{
		slug: 'phloexa',
		title: 'Phloexa',
		category: 'social',
		role: { pt: 'Campanhas', en: 'Campaigns' },
		summary: { pt: 'Campanhas para uma empresa de consultoria e formação', en: 'Campaigns for a consulting and training company' },
		color: '#e01e1e',
		cover: img('capas/phloexa'),
		focus: 0.42,
		coverWide: img('capas/phloexa-wide'),
		story: {
			pt: [
				{ q: 'o que é a Phloexa?', a: 'uma empresa de consultoria e formação para negócios.' },
				{ q: 'o que fizeste?', a: 'campanhas visuais e conteúdos para as redes: programas de formação, consultoria e datas como o Outubro Rosa e o Dia do Herói Nacional.' },
				{ q: 'como ficou?', a: 'aqui estão algumas das peças.' },
			],
			en: [
				{ q: 'what is Phloexa?', a: 'a consulting and training company for businesses.' },
				{ q: 'what did you do?', a: 'visual campaigns and social content: training programs, consulting and dates like Pink October and National Hero Day.' },
				{ q: 'how did it turn out?', a: 'here are some of the pieces.' },
			],
		},
		shotsAt: 2,
		shots: artShots(artsOf('phloexa')),
	},
	{
		slug: 'mountain',
		title: 'Mountain',
		category: 'social',
		role: { pt: 'Social media', en: 'Social media' },
		summary: { pt: 'Campanhas e datas comemorativas para a Mountainlight Business', en: 'Campaigns and holidays for Mountainlight Business' },
		color: '#1c6fe0',
		cover: img('capas/mountain'),
		focus: 0.42,
		coverWide: img('capas/mountain-wide'),
		story: {
			pt: [
				{ q: 'o que é a Mountain?', a: 'a Mountainlight Business (MLB), uma das marcas para quem fiz design gráfico.' },
				{ q: 'o que fizeste?', a: 'peças de comunicação visual e campanhas para as redes: Novembro Azul, Dia da Independência e Natal.' },
				{ q: 'como ficou?', a: 'aqui estão algumas das peças.' },
			],
			en: [
				{ q: 'what is Mountain?', a: 'Mountainlight Business (MLB), one of the brands I have done graphic design for.' },
				{ q: 'what did you do?', a: 'visual communication and social campaigns: Blue November, Independence Day and Christmas.' },
				{ q: 'how did it turn out?', a: 'here are some of the pieces.' },
			],
		},
		shotsAt: 2,
		shots: artShots(artsOf('mountain')),
	},
];

/** Os que o site mostra. */
export const projects = allProjects.filter((p) => !categories.find((c) => c.id === p.category)!.updating);

export const projectPath = (lang: Lang, slug: string) => (lang === 'pt' ? `/trabalho/${slug}/` : `/en/work/${slug}/`);
