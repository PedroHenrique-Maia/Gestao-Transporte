import { loginComEmail } from '../../modulos/autenticacao/actions'
import Link from 'next/link'
import styles from './entrar.module.css'

/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Tela principal de Login/Autenticação da aplicação.
 * POR QUE: Interface visual unificada para Motoristas, Administradores e Professores.
 * Construída como Server Component (SSR nativo do Next 15).
 * -----------------------------------------------------------------------------
 */
export default function TelaEntrar() {
  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.logoBadge}>GTEP</div>
          <h1 className={styles.titulo}>Painel de Transporte</h1>
          <p className={styles.subtitulo}>Acesso restrito para colaboradores</p>
        </div>

        {/* Formulário de E-mail (Conectado à Server Action) */}
        <form action={loginComEmail} className={styles.form}>
          <div className={styles.grupo}>
            <label htmlFor="email" className={styles.label}>E-mail Institucional</label>
            <input 
              type="email" 
              id="email" 
              name="email" 
              required 
              className={styles.input} 
              placeholder="seu.nome@puc-rio.br" 
            />
          </div>
          
          <div className={styles.grupo}>
            <label htmlFor="senha" className={styles.label}>Senha</label>
            <input 
              type="password" 
              id="senha" 
              name="senha" 
              required 
              className={styles.input} 
              placeholder="••••••••" 
            />
          </div>

          <button type="submit" className={styles.botaoPrimario}>
            Entrar no Sistema
          </button>
        </form>


      </div>
    </div>
  )
}
