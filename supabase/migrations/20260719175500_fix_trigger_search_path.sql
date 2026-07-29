-- -----------------------------------------------------------------------------
-- O QUE FAZ: Corrige o aviso de segurança do Supabase (Role mutable search_path)
-- POR QUE: Funções criadas com SECURITY DEFINER devem ter o search_path fixado 
-- para evitar ataques de injeção de schema (escalonamento de privilégios).
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.validar_novo_usuario()
RETURNS trigger AS $$
DECLARE
  v_autorizacao public.autorizacoes%ROWTYPE;
BEGIN
  SELECT * INTO v_autorizacao FROM public.autorizacoes WHERE email = new.email;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Acesso Negado: E-mail % não foi autorizado pelo Administrador do GTEP.', new.email;
  END IF;

  INSERT INTO public.usuarios (id, nome, email, perfil)
  VALUES (new.id, v_autorizacao.nome, new.email, v_autorizacao.perfil);

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
