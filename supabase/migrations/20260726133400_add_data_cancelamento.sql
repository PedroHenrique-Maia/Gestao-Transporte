-- Adiciona a coluna para rastrear exatamente quando o cancelamento ocorreu
ALTER TABLE public.reservas
ADD COLUMN data_cancelamento TIMESTAMP WITH TIME ZONE;
