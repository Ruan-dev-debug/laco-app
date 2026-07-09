CREATE TABLE IF NOT EXISTS provas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  data TEXT,
  local TEXT,
  criada_em TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cabeceiros (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  prova_id INTEGER NOT NULL REFERENCES provas(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  hc REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS pezeiros (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  prova_id INTEGER NOT NULL REFERENCES provas(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  hc REAL NOT NULL
);

-- Faixas de HC -> quantidade de bois, uma tabela por prova (editável no futuro)
CREATE TABLE IF NOT EXISTS regras_bois (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  prova_id INTEGER NOT NULL REFERENCES provas(id) ON DELETE CASCADE,
  hc_min REAL NOT NULL,
  hc_max REAL NOT NULL,
  bois INTEGER NOT NULL,
  ordem INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS duplas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  prova_id INTEGER NOT NULL REFERENCES provas(id) ON DELETE CASCADE,
  numero INTEGER NOT NULL,
  cabeceiro_id INTEGER NOT NULL REFERENCES cabeceiros(id) ON DELETE CASCADE,
  pezeiro_id INTEGER NOT NULL REFERENCES pezeiros(id) ON DELETE CASCADE,
  hc_dupla REAL NOT NULL,
  bois INTEGER NOT NULL,
  tempo_1 REAL,
  tempo_2 REAL,
  tempo_3 REAL,
  tempo_4 REAL,
  tempo_5 REAL,
  boi_final REAL NOT NULL DEFAULT 0,
  -- "para_ganhar": regra de ranking ainda não definida pelo cliente.
  -- Por enquanto fica 0 / editável manualmente, igual já era no mock.
  para_ganhar REAL NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_cabeceiros_prova ON cabeceiros(prova_id);
CREATE INDEX IF NOT EXISTS idx_pezeiros_prova ON pezeiros(prova_id);
CREATE INDEX IF NOT EXISTS idx_duplas_prova ON duplas(prova_id);
CREATE INDEX IF NOT EXISTS idx_regras_prova ON regras_bois(prova_id);
