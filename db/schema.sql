-- DrenaPrev SSA — piloto Calçada.
-- O seed (npx tsx db/seed.ts) aplica este arquivo, apaga e recarrega a demo.

CREATE TABLE IF NOT EXISTS ponto (
  id integer PRIMARY KEY,
  nome text NOT NULL,
  rua text NOT NULL,
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  historico text NOT NULL CHECK (historico IN ('sem', 'eventual', 'recorrente', 'cronico')),
  ponto_baixo boolean NOT NULL DEFAULT false,
  ultima_limpeza timestamptz NOT NULL,
  reparo_estrutural boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS cenario (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  chuva_mm_24h double precision NOT NULL,
  mare_alta boolean NOT NULL DEFAULT false,
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS rota (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cenario_id integer REFERENCES cenario (id) ON DELETE SET NULL,
  equipe integer NOT NULL,
  criada_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS rota_item (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  rota_id integer NOT NULL REFERENCES rota (id) ON DELETE CASCADE,
  ponto_id integer NOT NULL REFERENCES ponto (id),
  ordem integer NOT NULL,
  nota double precision NOT NULL
);

CREATE TABLE IF NOT EXISTS relato (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  protocolo text NOT NULL UNIQUE,
  tipo text NOT NULL CHECK (tipo IN ('boca', 'rua')),
  ponto_id integer REFERENCES ponto (id),
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  condicao text CHECK (
    condicao IS NULL OR condicao IN ('areia_entulho', 'lixo', 'obstrucao_total', 'grade_quebrada')
  ),
  nivel_agua text CHECK (nivel_agua IS NULL OR nivel_agua IN ('baixo', 'medio', 'alto')),
  status text NOT NULL DEFAULT 'valido' CHECK (status IN ('valido', 'invalidado')),
  dispositivo text,
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS relato_ponto_idx ON relato (ponto_id);
CREATE INDEX IF NOT EXISTS relato_criado_idx ON relato (criado_em);
CREATE INDEX IF NOT EXISTS relato_dispositivo_idx ON relato (dispositivo, ponto_id, criado_em);

CREATE TABLE IF NOT EXISTS foto (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  relato_id integer REFERENCES relato (id) ON DELETE CASCADE,
  rota_item_id integer REFERENCES rota_item (id) ON DELETE SET NULL,
  mime text NOT NULL,
  dados bytea NOT NULL,
  momento text NOT NULL CHECK (momento IN ('antes', 'depois')),
  aprovada boolean NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS foto_relato_idx ON foto (relato_id);
