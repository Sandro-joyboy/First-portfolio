// Dados pessoais do portfólio. Os textos vêm do CV do Sandro.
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
	// Para trocar o CV, substitui public/Sandro_Fernando_CV.pdf por outro PDF com o mesmo nome.
	cv: '/Sandro_Fernando_CV.pdf',
	links: {
		linkedin: 'https://www.linkedin.com/in/sandro-fernando/',
		instagram: 'https://www.instagram.com/sandro_joyboy/',
		github: 'https://github.com/Sandro-joyboy',
	},
	instagramHandle: '@sandro_joyboy',
	role: {
		pt: 'Graphic Designer, Brand Designer e UI/UX Designer',
		en: 'Graphic Designer, Brand Designer and UI/UX Designer',
	} satisfies Text,
	bio: {
		pt: 'Designer criativo com experiência em design gráfico, identidade visual, branding, comunicação visual e criação de conteúdos para redes sociais. Combino criatividade, pensamento visual e tecnologia para desenvolver soluções gráficas modernas, estratégicas e consistentes com a identidade de cada marca, integrando Inteligência Artificial na exploração criativa, no desenvolvimento de conceitos e na produção visual.',
		en: 'Creative designer with experience in graphic design, visual identity, branding, visual communication and social media content. I combine creativity, visual thinking and technology to build modern, strategic graphic work that stays true to each brand, using AI to explore ideas, develop concepts and produce visuals.',
	} satisfies Text,
	tools: [
		{ id: 'ps', name: { pt: 'Photoshop', en: 'Photoshop' } },
		{ id: 'ai', name: { pt: 'Illustrator', en: 'Illustrator' } },
		{ id: 'figma', name: { pt: 'Figma', en: 'Figma' } },
		{ id: 'ia', name: { pt: 'IA criativa', en: 'AI tools' } },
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
			company: 'OHRUS',
			short: 'OHRUS',
			mark: { pt: 'OHRUS', en: 'OHRUS' },
			under: { pt: 'Marcas e projectos digitais', en: 'Brands and digital projects' },
			role: 'Graphic Designer · Creative Designer',
			summary: {
				pt: 'Desenvolvimento de soluções visuais e materiais de comunicação para marcas e projectos digitais.',
				en: 'Visual solutions and communication materials for brands and digital projects.',
			},
			points: {
				pt: [
					'Criação de conteúdos gráficos para redes sociais.',
					'Desenvolvimento de conceitos visuais e materiais de branding.',
					'Criação de logótipos e elementos de identidade visual.',
					'Produção de materiais publicitários.',
					'Exploração de tendências e referências visuais.',
				],
				en: [
					'Graphic content for social media.',
					'Visual concepts and branding materials.',
					'Logos and visual identity elements.',
					'Advertising materials.',
					'Exploring trends and visual references.',
				],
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
		'Brand Identity',
		'Corporate Identity',
		'Branding',
		'Social Media Design',
		'Creative Direction',
		'Visual Communication',
		'Advertising Design',
		'Typography & Layout',
		'Image Editing',
		'UI/UX Design',
	],
};
