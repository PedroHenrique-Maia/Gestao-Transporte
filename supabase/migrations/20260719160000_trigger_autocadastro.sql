-- -----------------------------------------------------------------------------
-- O QUE FAZ: Cria a tabela "autorizacoes" (Whitelist) e o Gatilho (Trigger) de convite.
-- POR QUE: Como a tabela "usuarios" exige um ID que vem do Supabase Auth (Chave Estrangeira),
-- o Admin não pode inserir o usuário direto lá antes dele existir. 
-- Solução: O Admin insere o email na Lista VIP (autorizacoes). Quando a pessoa fizer
-- login no Google, o Banco de Dados valida, aceita e copia ela para a tabela "usuarios".
-- -----------------------------------------------------------------------------

CREATE TABLE public.autorizacoes (
  email text PRIMARY KEY,
  nome text NOT NULL,
  perfil tipo_perfil NOT NULL DEFAULT 'PASSAGEIRO'
);

-- Ativa Segurança na tabela de autorizações (Só o Admin pode mexer)
ALTER TABLE public.autorizacoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Apenas admin gerencia autorizacoes" 
ON public.autorizacoes
FOR ALL 
TO authenticated 
USING (
  EXISTS (
    SELECT 1 FROM public.usuarios 
    WHERE usuarios.id = (select auth.uid()) 
    AND usuarios.perfil = 'ADMIN'
  )
);

-- -----------------------------------------------------------------------------
-- FUNÇÃO DO GATILHO (O Cérebro de Autenticação)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.validar_novo_usuario()
RETURNS trigger AS $$
DECLARE
  v_autorizacao public.autorizacoes%ROWTYPE;
BEGIN
  -- Tenta buscar o email na Lista VIP
  SELECT * INTO v_autorizacao FROM public.autorizacoes WHERE email = new.email;
  
  IF NOT FOUND THEN
    -- Se não estiver na lista, BARRA O CADASTRO com um erro feio pro front-end.
    RAISE EXCEPTION 'Acesso Negado: E-mail % não foi autorizado pelo Administrador do GTEP.', new.email;
  END IF;

  -- Se achou, cria o perfil na tabela oficial de usuários
  INSERT INTO public.usuarios (id, nome, email, perfil)
  VALUES (new.id, v_autorizacao.nome, new.email, v_autorizacao.perfil);

  -- (Opcional) Poderíamos deletar a autorização aqui: DELETE FROM public.autorizacoes WHERE email = new.email;
  -- Mas manter serve como histórico.

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- -----------------------------------------------------------------------------
-- ASSOCIAÇÃO DO GATILHO À TABELA DO SUPABASE
-- -----------------------------------------------------------------------------
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.validar_novo_usuario();

-- Revoga a capacidade de qualquer usuário comum ou anônimo chamar essa função via API (PostgREST)
REVOKE EXECUTE ON FUNCTION public.validar_novo_usuario() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.validar_novo_usuario() FROM anon, authenticated;
