-- -----------------------------------------------------------------------------
-- O QUE FAZ: Revoga a permissão de execução direta da função de gatilho.
-- POR QUE: Alerta de Segurança do Supabase. Funções no schema 'public' são
-- exportadas como APIs REST por padrão. Como essa função é um Trigger interno
-- do banco com privilégios elevados, impedimos que o front-end tente chamá-la.
-- -----------------------------------------------------------------------------

REVOKE EXECUTE ON FUNCTION public.validar_novo_usuario() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.validar_novo_usuario() FROM anon, authenticated;
