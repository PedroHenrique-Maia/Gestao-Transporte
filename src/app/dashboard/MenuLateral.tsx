'use client'

/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Componente Cliente que renderiza o Menu Lateral Retrátil (Hamburger Menu).
 * POR QUE: Como este menu precisa de "Estado" (aberto/fechado) e interage com os
 * toques do usuário na tela (onClick), ele OBRIGATORIAMENTE precisa da diretiva 
 * 'use client' no topo. No Next.js 15, separamos o que é interação (Cliente) 
 * do que é processamento pesado (Servidor) para otimizar o tempo de carregamento.
 * -----------------------------------------------------------------------------
 */

import { useState } from 'react'
import Link from 'next/link'
import styles from './admin.module.css'
import { sairSistema } from '../../modulos/autenticacao/actions'

export default function MenuLateral() {
  const [isOpen, setIsOpen] = useState(false)

  const toggleMenuLateral = () => setIsOpen(!isOpen)
  const closeMenuLateral = () => setIsOpen(false)

  return (
    <>
      {/* Botão Hamburger Flutuante (Mobile) */}
      <button className={styles.hamburger} onClick={toggleMenuLateral} aria-label="Menu">
        <div className={styles.hamburgerLine} style={{ transform: isOpen ? 'rotate(45deg) translate(5px, 5px)' : 'none' }}></div>
        <div className={styles.hamburgerLine} style={{ opacity: isOpen ? 0 : 1 }}></div>
        <div className={styles.hamburgerLine} style={{ transform: isOpen ? 'rotate(-45deg) translate(5px, -4px)' : 'none' }}></div>
      </button>

      {/* Overlay escuro ao abrir menu no mobile */}
      <div 
        className={`${styles.overlay} ${isOpen ? styles.overlayOpen : ''}`} 
        onClick={closeMenuLateral}
      />

      {/* Menu Lateral */}
      <aside className={`${styles.sidebar} ${isOpen ? styles.sidebarOpen : ''}`}>
        <div className={styles.sidebarHeader}>
          GTEP Admin
        </div>
        
        <nav>
          <Link href="/dashboard" className={styles.navLink} onClick={closeMenuLateral}>
            Visão Geral
          </Link>
          <Link href="/dashboard/grade_horarios" className={styles.navLink} onClick={closeMenuLateral}>
            Grade de Horários
          </Link>
          <Link href="/dashboard/embarque" className={styles.navLink} onClick={closeMenuLateral}>
            Locais de Embarque
          </Link>
          <Link href="/dashboard/usuarios" className={styles.navLink} onClick={closeMenuLateral}>
            Gestão de Usuários
          </Link>
          <Link href="/dashboard/aprovacoes" className={styles.navLink} onClick={closeMenuLateral}>
            Aprovações
          </Link>
        </nav>

        <form action={sairSistema} style={{ marginTop: 'auto' }}>
          <button type="submit" className={styles.logoutButton}>
            Encerrar Sessão
          </button>
        </form>
      </aside>
    </>
  )
}
