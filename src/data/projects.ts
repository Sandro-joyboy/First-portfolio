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

export type Category = 'produto' | 'branding' | 'social';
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

export const categories: { id: Category | 'tudo'; label: Text; icon: string }[] = [
	{ id: 'tudo', label: { pt: 'Tudo', en: 'All' }, icon: 'layout-grid' },
	{ id: 'produto', label: { pt: 'Produto', en: 'Product' }, icon: 'smartphone' },
	{ id: 'branding', label: { pt: 'Branding', en: 'Branding' }, icon: 'pen-tool' },
	{ id: 'social', label: { pt: 'Social media', en: 'Social media' }, icon: 'megaphone' },
];

const artShots = (list: Art[]): Shot[] => list.map((a) => ({ pic: { image: a.image, file: a.file }, frame: 'art', caption: a.alt }));

export const projects: Project[] = [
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
		focus: 0.46,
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
		summary: { pt: 'O lugar onde marcas encontram creators', en: 'Where brands meet creators' },
		color: '#4da3ea',
		url: 'https://nuvi-use.vercel.app/entrar?next=%2Fpainel',
		cover: img('capas/nuvi'),
		focus: 0.24,
		coverWide: img('capas/nuvi-wide'),
		story: {
			pt: [
				{ q: 'o que é a Nuvi?', a: 'uma plataforma que junta marcas e creators. Quem entra escolhe se é marca ou creator.' },
				{ q: 'o que fizeste?', a: 'o branding, com a nuvem que serve de mascote, a interface da app e o código.' },
				{ q: 'e agora?', a: 'a app está online. Entra-se com o Google ou com um código enviado por e-mail.' },
			],
			en: [
				{ q: 'what is Nuvi?', a: 'a platform that brings brands and creators together. When you sign in, you choose whether you are a brand or a creator.' },
				{ q: 'what did you do?', a: 'the branding, with the cloud that works as its mascot, the app interface and the code.' },
				{ q: 'and now?', a: 'the app is online. You sign in with Google or with a code sent by email.' },
			],
		},
		shotsAt: 1,
		shots: [
			{ pic: img('sites/nuvi-desktop'), frame: 'browser', caption: { pt: 'A entrada da app', en: 'The app sign-in' } },
			{ pic: img('sites/nuvi-mobile'), frame: 'phone', top: '#42a1ea', tone: 'light', caption: { pt: 'A entrada no telemóvel', en: 'Sign-in on a phone' } },
			{ pic: img('marcas/nuvi'), frame: 'plain', caption: { pt: 'A nuvem, mascote da Nuvi', en: 'The cloud, Nuvi’s mascot' } },
			...artShots(artsOf('nuvi')),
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

export const projectPath = (lang: Lang, slug: string) => (lang === 'pt' ? `/trabalho/${slug}/` : `/en/work/${slug}/`);
