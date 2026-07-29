CREATE TABLE IF NOT EXISTS public.notificacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
  mensagem text NOT NULL,
  lida boolean NOT NULL DEFAULT false,
  criado_em timestamp with time zone DEFAULT now()
);

-- RLS
ALTER TABLE public.notificacoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários podem ver suas próprias notificações"
ON public.notificacoes FOR SELECT
USING (auth.uid() = usuario_id);

CREATE POLICY "Usuários podem atualizar o status lida de suas notificações"
ON public.notificacoes FOR UPDATE
USING (auth.uid() = usuario_id)
WITH CHECK (auth.uid() = usuario_id);

-- Ativar o megafone (Supabase Realtime) para a tabela de notificações
ALTER PUBLICATION supabase_realtime ADD TABLE notificacoes;
