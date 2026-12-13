# rafinha.dev

Site pessoal e currículo de **Rafael de Oliveira Adão**, em português (`/`), inglês (`/en`) e espanhol (`/es`).
Segue a mesma stack e a mesma organização do **criarmeu.site** e do site da **raduh**, para os três projetos
serem mantidos do mesmo jeito.

O site é **100% estático**: o build gera só HTML, CSS embutido, fontes e imagens. Sem servidor, banco de dados
nem formulário. O JavaScript é pouco e vai embutido na página: o botão de copiar o e-mail e a barra fixa de
contato.

O **currículo em PDF sai da própria página**: o mesmo conteúdo, com uma folha de estilo de impressão, vira um
A4 de uma página em cada idioma. Mudou o texto do site, mudou o currículo.

| | |
|---|---|
| Framework | [Astro 7](https://docs.astro.build) com `output: 'static'` |
| Estilo | Tailwind CSS 4, com cores e fontes em `src/styles/global.css` (`@theme`) |
| Fontes | Inter, Space Grotesk e JetBrains Mono em woff2, só latim e acentos (72 KB no total), com preload |
| Textos | `src/content/profile/pt.yaml`, `en.yaml` e `es.yaml`, validados no build |
| Currículo | gerado da página com o Chrome (`npm run curriculo`), em `public/curriculo.pdf`, `public/en/resume.pdf` e `public/es/curriculum.pdf` |
| Hospedagem | Cloudflare, Worker com arquivos estáticos, igual ao criarmeu.site e à raduh |
| Testes | Vitest (confere o `dist/` e os PDFs), Playwright + axe (acessibilidade, layout, contato), Lighthouse |

## Rodar no computador

Precisa do **Node 22.22** (está no `.nvmrc`; com o nvm, rode `nvm use` dentro desta pasta).

```bash
npm install                       # uma vez
npx playwright install chromium   # uma vez: o Chrome que gera os PDFs e roda os testes
npm run dev                       # abre em http://localhost:4321 e atualiza sozinho quando você salva
```

## Mudar um texto

1. Edite o YAML do idioma em `src/content/profile/`. **Mude os três** (`pt`, `en` e `es`): o build confere que
   as três versões têm as mesmas empresas, datas, links e imagens.
2. `npm run build && npm run curriculo` para gerar o site e os três PDFs de novo.
3. Confira o PDF (`public/curriculo.pdf`). O script avisa e falha se o currículo passar de uma página.

Nos textos, `**negrito**` vira negrito e `[texto](https://...)` vira link (só `https`).

Regras do conteúdo (o build barra algumas):

- Sem travessão (—). Frases curtas.
- Sem números que envelhecem ("10.000 usuários", "200 escritórios"). Use "milhares", "centenas".
- Só o que é público sobre as empresas. Nada de detalhe interno.
- Produto de empresa (escritorio.ai, Cybersecurity Assessment) aparece em "No trabalho", com o nome da empresa
  como dona. Projeto próprio fica em "Projetos".
- O site não diz que você está procurando vaga.

## Onde mudar cada coisa

| O que | Onde |
|---|---|
| Textos (experiência, projetos, stack, formação, idiomas, contato, SEO) | `src/content/profile/<idioma>.yaml` |
| E-mail, telefone, WhatsApp, GitHub, LinkedIn, cidade | `src/config/site.ts` |
| **Data da última atualização** (sitemap, JSON-LD, PDFs) | `src/config/site.ts` → `contentUpdated` |
| Textos de interface (botões, menu, 404, assunto do e-mail, mensagem do WhatsApp) | `src/config/i18n.ts` → `COPY` |
| Endereço e nome do arquivo de cada PDF | `src/config/i18n.ts` → `LOCALES` |
| Âncoras das seções (`#experiencia`, `#projects`...) | `src/config/sections.ts` |
| Imagens dos projetos | `src/assets/projects/` (o nome é o `id` do projeto no YAML) |
| Cores e fontes | `src/styles/global.css` (bloco `@theme`) |
| Layout do currículo impresso | `src/styles/global.css` (bloco `@media print`) |
| Cada seção | `src/components/` (Header, Hero, Experience, Projects, Aside, Contact, Footer, StickyCta) |
| `<head>`: title, descrição, Open Graph, hreflang, favicon, JSON-LD | `src/components/BaseHead.astro` e `src/lib/schema.ts` |
| Imagens de compartilhamento (uma por idioma) | desenhadas no build por `src/lib/og.ts` |
| Favicon e ícone do iPhone | `npm run icons` desenha de novo a partir de `src/lib/logo.ts` |
| Segurança, cache e endereços antigos | `public/_headers` e `public/_redirects` |

## Testes

```bash
npm test                  # unitários + build + testes do dist/ + testes no navegador
npm run check             # checagem de tipos
npm run preview           # serve o dist/ em http://localhost:4321, igual ao site publicado
npm run test:lighthouse   # Lighthouse no celular e no computador (com o preview rodando)
npm run screenshots -- / /en /es /404   # prints em 360, 390, 768, 1024 e 1440 px em screenshots/
```

O que os testes garantem, entre outras coisas: HTML válido e acessível (WCAG 2.2 AA com axe, nas três línguas,
no celular e no computador), um `h1` por página, títulos sem pular nível, links externos abrindo em nova aba,
favicon presente, hreflang recíproco, sitemap, robots.txt, CSP com o hash de cada script, nenhuma rolagem
lateral de 360 a 1440 px, os PDFs com uma página A4, no idioma certo e **atualizados** (se você mudar o texto
e esquecer o `npm run curriculo`, o teste falha).

## Publicar

```bash
npx wrangler login   # uma vez: abre o navegador para entrar na conta do Cloudflare
npm run deploy       # build, PDFs, testes do dist/ e publicação no Worker rafinha-dev
```

A migração do GitHub Pages para o Cloudflare (DNS, domínio, www) está em [`docs/DEPLOY.md`](docs/DEPLOY.md).

## Outros arquivos

- `docs/linkedin/`: guia do LinkedIn e banners (claro e escuro).
- O código antigo em CodeIgniter está no branch `legado-codeigniter`.
