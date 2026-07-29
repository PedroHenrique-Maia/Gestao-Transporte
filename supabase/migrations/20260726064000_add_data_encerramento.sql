-- Adiciona a coluna para gravar a data/hora exata em que a corrida foi encerrada
ALTER TABLE reservas ADD COLUMN IF NOT EXISTS data_encerramento TIMESTAMP;
