-- Adiciona o novo status RESERVADA ao ENUM status_reserva
ALTER TYPE status_reserva ADD VALUE IF NOT EXISTS 'RESERVADA';
