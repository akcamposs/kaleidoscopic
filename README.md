# Kaleidoscopic

Site da Kaleidoscopic, agência de marketing e soluções empresariais. Mesma estrutura do site da Prisma Multisoluções, com nome e identidade próprios.

## Estrutura

Site estático, sem dependências nem etapa de build:

| Arquivo | Conteúdo |
| --- | --- |
| `index.html` | Início: caleidoscópio, as seis soluções e um exemplo de projeto completo |
| `solucoes.html` | Detalhes de cada solução (abre direto em uma com `solucoes.html#crm`, por exemplo) |
| `metodo.html` | Etapas de trabalho e dúvidas frequentes |
| `agencia.html` | Sobre a agência |
| `contato.html` | Formulário que abre a mensagem no WhatsApp ou no e-mail (`contato.html?assunto=crm` já escolhe o assunto) |
| `404.html` | Página de endereço não encontrado |
| `style.css` | Estilos de todas as páginas |
| `main.js` | Menu, abas, caleidoscópio e formulário |
| `logo.png`, `og.png` | Símbolo e imagem de prévia ao compartilhar o link |
| `sitemap.xml`, `robots.txt` | Para buscadores |

Cabeçalho e rodapé se repetem em cada página: ao mudar um deles, mude em todas.

## Identidade visual

A ideia é um caleidoscópio: peças simples que, espelhadas, formam um padrão único. O símbolo (`logo.png`) é uma estrela de caleidoscópio com um K dentro de um hexágono no centro; o nome é escrito em minúsculas.

| Cor | Hex | Solução |
| --- | --- | --- |
| Cobalto | `#3D63F5` | Marketing |
| Aqua Splash (Pantone 14-4812, cor do ano 2027) | `#85CED1` | Mídia |
| Lima | `#8ACB45` | Sites |
| Sol | `#FFC53D` | Branding |
| Tangerina | `#FF7A45` | CRM |
| Magenta | `#E5407E` | Gestão |
| Tinta | `#17142A` | Texto e fundo do disco |
| Noite | `#120F1F` | Fundo no modo escuro |

Fontes: Unbounded (títulos) e DM Sans (texto), via Google Fonts.

## Como ver

Abra `index.html` no navegador. O site está publicado no Cloudflare Pages: o que entra no branch `main` vai ao ar sozinho, e outros branches ganham um endereço de prévia.

## Contato e domínio

- Domínio: agenciakaleidoscopic.com
- E-mail: contato@agenciakaleidoscopic.com
- WhatsApp: (22) 99208-4754
- Instagram: @agenciakaleidoscopic
- Localização: Macaé (RJ), com atendimento online para qualquer cidade ou país
- O formulário abre a mensagem pronta no WhatsApp ou no e-mail. Se o número ou o e-mail mudarem, troque `PHONE` e `MAIL` no script do `index.html`.
