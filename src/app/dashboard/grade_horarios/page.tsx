/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Página para gestão dos horários de viagens (Grade).
 * POR QUE: O sistema não adivinha a hora que a van sai. O Admin precisa 
 * criar a malha logística (Ex: Saída Gávea 18:00 -> Metrô, Direção IDA).
 * -----------------------------------------------------------------------------
 */

import { criarClienteSupabaseServer } from '../../../compartilhado/supabase/server'
import { criarGradeHorario, deletarGradeHorario } from '../../../modulos/admin/malha_logistica.actions'
import styles from '../admin.module.css'

export default async function GradeHorariosPage({
  searchParams,
}: {
  searchParams: { erro?: string; sucesso?: string }
}) {
  const supabase = await criarClienteSupabaseServer()
  
  // Busca os pontos de embarque para o <select>
  const { data: pontos } = await supabase
    .from('pontos_embarque')
    .select('*')
    .order('nome', { ascending: true })

  // Busca a grade atual com JOIN para os nomes dos pontos
  const { data: grade, error } = await supabase
    .from('grade_horarios')
    .select(`
      id,
      horario_saida,
      direcao,
      origem:pontos_embarque!grade_horarios_ponto_origem_id_fkey(nome),
      destino:pontos_embarque!grade_horarios_ponto_destino_id_fkey(nome)
    `)
    .order('horario_saida', { ascending: true })

  // Opções para Horas (00 a 23)
  const hourOptions = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
  // Opções para Minutos (00, 05, 10, ..., 55)
  const minuteOptions = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'))

  return (
    <div>
      <h1 className={styles.pageTitle}>Grade de Horários</h1>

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

      {/* Formulário Minimalista */}
      <div className={styles.formContainer}>
        <form action={criarGradeHorario} className={styles.inputGroup} style={{ flexWrap: 'wrap' }}>
          
          <div style={{ flex: '1 1 200px', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label htmlFor="ponto_origem_id" style={{ fontWeight: 600, fontSize: '0.9rem' }}>Ponto Origem</label>
            <select id="ponto_origem_id" name="ponto_origem_id" className={styles.inputField} required>
              <option value="">Selecione...</option>
              {pontos?.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </div>

          <div style={{ flex: '1 1 200px', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label htmlFor="ponto_destino_id" style={{ fontWeight: 600, fontSize: '0.9rem' }}>Ponto Destino</label>
            <select id="ponto_destino_id" name="ponto_destino_id" className={styles.inputField} required>
              <option value="">Selecione...</option>
              {pontos?.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </div>

          <div style={{ flex: '1 1 120px', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={{ fontWeight: 600, fontSize: '0.9rem' }}>Horário</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <select name="hora" className={styles.inputField} style={{ flex: 1 }} required defaultValue="17">
                <option value="" disabled>HH</option>
                {hourOptions.map(h => <option key={h} value={h}>{h}</option>)}
              </select>
              <select name="minuto" className={styles.inputField} style={{ flex: 1 }} required defaultValue="00">
                <option value="" disabled>MM</option>
                {minuteOptions.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>

          <div style={{ flex: '1 1 120px', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label htmlFor="direcao" style={{ fontWeight: 600, fontSize: '0.9rem' }}>Direção</label>
            <select id="direcao" name="direcao" className={styles.inputField} required>
              <option value="IDA">IDA</option>
              <option value="VOLTA">VOLTA</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button type="submit" className={styles.primaryBtn} style={{ marginTop: 'auto' }}>
              Salvar
            </button>
          </div>
        </form>
      </div>

      <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>Horários Cadastrados</h2>
      
      {error && <p style={{ color: 'red' }}>Erro ao carregar grade: {error.message}</p>}

      <div className={styles.cardList}>
        {!grade || grade.length === 0 ? (
          <p style={{ color: '#6b7280' }}>A grade está vazia.</p>
        ) : (
          grade.map((item: any) => (
            <div key={item.id} className={styles.card}>
              <div className={styles.cardInfo}>
                <strong>{item.horario_saida.substring(0,5)} - {item.direcao}</strong>
                <span>De: {item.origem?.nome} ➔ Para: {item.destino?.nome}</span>
              </div>
              <form action={deletarGradeHorario}>
                <input type="hidden" name="id" value={item.id} />
                <button type="submit" className={styles.deleteBtn}>Excluir</button>
              </form>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
