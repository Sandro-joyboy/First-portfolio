# Portfólio do Sandro Fernando

Portfólio de design gráfico, branding e interfaces: https://sandro-joyboy.vercel.app

O site conta uma história que avança com a rolagem: a apresentação, uma conversa, uma secretária com janelas e apps que funcionam, e um chat no fim. Existe em português (`/`) e em inglês (`/en/`), e cada projeto tem a sua própria página.

Feito com [Astro](https://astro.build), [GSAP](https://gsap.com) e [Lenis](https://lenis.dev). O site publicado são ficheiros estáticos, sem servidor.

## Correr no computador

É preciso o Node 22.23.4 ou mais recente.

```sh
npm install
npm run dev       # desenvolvimento, em http://localhost:4321
npm run build     # gera o site em dist/
npm run preview   # mostra o que ficou em dist/
```

## O que mudar e onde

| Para mudar | Ficheiro |
| --- | --- |
| Nome, contactos, percurso, formação e prémios | `src/data/profile.ts` |
| Projetos | `src/data/projects.ts` |
| Artes da app Fotos | `src/data/arts.ts` e `src/assets/artes/` |
| Textos do site, nas duas línguas | `src/i18n/ui.ts` |
| Autocolantes da apresentação | `src/data/stickers.ts` |
| Músicas e capas | `src/data/music.ts`, `public/som/` e `src/assets/discos/` |
| Fotografias | `src/assets/fotos/` |
| CV | `public/Sandro_Fernando_CV.pdf` (outro PDF com o mesmo nome) |
| Cores, letra e movimento de base | `src/styles/base.css` |

### Juntar um projeto

1. Põe duas capas em `src/assets/capas/`: `nome.webp` (2400 × 1860) e `nome-wide.webp` (2400 × 1050).
2. Copia um bloco de `src/data/projects.ts` e muda os textos. O `slug` é o fim do endereço da página.

O cartão, a janela, as páginas nas duas línguas e o mapa do site (`sitemap.xml`) aparecem sozinhos.

### Trocar a música

Os três temas foram feitos para este site. Usa só músicas que tenhas autorização para publicar.

## Como está organizado

- `src/components/home/`: a página inicial, por cenas (apresentação, conversa, secretária, chat final).
- `src/scripts/home/`: o movimento de cada cena. `story.ts` liga a rolagem à animação e `apps.ts` abre e fecha as janelas.
- `src/scripts/shared/`: menu, tema, idioma, música e cursor, iguais em todas as páginas.
- `src/scripts/city/`: o mapa 3D de Luanda, em WebGL.
- `src/styles/`: um ficheiro por zona. `phone.css` trata do telemóvel e `turn.css` da passagem entre a página, o telemóvel e o navegador.

Sem JavaScript, ou com as animações desligadas (no sistema ou no Centro de Controlo do site), a mesma página aparece como um documento normal, com tudo legível.

## Mapa de Luanda

As ruas e os prédios em `src/data/mapa/luanda.json` vêm do [OpenStreetMap](https://www.openstreetmap.org/copyright). As alturas são estimadas e alguns quarteirões vazios foram preenchidos, por isso não serve para navegação. As imagens em `src/assets/mapa/` são o mesmo mapa parado: se os dados mudarem, têm de ser tiradas outra vez.

## Licenças

As artes, as marcas, as fotografias e os textos não são de uso livre. O ficheiro `luanda.json` é uma base de dados derivada do OpenStreetMap, sob a [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). As licenças das bibliotecas, dos ícones e da letra estão em [`public/licencas.txt`](public/licencas.txt).
