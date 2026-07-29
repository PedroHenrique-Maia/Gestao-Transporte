'use client'

/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Componente visual de navegação inferior (Menu Inferior).
 * POR QUE: Segue a ergonomia mobile para facilitar a navegação com uma mão só.
 * -----------------------------------------------------------------------------
 */

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import styles from './app.module.css'
import { sairSistema } from '../../modulos/autenticacao/actions'

export default function MenuInferior() {
  const pathname = usePathname()

  // Função para verificar se a rota está ativa
  const isAtivo = (caminho: string) => {
    return pathname === caminho ? styles.bottomLinkActive : ''
  }

  return (
    <nav className={styles.bottomBar}>
      <Link href="/app" className={`${styles.bottomLink} ${isAtivo('/app')}`}>
        <span style={{ fontSize: '1.5rem' }}>🗓️</span>
        Viagens
      </Link>
      
      <Link href="/app/solicitar" className={`${styles.bottomLink} ${isAtivo('/app/solicitar')}`}>
        <span style={{ fontSize: '1.5rem' }}>➕</span>
        Solicitar
      </Link>

      <form action={sairSistema} style={{ display: 'flex' }}>
        <button type="submit" className={styles.bottomLink} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
          <span style={{ fontSize: '1.5rem' }}>🚪</span>
          Sair
        </button>
      </form>
    </nav>
  )
}
