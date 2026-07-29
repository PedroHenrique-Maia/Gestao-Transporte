-- Adiciona o novo status ENCERRADA ao ENUM status_reserva
ALTER TYPE status_reserva ADD VALUE IF NOT EXISTS 'ENCERRADA';
