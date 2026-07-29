import { redirect } from 'next/navigation'
import { criarClienteSupabaseServer } from '../../compartilhado/supabase/server'
import MenuInferior from './MenuInferior'
import styles from './app.module.css'

/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Layout mestre para o aplicativo do passageiro (Professor/Temporário).
 * POR QUE: Protege a rota garantindo que apenas usuários com perfis autorizados
 * acessem. Além disso, injeta o MenuInferior para navegação mobile.
 * -----------------------------------------------------------------------------
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await criarClienteSupabaseServer()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/entrar')
  }

  // Verifica o perfil na tabela usuarios
  const { data: perfilData } = await supabase
    .from('usuarios')
    .select('perfil')
    .eq('id', user.id)
    .single()

  const perfisAutorizados = ['PROFESSOR', 'TEMPORARIO', 'PASSAGEIRO']

  if (!perfilData || !perfisAutorizados.includes(perfilData.perfil)) {
    redirect('/?erro=Acesso Negado: Apenas professores e passageiros podem acessar esta área.')
  }

  return (
    <div className={styles.layoutMobile}>
      <main className={styles.conteudoMobile}>
        {children}
      </main>
      <MenuInferior />
    </div>
  )
}
