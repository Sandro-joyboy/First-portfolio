# Portfólio do Sandro Fernando

Portfólio de Product Designer, com design e código: https://sandro-joyboy.vercel.app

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
| Nome, função, ferramentas, contactos, percurso, formação e prémios | `src/data/profile.ts` |
| Projetos e categorias | `src/data/projects.ts` |
| Fotografias da galeria | `src/data/galeria.ts` e `src/assets/galeria/` |
| Artes dos projetos (as da Moco são posts do Instagram dela) | `src/data/arts.ts` e `src/assets/artes/` |
| Apps da Dock | `dock`, em `src/components/home/Desk.astro` |
| Textos do site, nas duas línguas | `src/i18n/ui.ts` |
| As quatro palavras que mudam na apresentação | `verbs`, em `src/i18n/ui.ts`. A terceira precisa de um "i" (é onde a bola pousa) e a quarta é cortada de `clip` |
| Comandos do Terminal | `terminal`, em `src/i18n/ui.ts` (o que cada um faz está em `src/scripts/home/terminal.ts`) |
| Autocolantes da apresentação | `src/data/stickers.ts` |
| Músicas e capas | `src/data/music.ts`, `public/som/` e `src/assets/discos/` |
| Memoji | `src/assets/memoji/rosto.webp` |
| Ícones do separador e imagens de partilha | `public/favicon.png`, `public/favicon.ico`, `public/apple-touch-icon.png`, `public/icon-*.png` e `public/og/` |
| CV | `public/Sandro_Fernando_CV.pdf` (português) e `public/Sandro_Fernando_CV_EN.pdf` (inglês): outro PDF com o mesmo nome |
| Cores, letra e movimento de base | `src/styles/base.css` |

### Juntar um projeto

1. Põe duas capas em `src/assets/capas/`: `nome.webp` (2400 × 1860) e `nome-wide.webp` (2400 × 1260, para partilhar nas redes).
2. Copia um bloco de `src/data/projects.ts` e muda os textos. O `slug` é o fim do endereço da página.

O cartão, a janela, as páginas nas duas línguas e o mapa do site (`sitemap.xml`) aparecem sozinhos.

Os três primeiros projetos da lista são os que aparecem no navegador da apresentação. Para uma marca aparecer também no telemóvel e em Marcas, junta o `slug` à lista `brands` de `src/components/home/Apps.astro`, o logótipo em `src/assets/marcas/` e o ícone em `src/components/AppIcon.astro`.

As imagens da página do projeto estão em `shots`, e o `frame` diz como cada uma aparece: `browser` (janela de navegador), `phone` (telemóvel ao alto), `phone-wide` (telemóvel deitado), `scene` (imagem 16 × 10, sem moldura) ou `art` (arte para as redes). O telemóvel da apresentação mostra a primeira imagem `phone`; para escolher outra, que ocupa o ecrã todo, junta `screen`.

As capas dos produtos são todas iguais: fundo cinzento-claro (`#e9e9ec`) e a página de entrada do site numa janela de navegador, sem letras atrás. O `focus` de cada projeto escolhe a parte da capa que aparece no topo da página (0 é em cima, 1 é em baixo).

### Categorias e projetos guardados

A janela "Trabalho" tem as categorias Mobile, Web, Dev, Gráfico e Vídeo (`categories`, em `src/data/projects.ts`). Uma categoria sem projetos aparece sozinha como "Em atualização"; quando lá entrar um projeto, o aviso sai.

Um projeto com `hidden: true` fica guardado: não aparece em lado nenhum, as imagens dele não vão para o site publicado (`src/lib/sobras.mjs`) e o endereço leva à janela "Trabalho". Para o mostrar, apaga essa linha. Estão guardados a Nillaris, a Lazy, a Phloexa e a Mountain.

### Juntar uma fotografia

1. Põe a imagem em `src/assets/galeria/`, com 1600 px de altura no máximo.
2. Junta uma linha em `src/data/galeria.ts`, com o álbum e a legenda nas duas línguas.

### Trocar a música

A "Coal", de Dylan Gossett, tem direitos de autor: toca no leitor oficial do Spotify e o site não guarda o ficheiro. Quem tem sessão iniciada no Spotify pode ouvi-la inteira; os outros visitantes ouvem 30 segundos. O leitor usa cookies e, por isso, só é pedido ao Spotify quando alguém carrega em tocar.

Tudo se muda em `src/data/music.ts`; a primeira música da lista é a que aparece no menu e na secretária.

- **Outra música do Spotify:** muda o título, o artista, a duração em segundos e o código em `spotify` (o fim do endereço `open.spotify.com/track/…`). Para a capa, usa um desenho teu e não a do disco.
- **Um som do próprio site:** põe o ficheiro em `public/som/` e o endereço dele em `src`. Usa só sons que tenhas autorização para publicar. Os outros três temas foram feitos para este site.

## Como está organizado

- `src/components/home/`: a página inicial, por cenas (apresentação, conversa, secretária, chat final).
- `src/scripts/home/`: o movimento de cada cena. `intro.ts` faz a abertura, `verb.ts` troca as palavras da apresentação, `story.ts` liga a rolagem à animação e `apps.ts` abre e fecha as janelas.
- `src/scripts/shared/`: menu, tema, idioma, música e cursor, iguais em todas as páginas. `spotify.ts` abre o leitor do Spotify.
- `src/scripts/city/`: o mapa 3D de Luanda, em WebGL.
- `src/styles/`: um ficheiro por zona. `phone.css` trata do telemóvel e `turn.css` da passagem entre a página, o telemóvel e o navegador.

A abertura anda nos dois sentidos: no topo da página, rolar para cima (ou carregar no logótipo) volta à conversa, ao ecrã de bloqueio e ao princípio. O site abre sempre em branco; o tema escuro dura só enquanto se anda por ele. As duas regras estão no script no início de `src/layouts/Base.astro`.

Sem JavaScript, ou com as animações desligadas (no sistema ou no Centro de Controlo do site), a mesma página aparece como um documento normal, com tudo legível.

## Mapa de Luanda

As ruas e os prédios em `src/data/mapa/luanda.json` vêm do [OpenStreetMap](https://www.openstreetmap.org/copyright). As alturas são estimadas e alguns quarteirões vazios foram preenchidos, por isso não serve para navegação. As imagens em `src/assets/mapa/` são o mesmo mapa parado: se os dados mudarem, têm de ser tiradas outra vez.

## Licenças

As artes, as marcas, as fotografias e os textos não são de uso livre. O ficheiro `luanda.json` é uma base de dados derivada do OpenStreetMap, sob a [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). As licenças das bibliotecas, dos ícones e da letra estão em [`public/licencas.txt`](public/licencas.txt).
