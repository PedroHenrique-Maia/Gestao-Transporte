import { criarClienteSupabaseServer } from '../../../compartilhado/supabase/server'
import styles from './usuarios.module.css'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { criarUsuario, deletarPessoa } from '../../../modulos/admin/usuarios.actions'
import FormCriarUsuario from './FormCriarUsuario'

/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Página de Gestão de Usuários (Centralizada).
 * POR QUE: Remove a necessidade de auto-cadastro. O Administrador cadastra
 * todo mundo e já define a senha inicial para uso.
 * -----------------------------------------------------------------------------
 */
export default async function GestaoUsuarios({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; sucesso?: string }>
}) {
  const resolvedParams = await searchParams
  const supabase = await criarClienteSupabaseServer()
  
  // Validar se o usuário atual é ADMIN
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/entrar')
  
  const { data: currentUserData } = await supabase
    .from('usuarios')
    .select('perfil')
    .eq('id', user.id)
    .single()
    
  if (currentUserData?.perfil !== 'ADMIN') {
    redirect('/dashboard')
  }

  // Buscar todos os usuários já registrados
  const { data: usuarios, error: errUsr } = await supabase
    .from('usuarios')
    .select('id, codigo, nome, email, perfil, validade_acesso')
    .order('codigo', { ascending: false })

  if (errUsr) {
    console.error("Erro ao buscar dados:", errUsr)
    return <div>Erro ao carregar os dados.</div>
  }

  // Buscar grades para o formulário de cadastro
  const { data: grades } = await supabase
    .from('grade_horarios')
    .select('id, horario_saida, direcao, origem:pontos_embarque!grade_horarios_ponto_origem_id_fkey(nome), destino:pontos_embarque!grade_horarios_ponto_destino_id_fkey(nome)')
    .order('horario_saida', { ascending: true })

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1>Gestão de Pessoas</h1>
        <p>Cadastre novos usuários com uma senha inicial ou revogue acessos.</p>
      </header>

      {resolvedParams.erro && (
        <div style={{ backgroundColor: '#fee2e2', color: '#b91c1c', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', fontWeight: 600 }}>
          {resolvedParams.erro}
        </div>
      )}

      {resolvedParams.sucesso && (
        <div style={{ backgroundColor: '#dcfce3', color: '#166534', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', fontWeight: 600 }}>
          {resolvedParams.sucesso}
        </div>
      )}

      <div className={styles.tableWrapper} style={{ marginBottom: '2rem', padding: '1.5rem' }}>
        <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem', color: '#1f2937' }}>Criar Nova Conta</h2>
        <FormCriarUsuario grades={grades || []} />
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Cód.</th>
              <th>Nome Completo</th>
              <th>E-mail</th>
              <th>Perfil</th>
              <th>Acesso até</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {usuarios && usuarios.length > 0 ? (
              usuarios.map((usr) => (
                <tr key={usr.email}>
                  <td>#{usr.codigo}</td>
                  <td style={{ fontWeight: 600 }}>{usr.nome}</td>
                  <td>{usr.email}</td>
                  <td>
                    <span className={`${styles.badge} ${usr.perfil === 'ADMIN' ? styles.badgeAdmin : usr.perfil === 'MOTORISTA' ? styles.badgeMotorista : styles.badgePassageiro}`}>
                      {usr.perfil === 'PASSAGEIRO' ? 'PROFESSOR (Legado)' : usr.perfil}
                    </span>
                  </td>
                  <td>{usr.validade_acesso ? new Date(usr.validade_acesso).toLocaleDateString('pt-BR') : 'Ilimitado'}</td>
                  <td>
                    <div className={styles.actions} style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-start' }}>
                      <Link href={`/dashboard/usuarios/editar/${usr.id}`} style={{ padding: '0.4rem 0.8rem', backgroundColor: '#3b82f6', color: 'white', borderRadius: '4px', textDecoration: 'none', fontSize: '0.85rem', fontWeight: 600 }}>
                        Editar
                      </Link>
                      <form action={deletarPessoa}>
                        <input type="hidden" name="email" value={usr.email} />
                        <button type="submit" className={`${styles.btnAction} ${styles.btnDelete}`} title="Revogar e Apagar Conta">Excluir</button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '2rem' }}>
                  Nenhum usuário encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
