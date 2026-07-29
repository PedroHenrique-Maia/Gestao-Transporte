'use client'

/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Componente visual de navegação inferior (Menu Inferior).
 * POR QUE: A interface Sidebar é imprópria para Motoristas em trânsito. A arquitetura 
 * "Mobile-First" exige um Menu Inferior (Bottom Bar) com alvos de toque maiores, pois
 * botões na base da tela são ergonomicamente superiores para se tocar com uma mão só.
 * Usamos 'use client' porque precisamos ler a rota atual (usePathname) para
 * pintar de verde o ícone ativo.
 * -----------------------------------------------------------------------------
 */

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import styles from './motorista.module.css'
import { sairSistema } from '../../modulos/autenticacao/actions'

export default function MenuInferior() {
  const pathname = usePathname()

  // Função didática para decidir se o link está ativo (retorna classe verde se sim)
  const isAtivo = (caminho: string) => {
    return pathname === caminho ? styles.bottomLinkActive : ''
  }

  return (
    <nav className={styles.bottomBar}>
      <Link href="/motorista" className={`${styles.bottomLink} ${isAtivo('/motorista')}`}>
        <span style={{ fontSize: '1.5rem' }}>🚗</span>
        Rotas
      </Link>
      
      <Link href="/motorista/veiculo" className={`${styles.bottomLink} ${isAtivo('/motorista/veiculo')}`}>
        <span style={{ fontSize: '1.5rem' }}>⚙️</span>
        Veículo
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
