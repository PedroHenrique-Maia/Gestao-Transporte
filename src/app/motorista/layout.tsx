/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Layout mestre que envelopa todo o submódulo do Motorista (/motorista).
 * POR QUE: 
 * 1. Ele injeta o `MenuInferior` em todas as telas automaticamente, sem repetirmos código (DRY).
 * 2. Ele atua como um "Segurança de Borda" (Bouncer Pattern). Mesmo que as
 * políticas de banco (RLS) sejam blindadas, fazemos uma verificação de UX aqui:
 * se o cara logado NÃO for MOTORISTA, nós ejetamos ele para fora antes mesmo
 * de renderizar a tela.
 * -----------------------------------------------------------------------------
 */

import { redirect } from 'next/navigation'
import { criarClienteSupabaseServer } from '../../compartilhado/supabase/server'
import MenuInferior from './MenuInferior'
import styles from './motorista.module.css'

export default async function MotoristaLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await criarClienteSupabaseServer()
  
  // 1. Pegamos a sessão atual para saber quem é
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/entrar')
  }

  // 2. Verificamos na tabela `usuarios` se o perfil dele é MOTORISTA
  const { data: perfilData } = await supabase
    .from('usuarios')
    .select('perfil')
    .eq('id', user.id)
    .single()

  // Se não for motorista, bloqueia o acesso e manda de volta pro início
  if (perfilData?.perfil !== 'MOTORISTA') {
    redirect('/?erro=Acesso Negado: Apenas Motoristas podem acessar este painel.')
  }

  return (
    <div className={styles.layoutMobile}>
      <main className={styles.conteudoMobile}>
        {children}
      </main>
      {/* Barra de Navegação sempre fixa embaixo */}
      <MenuInferior />
    </div>
  )
}
