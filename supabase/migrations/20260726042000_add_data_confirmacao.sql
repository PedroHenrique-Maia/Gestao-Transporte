-- Adicionar data_confirmacao para permitir ordenação FIFO e Alocação Inteligente
ALTER TABLE public.reservas 
ADD COLUMN IF NOT EXISTS data_confirmacao timestamp,
ADD COLUMN IF NOT EXISTS veiculo_id uuid REFERENCES public.veiculos(id);
