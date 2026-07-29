-- Adiciona colunas para armazenar a última localização enviada pelo veículo
ALTER TABLE veiculos ADD COLUMN IF NOT EXISTS ultima_lat NUMERIC;
ALTER TABLE veiculos ADD COLUMN IF NOT EXISTS ultima_lng NUMERIC;
ALTER TABLE veiculos ADD COLUMN IF NOT EXISTS ultima_atualizacao TIMESTAMP;

-- Habilita o envio de eventos (UPDATE, INSERT, DELETE) em tempo real via WebSockets para a tabela 'veiculos'
ALTER PUBLICATION supabase_realtime ADD TABLE veiculos;
