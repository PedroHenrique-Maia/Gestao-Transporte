-- Adiciona o novo status CONCLUIDA ao ENUM status_reserva
ALTER TYPE status_reserva ADD VALUE IF NOT EXISTS 'CONCLUIDA';
