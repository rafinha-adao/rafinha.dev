# Publicar no Cloudflare (saindo do GitHub Pages)

Hoje o rafinha.dev está assim:

- **Domínio** registrado na Hostinger, com os servidores DNS da Hostinger (`ns1.dns-parking.com` e
  `ns2.dns-parking.com`).
- **Site** no GitHub Pages, servindo o branch `main` do repositório `rafinha-adao/rafinha.dev`: quatro
  registros `A` para os IPs do GitHub (`185.199.108.153` a `185.199.111.153`) e `www` como `CNAME` para
  `rafinha-adao.github.io`.
- **TXT** `google-site-verification=...` do Google Search Console. **Precisa continuar existindo.**
- **Nenhum registro MX**: não há e-mail no domínio, então não há nada de e-mail para migrar.

O destino é o mesmo do criarmeu.site e da raduh: um **Worker com arquivos estáticos** chamado `rafinha-dev`,
com o domínio ligado direto nele.

Siga na ordem. Até o passo 4, o site antigo continua no ar.

## 1. Colocar o domínio no Cloudflare

1. Em [dash.cloudflare.com](https://dash.cloudflare.com) (a mesma conta do criarmeu.site), **Add a domain** →
   `rafinha.dev` → plano **Free**.
2. O Cloudflare importa os registros atuais. Confira em **DNS → Records** se vieram:
   - os quatro `A` do GitHub e o `CNAME www`: deixe todos **DNS only** (nuvem cinza) por enquanto;
   - o `TXT google-site-verification`: **não apague**.
3. **SSL/TLS → Overview:** modo **Full (strict)**. Com o modo Flexible, que às vezes vem como padrão, o site
   entra em loop de redirecionamento.
4. **SSL/TLS → Edge Certificates:** ligue **Always Use HTTPS**.

## 2. Trocar os servidores DNS na Hostinger

1. No painel da Hostinger: **Domínios → rafinha.dev → DNS / Nameservers → Alterar nameservers**.
2. Coloque os dois servidores que o Cloudflare mostrou (algo como `xxx.ns.cloudflare.com`).
3. Espere o Cloudflare marcar o domínio como **Active** (de minutos a algumas horas; ele manda um e-mail).
   Durante a troca o site continua abrindo pelo GitHub Pages, porque os registros foram copiados.

## 3. Publicar o Worker

```bash
npx wrangler login   # uma vez
npm run deploy       # build, PDFs, testes do dist/ e publicação
```

No fim aparece um endereço `https://rafinha-dev.<sua-conta>.workers.dev`. Abra e confira as três línguas e o
download dos três PDFs. Esse endereço responde com `X-Robots-Tag: noindex`, então não aparece no Google.

## 4. Ligar o domínio no Worker (a troca de verdade)

1. Em **DNS → Records**, apague os quatro registros `A` do GitHub (e qualquer `AAAA` de `rafinha.dev`).
   Não apague o `TXT`.
2. Em **Workers & Pages → rafinha-dev → Settings → Domains & Routes → Add → Custom domain**: `rafinha.dev`.
3. **www:** apague o `CNAME www` do GitHub e crie um registro `AAAA`, nome `www`, valor `100::`, com
   **proxy** (nuvem laranja). Depois, em **Rules → Redirect Rules**, use o modelo
   **"Redirect from WWW to root"** (301, mantendo o caminho e a query).
4. Confira:

   ```bash
   curl -sI https://rafinha.dev/ | head -1                 # HTTP/2 200
   curl -sI https://rafinha.dev/favicon.ico | head -1      # HTTP/2 200
   curl -sI https://rafinha.dev/qualquer-coisa | head -1   # HTTP/2 404
   curl -sI https://www.rafinha.dev/en | grep -i location  # https://rafinha.dev/en
   curl -sI https://rafinha.dev/noshorts | grep -i location
   ```

## 5. Desligar o GitHub Pages

No GitHub: **rafinha-adao/rafinha.dev → Settings → Pages**. Remova o domínio personalizado e, em
**Source**, escolha **None** (ou **Unpublish site**).

**Faça isso antes de juntar o branch `astro` na `main`.** O branch novo não tem mais `index.html` na raiz, e
um GitHub Pages ainda ligado publicaria uma página vazia.

## 6. Configurações do painel (as mesmas do criarmeu.site)

- **Scrape Shield → Email Address Obfuscation: desligado.** Esse é o mais importante: ele troca o e-mail da
  página por um script, que a política de segurança do site (CSP) bloqueia. Ligado, o botão "Fale comigo"
  para de funcionar.
- **Speed → Rocket Loader: desligado.**
- **Web Analytics:** se ativar, desligue a **injeção automática** (o script injetado também seria bloqueado
  pela CSP). As métricas da zona (**Analytics & Logs**) funcionam sem script nenhum.
- **Security → Bots:** **Bot Fight Mode** desligado. Deixe "Block AI bots" e "Managed robots.txt" desligados,
  para os buscadores de IA lerem o site e o `llms.txt`.
- **HSTS:** o `_headers` já envia o cabeçalho. Não precisa ligar no painel.
- **workers.dev:** depois que o domínio estiver funcionando, desative em **Settings → Domains & Routes**, para
  não existir uma cópia do site fora do domínio.

## 7. Google

1. No [Search Console](https://search.google.com/search-console), a propriedade continua verificada pelo
   `TXT`. Envie `https://rafinha.dev/sitemap.xml`.
2. Peça a indexação de `https://rafinha.dev/`, `/en` e `/es`.
3. Para atualizar a prévia do link no LinkedIn, cole `https://rafinha.dev` no
   [Post Inspector](https://www.linkedin.com/post-inspector/).

## Novas versões

```bash
npm run deploy
```

Ou, se preferir publicar a cada push: no Worker, **Settings → Builds → Connect** ao repositório, com o
comando `npm run build` e a saída `dist`. Nesse caso os PDFs não são gerados no Cloudflare (ele não tem o
Chrome): rode `npm run curriculo` e faça commit dos PDFs em `public/` antes do push. O teste de build falha
se eles estiverem desatualizados.

## Se precisar voltar

Recrie os quatro registros `A` do GitHub (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`,
`185.199.111.153`) e o `CNAME www → rafinha-adao.github.io`, remova o domínio do Worker e ligue o GitHub
Pages de novo num branch criado a partir do commit `df7f77f` (o site antigo): `git branch site-antigo df7f77f && git push origin site-antigo`.
