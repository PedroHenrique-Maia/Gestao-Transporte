/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: O Layout Mestre da rota /dashboard. Tudo que é colocado aqui envolve 
 * as páginas internas automaticamente (como uma moldura).
 * POR QUE: Centralizar o Menu Lateral (Sidebar) aqui evita que o código seja 
 * repetido em cada página. O Next.js é inteligente: ele só recarrega a 
 * parte do `{children}` quando o usuário navega, mantendo o menu intacto e rápido.
 * -----------------------------------------------------------------------------
 */

import MenuLateral from './MenuLateral'
import styles from './admin.module.css'
import { criarClienteSupabaseServer } from '../../compartilhado/supabase/server'
import { redirect } from 'next/navigation'

export default async function PainelLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await criarClienteSupabaseServer()
  
  // Barreira de Segurança (O porteiro de ferro do Admin)
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/entrar')

  const { data: usuario } = await supabase
    .from('usuarios')
    .select('perfil')
    .eq('id', user.id)
    .single()

  if (usuario?.perfil !== 'ADMIN') {
    // Se não for admin tentar acessar a URL /dashboard à força, nós o expulsamos.
    redirect(usuario?.perfil === 'MOTORISTA' ? '/motorista' : '/app')
  }

  return (
    <div className={styles.layout}>
        <MenuLateral />
      <main className={styles.mainContent}>
        {children}
      </main>
    </div>
  )
}
