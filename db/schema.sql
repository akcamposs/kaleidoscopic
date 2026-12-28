-- Kaleidoscopic: banco D1 (Cloudflare) da Área do Cliente e do CRM.
-- O Worker (worker/api.js) roda este arquivo sozinho na primeira chamada à API: não precisa executar à mão.
-- Datas em texto ISO; listas (servicos, historico) em JSON.

CREATE TABLE IF NOT EXISTS empresas (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  empresa TEXT,
  whatsapp TEXT,
  instagram TEXT,
  nicho TEXT,
  origem TEXT,
  etapa TEXT NOT NULL DEFAULT 'novo'
    CHECK (etapa IN ('novo','conversa','raiok','proposta','negociacao','fechado','execucao','renovacao','perdido')),
  fase TEXT CHECK (fase IS NULL OR fase IN ('diagnostico','planejamento','producao','aprovacao','entrega')),
  pacote TEXT,
  valor REAL DEFAULT 0,
  tipo TEXT DEFAULT 'mensal',
  dor TEXT,
  servicos TEXT NOT NULL DEFAULT '[]',
  proximo TEXT,
  data TEXT,
  motivo TEXT,
  historico TEXT NOT NULL DEFAULT '[]',
  recado TEXT,
  portal INTEGER NOT NULL DEFAULT 0,
  criado TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  atualizado TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS membros (
  id TEXT PRIMARY KEY,
  empresa_id TEXT NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  email TEXT NOT NULL COLLATE NOCASE,
  nome TEXT,
  criado TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (empresa_id, email)
);
CREATE INDEX IF NOT EXISTS membros_email ON membros(email);

CREATE TABLE IF NOT EXISTS tarefas (
  id TEXT PRIMARY KEY,
  empresa_id TEXT NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  detalhe TEXT,
  com TEXT NOT NULL DEFAULT 'agencia' CHECK (com IN ('agencia','cliente')),
  status TEXT NOT NULL DEFAULT 'a_fazer' CHECK (status IN ('a_fazer','fazendo','feito')),
  prazo TEXT,
  feito_em TEXT,
  criado TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS aprovacoes (
  id TEXT PRIMARY KEY,
  empresa_id TEXT NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  detalhe TEXT,
  link TEXT,
  imagem TEXT,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','aprovado','ajustes')),
  comentario TEXT,
  respondido_por TEXT,
  respondido_em TEXT,
  criado TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS arquivos (
  id TEXT PRIMARY KEY,
  empresa_id TEXT NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  link TEXT NOT NULL,
  tipo TEXT DEFAULT 'entrega',
  criado TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS relatorios (
  id TEXT PRIMARY KEY,
  empresa_id TEXT NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  mes TEXT NOT NULL,
  alcance INTEGER,
  contatos INTEGER,
  vendas INTEGER,
  destaque TEXT,
  link TEXT,
  criado TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS novidades (
  id TEXT PRIMARY KEY,
  empresa_id TEXT NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  texto TEXT NOT NULL,
  autor TEXT NOT NULL DEFAULT 'agencia' CHECK (autor IN ('agencia','cliente','sistema')),
  criado TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS novidades_empresa ON novidades(empresa_id, criado);

-- Prontuário: o rascunho e as anotações internas. O cliente nunca lê esta tabela.
CREATE TABLE IF NOT EXISTS prontuarios (
  id TEXT PRIMARY KEY,
  empresa_id TEXT NOT NULL UNIQUE REFERENCES empresas(id) ON DELETE CASCADE,
  dados TEXT NOT NULL DEFAULT '{}',
  notas TEXT,
  criado TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  atualizado TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- A versão do prontuário que o cliente vê. Só existe quando a agência decide mostrar.
CREATE TABLE IF NOT EXISTS prontuarios_cliente (
  id TEXT PRIMARY KEY,
  empresa_id TEXT NOT NULL UNIQUE REFERENCES empresas(id) ON DELETE CASCADE,
  dados TEXT NOT NULL DEFAULT '{}',
  criado TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  atualizado TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS config (
  id TEXT PRIMARY KEY,
  valor TEXT NOT NULL DEFAULT '{}'
);
