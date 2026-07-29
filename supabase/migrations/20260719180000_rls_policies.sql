-- -----------------------------------------------------------------------------
-- O QUE FAZ: Criação das funções auxiliares de verificação de papel (Role).
-- POR QUE: Facilita a escrita das políticas RLS mantendo-as performáticas e limpas.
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

-- -----------------------------------------------------------------------------
-- RLS: TABELA usuarios
-- -----------------------------------------------------------------------------
-- Todos podem ler o perfil básico de todo mundo (necessário para listar passageiros/motoristas)
CREATE POLICY "Leitura global de usuarios" 
ON public.usuarios FOR SELECT TO authenticated USING (true);

-- Apenas o próprio usuário pode se atualizar, OU um admin pode atualizar qualquer um
CREATE POLICY "Atualizacao de usuarios" 
ON public.usuarios FOR UPDATE TO authenticated 
USING (auth.uid() = id OR public.is_admin())
WITH CHECK (auth.uid() = id OR public.is_admin());

-- -----------------------------------------------------------------------------
-- RLS: TABELA pontos_embarque
-- -----------------------------------------------------------------------------
-- Todos podem ver as paradas
CREATE POLICY "Leitura de pontos de embarque" 
ON public.pontos_embarque FOR SELECT TO authenticated USING (true);

-- Apenas Admin pode criar/editar/deletar paradas
CREATE POLICY "Admin gerencia pontos_embarque (INSERT)" 
ON public.pontos_embarque FOR INSERT TO authenticated WITH CHECK (public.is_admin());

CREATE POLICY "Admin gerencia pontos_embarque (UPDATE)" 
ON public.pontos_embarque FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admin gerencia pontos_embarque (DELETE)" 
ON public.pontos_embarque FOR DELETE TO authenticated USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- RLS: TABELA reservas
-- -----------------------------------------------------------------------------
-- Leitura: O dono da reserva lê, o motorista da van alocada lê, e o admin lê tudo.
CREATE POLICY "Leitura de reservas" 
ON public.reservas FOR SELECT TO authenticated 
USING (
  passageiro_id = auth.uid() 
  OR public.is_admin()
  OR EXISTS (SELECT 1 FROM public.veiculos v WHERE v.id = reservas.veiculo_id AND v.motorista_id = auth.uid())
);

-- Inserção: O próprio passageiro cria sua reserva
CREATE POLICY "Passageiro cria reserva" 
ON public.reservas FOR INSERT TO authenticated 
WITH CHECK (passageiro_id = auth.uid());

-- Atualização: Passageiro pode cancelar a sua, Motorista/Admin pode alterar status de todas visíveis
CREATE POLICY "Atualizacao de reservas" 
ON public.reservas FOR UPDATE TO authenticated 
USING (
  passageiro_id = auth.uid() 
  OR public.is_admin()
  OR EXISTS (SELECT 1 FROM public.veiculos v WHERE v.id = reservas.veiculo_id AND v.motorista_id = auth.uid())
)
WITH CHECK (
  passageiro_id = auth.uid() 
  OR public.is_admin()
  OR EXISTS (SELECT 1 FROM public.veiculos v WHERE v.id = reservas.veiculo_id AND v.motorista_id = auth.uid())
);

-- -----------------------------------------------------------------------------
-- RLS: TABELA checkins_auditoria
-- -----------------------------------------------------------------------------
-- Leitura global para os envolvidos
CREATE POLICY "Leitura de checkins" 
ON public.checkins_auditoria FOR SELECT TO authenticated USING (true);

-- Motorista insere o checkin (ele tem que ser o motorista_id)
CREATE POLICY "Motorista insere checkin" 
ON public.checkins_auditoria FOR INSERT TO authenticated 
WITH CHECK (motorista_id = auth.uid());
