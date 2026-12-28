# Kaleidoscopic

Site da Kaleidoscopic, agência de marketing e soluções empresariais.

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
| `cliente.html`, `cliente.js` | Lente, a área do cliente: cada cliente acompanha o próprio projeto |
| `crm.html`, `crm.js`, `crm.css`, `crm-mensagens.js` | CRM da agência, ligado à área do cliente |
| `prontuario.js`, `crm-prontuario.js` | Prontuário do cliente: o primeiro é comum ao CRM e à área do cliente, o segundo é a aba do CRM |
| `portal-core.js`, `portal.css` | Base comum das duas páginas (dados, login, etapas, modo demonstração) |
| `worker/` | API do site em `/api` (o resto do site continua estático) |
| `db/schema.sql` | Tabelas do banco D1, criadas sozinhas na primeira chamada à API |
| `wrangler.jsonc`, `.assetsignore` | Publicação no Cloudflare (o que é site e o que fica de fora) |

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

Abra `index.html` no navegador (a área do cliente e o CRM abrem em modo demonstração com `cliente.html?demo` e `crm.html?demo`). O site está publicado no Cloudflare (Worker `kaleidoscopic`, com os arquivos estáticos servidos como assets; ver `wrangler.jsonc`): o que entra no branch `main` vai ao ar sozinho, e outros branches ganham um endereço de prévia.

## Contato e domínio

- Domínio: agenciakaleidoscopic.com
- E-mail: contato@agenciakaleidoscopic.com
- WhatsApp: (22) 99208-4754
- Instagram: @agenciakaleidoscopic
- Localização: Macaé (RJ), com atendimento online para qualquer cidade ou país
- O formulário abre a mensagem pronta no WhatsApp ou no e-mail. Se o número ou o e-mail mudarem, troque `PHONE` e `MAIL` no script do `index.html`.

## Área do cliente e CRM

O cliente entra em `/cliente` com o próprio e-mail e vê só o projeto dele: a etapa atual (num caleidoscópio que vai se completando), o que está com ele, o que está com a agência, peças para aprovar, arquivos, relatório do mês e novidades. A agência usa o CRM em `/crm`: quando move o cartão de etapa, ou troca a fase do projeto (os losangos no cartão), o cliente vê a mudança na área dele e recebe uma novidade automática.

Como funciona por trás, tudo no Cloudflare:

- **Banco D1** guarda contatos, prontuários, tarefas, aprovações, arquivos, relatórios e novidades. Ele é criado sozinho no deploy (ligação `DB` no `wrangler.jsonc`) e as tabelas são criadas na primeira chamada à API.
- **Cloudflare Access** confere o e-mail da pessoa com um código de 6 dígitos (grátis até 50 pessoas). Ele protege só o endereço `/api`; as páginas continuam com a cara da Kaleidoscopic.
- **A API** (`worker/api.js`) confere esse login: e-mails em `ADMIN_EMAILS` mexem em tudo; os outros só leem o projeto da empresa em que foram cadastrados, e só quando a área do cliente dessa empresa está ligada. Valor, dor, histórico interno e o rascunho do prontuário nunca chegam ao cliente.
- A tela do cliente confere novidades a cada 20 segundos e sempre que ele volta para a aba.

### Ligar pela primeira vez (uma vez só)

1. **Login por código no e-mail.** No painel do Cloudflare, abra Zero Trust (escolha um nome de equipe, por exemplo `kaleidoscopic`, e o plano Free). Em Access > Applications > Add an application > Self-hosted:
   - Nome: `Kaleidoscopic`; domínio `agenciakaleidoscopic.com`, caminho `api`.
   - Política: Allow, incluir **Everyone** (quem entra no CRM ou em cada empresa é decidido pela API).
   - Duração da sessão: 1 mês.
   - Depois de salvar, copie o **Application Audience (AUD) Tag** na tela da aplicação.
   - O método One-time PIN já vem ligado em Settings > Authentication. Em Settings > Custom Pages dá para colocar a logo e as cores da Kaleidoscopic na tela do código.
2. **Variáveis.** Em Workers & Pages > `kaleidoscopic` > Settings > Variables and Secrets, crie e salve:
   - `ADMIN_EMAILS`: o seu e-mail (vários separados por vírgula)
   - `ACCESS_TEAM_DOMAIN`: `kaleidoscopic.cloudflareaccess.com` (o nome da equipe do passo 1)
   - `ACCESS_AUD`: o código copiado no passo 1
3. Abra `/crm`, toque em **Entrar com meu e-mail** e digite o código que chegar.
4. Use **Importar contatos** para trazer os contatos do CRM antigo.

### Dar acesso a um cliente

No CRM, abra o cartão do cliente > aba **Área do cliente**: ligue a área, adicione o e-mail dele e toque em **Mandar convite no WhatsApp**. Ali também ficam pendências, peças para aprovar, arquivos, relatórios, o recado do topo e as respostas do cliente.

### Prontuário do cliente

No CRM, abra o cartão do cliente > aba **Prontuário**. Ele segue as sete perguntas da reunião de alinhamento, com o roteiro e as leituras possíveis ao lado de cada uma, e termina no diagnóstico, no plano, no número acompanhado e na evolução.

- Salva sozinho enquanto você digita.
- O cliente só vê depois de **Mostrar ao cliente**, na área dele. O que mudar depois continua como rascunho até **Atualizar para o cliente**; **Parar de mostrar** tira da área dele.
- **Só para você** guarda impressões e valores. O rascunho e essas anotações ficam na tabela `prontuarios`, que a API nunca entrega a um cliente. O cliente lê só `prontuarios_cliente`, a cópia que você decidiu mostrar.
- As perguntas ficam em `prontuario.js`, e o roteiro interno em `crm-prontuario.js`.

### Testar no computador

`npx wrangler dev`, com um arquivo `.dev.vars` (fora do Git) que defina `ADMIN_EMAILS` e `DEV_EMAIL`. O banco local é criado sozinho. `DEV_EMAIL` faz a API aceitar esse e-mail sem login, e só vale em `localhost`; nunca crie essa variável no Cloudflare.
