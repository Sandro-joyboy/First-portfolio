// Artes para redes sociais: da pasta do Google Drive do Sandro e, as da Moco, do Instagram dela (@moco_lab).
// Aparecem nas páginas dos projetos, por esta ordem. Os ficheiros ficam em src/assets/artes.
import type { ImageMetadata } from 'astro';
import type { Text } from './profile';

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/artes/*.webp', { eager: true });
const file = (name: string) => files[`../assets/artes/${name}.webp`].default;

export type Art = { id: string; brand: 'nuvi' | 'phloexa' | 'legacy' | 'mountain' | 'moco'; image: ImageMetadata; file: string; alt: Text };

const list: Omit<Art, 'image' | 'file'>[] = [
	{ id: 'moco-mover', brand: 'moco', alt: { pt: 'Moco: o teu negócio deve mover-se tão rápido quanto os teus clientes', en: 'Moco: your business should move as fast as your customers' } },
	{ id: 'moco-ideia', brand: 'moco', alt: { pt: 'Moco: a tua ideia de negócio está prestes a ganhar vida', en: 'Moco: your business idea is about to come to life' } },
	{ id: 'moco-afiliados', brand: 'moco', alt: { pt: 'Moco: ganhe 20% por cada cliente', en: 'Moco: earn 20% for every customer' } },
	{ id: 'moco-electronica', brand: 'moco', alt: { pt: 'Moco: prepare a sua empresa para a Facturação Electrónica', en: 'Moco: get your business ready for electronic invoicing' } },
	{ id: 'moco-contagem', brand: 'moco', alt: { pt: 'Moco: faltam 4 dias para a fatura eletrónica obrigatória', en: 'Moco: 4 days until electronic invoicing becomes mandatory' } },
	{ id: 'mountain-independencia', brand: 'mountain', alt: { pt: 'Mountain: 11 de Novembro, Dia da Independência de Angola', en: 'Mountain: November 11, Angola’s Independence Day' } },
	{ id: 'legacy-percurso', brand: 'legacy', alt: { pt: 'Legacy: leve o seu percurso consigo', en: 'Legacy: take your career path with you' } },
	{ id: 'phloexa-outubro-rosa', brand: 'phloexa', alt: { pt: 'Phloexa: campanha Outubro Rosa', en: 'Phloexa: Pink October campaign' } },
	{ id: 'nuvi-portatil', brand: 'nuvi', alt: { pt: 'Nuvi: o lugar onde marcas encontram creators, num portátil', en: 'Nuvi: where brands meet creators, on a laptop' } },
	{ id: 'mountain-novembro-azul', brand: 'mountain', alt: { pt: 'Mountain: campanha Novembro Azul', en: 'Mountain: Blue November campaign' } },
	{ id: 'phloexa-heroi-nacional', brand: 'phloexa', alt: { pt: 'Phloexa: 17 de Setembro, Dia do Herói Nacional', en: 'Phloexa: September 17, National Hero Day' } },
	{ id: 'legacy-emprego', brand: 'legacy', alt: { pt: 'Legacy: o teu próximo emprego está mais perto', en: 'Legacy: your next job is closer' } },
	{ id: 'legacy-certificados', brand: 'legacy', alt: { pt: 'Legacy: mostra ao mundo o que já aprendeste', en: 'Legacy: show the world what you have learned' } },
	{ id: 'phloexa-lideranca', brand: 'phloexa', alt: { pt: 'Phloexa: 12 sessões para elevar a sua liderança', en: 'Phloexa: 12 sessions to raise your leadership' } },
	{ id: 'mountain-natal', brand: 'mountain', alt: { pt: 'Mountain: Feliz Natal', en: 'Mountain: Merry Christmas' } },
	{ id: 'nuvi-lugar', brand: 'nuvi', alt: { pt: 'Nuvi: o lugar onde marcas encontram creators', en: 'Nuvi: where brands meet creators' } },
	{ id: 'legacy-vagas', brand: 'legacy', alt: { pt: 'Legacy: novas vagas? Nós avisamos', en: 'Legacy: new openings? We’ll let you know' } },
	{ id: 'legacy-trabalho', brand: 'legacy', alt: { pt: 'Legacy: encontre um trabalho que combine com você', en: 'Legacy: find a job that fits you' } },
	{ id: 'phloexa-consultoria', brand: 'phloexa', alt: { pt: 'Phloexa: 1 ano de consultoria empresarial dedicada', en: 'Phloexa: one year of dedicated business consulting' } },
	{ id: 'legacy-reputacao', brand: 'legacy', alt: { pt: 'Legacy: a tua reputação também faz parte do teu futuro', en: 'Legacy: your reputation is part of your future too' } },
	{ id: 'nuvi-notificacao', brand: 'nuvi', alt: { pt: 'Nuvi: a app no ecrã de bloqueio, com notificações', en: 'Nuvi: the app on the lock screen, with notifications' } },
	{ id: 'legacy-rede', brand: 'legacy', alt: { pt: 'Legacy: ninguém cresce sozinho', en: 'Legacy: nobody grows alone' } },
	{ id: 'legacy-iphone', brand: 'legacy', alt: { pt: 'Legacy: crie o seu perfil e habilite-se a ganhar um iPhone', en: 'Legacy: create your profile for a chance to win an iPhone' } },
	{ id: 'legacy-sorteio', brand: 'legacy', alt: { pt: 'Legacy: uma surpresa para quem se inscrever agora', en: 'Legacy: a surprise for those who sign up now' } },
	{ id: 'legacy-utilizadores', brand: 'legacy', alt: { pt: 'Legacy: cada vez mais perto dos 1.000 utilizadores', en: 'Legacy: getting closer to 1,000 users' } },
];

const arts: Art[] = list.map((a) => ({ ...a, image: file(a.id), file: `artes/${a.id}.webp` }));
export const artsOf = (brand: Art['brand']) => arts.filter((a) => a.brand === brand);
