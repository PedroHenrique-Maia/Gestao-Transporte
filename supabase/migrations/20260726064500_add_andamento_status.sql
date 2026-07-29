-- Adiciona o status ANDAMENTO ao ENUM status_reserva (substituindo o antigo CONCLUIDA na nossa lógica)
ALTER TYPE status_reserva ADD VALUE IF NOT EXISTS 'ANDAMENTO';
