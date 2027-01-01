// Dados pessoais do portfólio. A experiência, a formação e os prémios vêm do CV do Sandro.
// Para mudar um link ou uma frase, muda aqui: o site todo acompanha.

export type Lang = 'pt' | 'en';
export type Text = Record<Lang, string>;

export const profile = {
	name: 'Sandro',
	fullName: 'Sandro Fernando',
	email: 'sandro2006vieira@gmail.com',
	city: 'Luanda',
	country: 'Angola',
	site: 'https://sandro-joyboy.vercel.app',
	// Um CV por língua. Para trocar, substitui o PDF em public/ por outro com o mesmo nome.
	cv: {
		pt: '/Sandro_Fernando_CV.pdf',
		en: '/Sandro_Fernando_CV_EN.pdf',
	} satisfies Text,
	links: {
		linkedin: 'https://www.linkedin.com/in/sandro-fernando/',
		instagram: 'https://www.instagram.com/sandro_joyboy/',
		github: 'https://github.com/Sandro-joyboy',
	},
	instagramHandle: '@sandro_joyboy',
	role: {
		pt: 'Product Designer',
		en: 'Product Designer',
	} satisfies Text,
	bio: {
		pt: 'Product Designer com experiência em UI/UX, identidade visual, branding e código. Combino criatividade, pensamento visual e tecnologia para criar interfaces, sites e identidades modernas e consistentes com cada marca, integrando Inteligência Artificial na exploração criativa, no desenvolvimento de conceitos e na produção visual.',
		en: 'Product Designer with experience in UI/UX, visual identity, branding and code. I combine creativity, visual thinking and technology to build modern interfaces, websites and identities that stay true to each brand, using AI to explore ideas, develop concepts and produce visuals.',
	} satisfies Text,
	tools: [
		{ id: 'figma', name: { pt: 'Figma', en: 'Figma' } },
		{ id: 'vscode', name: { pt: 'VS Code', en: 'VS Code' } },
		{ id: 'claude', name: { pt: 'Claude', en: 'Claude' } },
		{ id: 'github', name: { pt: 'GitHub', en: 'GitHub' } },
	] satisfies { id: string; name: Text }[],
	experience: [
		{
			company: 'MLB — Mountainlight Business',
			short: 'Mountainlight Business',
			// O que aparece em grande na linha do tempo e a frase por baixo.
			mark: { pt: 'MLB', en: 'MLB' },
			under: { pt: 'Mountainlight Business', en: 'Mountainlight Business' },
			role: 'Graphic Designer · Creative Designer',
			summary: {
				pt: 'Desenvolvimento de materiais gráficos e soluções de comunicação visual para marcas e negócios.',
				en: 'Graphic materials and visual communication for brands and businesses.',
			},
			points: {
				pt: [
					'Criação de conteúdos visuais e posts para redes sociais.',
					'Desenvolvimento de conceitos criativos e peças publicitárias.',
					'Criação e adaptação de materiais gráficos.',
					'Desenvolvimento de elementos de identidade visual e branding.',
					'Utilização de ferramentas Adobe e Inteligência Artificial no processo criativo.',
				],
				en: [
					'Visual content and posts for social media.',
					'Creative concepts and advertising pieces.',
					'Creating and adapting graphic materials.',
					'Visual identity and branding elements.',
					'Adobe tools and AI in the creative process.',
				],
			},
		},
		{
			company: 'Moco',
			short: 'Moco',
			mark: { pt: 'Moco', en: 'Moco' },
			under: { pt: 'Loja online e faturação', en: 'Online store and invoicing' },
			role: 'Brand Designer · UI/UX Designer',
			summary: {
				pt: 'Identidade visual e interface de uma plataforma para criar e gerir negócios em Angola.',
				en: 'Visual identity and interface for a platform to start and run businesses in Angola.',
			},
			points: {
				pt: ['Construção da identidade visual da marca.', 'Comunicação visual e materiais de branding.', 'Design da interface do site e da app (UI/UX).'],
				en: ['Building the brand’s visual identity.', 'Visual communication and branding materials.', 'Interface design for the website and the app (UI/UX).'],
			},
		},
	],
	education: [
		{
			school: 'Universidade Óscar Ribas',
			short: 'Óscar Ribas',
			mark: { pt: '1.º ano', en: 'Year 1' },
			under: { pt: 'Universidade Óscar Ribas', en: 'Universidade Óscar Ribas' },
			line: { pt: '1.º ano concluído', en: 'First year completed' },
			course: { pt: 'Engenharia Informática e Telecomunicações', en: 'Computer Engineering and Telecommunications' },
			status: { pt: '1.º ano concluído', en: 'First year completed' },
		},
		{
			school: 'IMPTEL — Instituto Médio de Tecnologia de Luanda',
			short: 'IMPTEL',
			mark: { pt: '2024', en: '2024' },
			under: { pt: 'IMPTEL', en: 'IMPTEL' },
			line: { pt: 'Ensino Médio, 2024', en: 'High school, 2024' },
			course: { pt: 'Electrónica e Telecomunicações', en: 'Electronics and Telecommunications' },
			status: { pt: 'Ensino Médio concluído · 2024', en: 'Technical high school · 2024' },
		},
	],
	awards: [
		{
			title: 'Hackathon Nossa Seguros',
			short: 'Nossa Seguros',
			line: { pt: '2.º lugar, UI/UX', en: '2nd place, UI/UX' },
			result: { pt: '2.º lugar', en: '2nd place' },
			role: { pt: 'UI/UX Designer', en: 'UI/UX Designer' },
		},
		{
			title: 'Hackathon EcoAngola',
			short: 'EcoAngola',
			line: { pt: 'Participação, design', en: 'Participant, design' },
			result: { pt: 'Participação', en: 'Participant' },
			role: { pt: 'Designer Gráfico', en: 'Graphic Designer' },
		},
	],
	languages: [
		{ name: { pt: 'Português', en: 'Portuguese' }, level: { pt: 'Nativo', en: 'Native' } },
		{ name: { pt: 'Inglês', en: 'English' }, level: { pt: 'Intermédio/Avançado', en: 'Intermediate/Advanced' } },
	],
	skills: [
		'Product Design',
		'UI/UX Design',
		'Front-end Development',
		'Brand Identity',
		'Corporate Identity',
		'Branding',
		'Social Media Design',
		'Creative Direction',
		'Visual Communication',
		'Advertising Design',
		'Typography & Layout',
		'Image Editing',
	],
};
