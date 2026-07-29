-- -----------------------------------------------------------------------------
-- O QUE FAZ: Altera a função is_admin() para SECURITY INVOKER
-- POR QUE: Alerta do Supabase. Como a tabela usuarios tem leitura pública para 
-- logados, a função não precisa de superpoderes (SECURITY DEFINER) para ler.
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.usuarios 
    WHERE id = auth.uid() AND perfil = 'ADMIN'
  );
END;
$$ LANGUAGE plpgsql SECURITY INVOKER;
