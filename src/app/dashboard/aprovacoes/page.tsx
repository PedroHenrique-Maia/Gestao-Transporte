/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Página de aprovação das Reservas Ad-Hoc.
 * POR QUE: Atende ao requisito (RF011) onde professores solicitam vagas avulsas.
 * Apenas o Administrador pode aprovar ou rejeitar.
 * -----------------------------------------------------------------------------
 */

import { criarClienteSupabaseServer } from '../../../compartilhado/supabase/server'
import { aprovarAdHoc, recusarAdHoc } from '../../../modulos/admin/aprovacoes.actions'
import styles from '../admin.module.css'

export default async function SolicitacoesAdHocPage({
  searchParams,
}: {
  searchParams: { erro?: string; sucesso?: string }
}) {
  const supabase = await criarClienteSupabaseServer()
  
  // Busca apenas as reservas com status PENDENTE (Ad-Hoc aguardando aprovação)
  const { data: solicitacoes, error } = await supabase
    .from('reservas')
    .select(`
      id,
      data_viagem,
      observacao_passageiro,
      passageiro:usuarios!reservas_passageiro_id_fkey(nome, email),
      ponto:pontos_embarque!reservas_ponto_embarque_id_fkey(nome),
      grade_horarios(horario_saida, direcao)
    `)
    .eq('status', 'PENDENTE')
    .order('data_viagem', { ascending: true })

  return (
    <div>
      <h1 className={styles.pageTitle}>Aprovações</h1>

      {searchParams.erro && (
        <div style={{ padding: '1rem', background: '#fee2e2', color: '#991b1b', borderRadius: '8px', marginBottom: '1rem' }}>
          {searchParams.erro}
        </div>
      )}
      {searchParams.sucesso && (
        <div style={{ padding: '1rem', background: '#dcfce3', color: '#166534', borderRadius: '8px', marginBottom: '1rem' }}>
          {searchParams.sucesso}
        </div>
      )}

      <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>Solicitações Pendentes</h2>
      
      {error && <p style={{ color: 'red' }}>Erro ao carregar solicitações: {error.message}</p>}

      <div className={styles.cardList}>
        {!solicitacoes || solicitacoes.length === 0 ? (
          <p style={{ color: '#6b7280' }}>Nenhuma solicitação pendente no momento.</p>
        ) : (
          solicitacoes.map((item: any) => (
            <div key={item.id} className={styles.card} style={{ flexWrap: 'wrap', gap: '1rem' }}>
              <div className={styles.cardInfo} style={{ flex: 1 }}>
                <strong>{item.passageiro?.nome} ({item.passageiro?.email})</strong>
                <span>Data Solicitada: {item.data_viagem}</span>
                <span>Ponto: {item.ponto?.nome}</span>
                {item.observacao_passageiro && (
                  <span style={{ fontStyle: 'italic', color: '#000', marginTop: '0.5rem' }}>
                    Motivo: "{item.observacao_passageiro}"
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <form action={recusarAdHoc}>
                  <input type="hidden" name="id" value={item.id} />
                  <button type="submit" className={styles.deleteBtn}>Recusar</button>
                </form>
                <form action={aprovarAdHoc}>
                  <input type="hidden" name="id" value={item.id} />
                  <button type="submit" className={styles.primaryBtn} style={{ height: '36px', padding: '0.5rem 1rem' }}>
                    Aprovar
                  </button>
                </form>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
