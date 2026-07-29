-- -----------------------------------------------------------------------------
-- O QUE FAZ: Adiciona a restrição de search_path na função is_admin()
-- POR QUE: O Linter do Supabase exige que TODAS as funções de banco (mesmo 
-- SECURITY INVOKER) tenham o schema blindado contra SQL Injection via search_path.
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.usuarios 
    WHERE id = auth.uid() AND perfil = 'ADMIN'
  );
END;
$$ LANGUAGE plpgsql SECURITY INVOKER SET search_path = public;
