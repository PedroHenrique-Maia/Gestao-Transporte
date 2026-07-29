-- Adiciona a coluna contexto para agrupar histórico de chat das viagens
ALTER TABLE public.notificacoes ADD COLUMN IF NOT EXISTS contexto text;

-- Adiciona a coluna remetente_id para suportar regras de visibilidade no histórico
ALTER TABLE public.notificacoes ADD COLUMN IF NOT EXISTS remetente_id uuid REFERENCES public.usuarios(id) ON DELETE SET NULL;

-- Atualizar as policies para garantir que não quebre (embora elas já cubram a tabela inteira)
-- Não há necessidade de alterar RLS, pois o contexto é lido apenas por quem recebeu a notificação ou pelo sistema interno (admin).
