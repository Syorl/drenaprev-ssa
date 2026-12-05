-- Fechamento do ponto (POST /api/execucoes).
-- A foto do "depois" não nasce de um relato de cidadão: relato_id fica nulo
-- e o ponto entra em ponto_id. Rodar depois de db/schema.sql.
-- Idempotente: a rota também aplica estes comandos na primeira gravação.

ALTER TABLE foto ADD COLUMN IF NOT EXISTS ponto_id integer REFERENCES ponto (id);
ALTER TABLE foto ADD COLUMN IF NOT EXISTS justificativa text;
CREATE INDEX IF NOT EXISTS foto_ponto_idx ON foto (ponto_id);
