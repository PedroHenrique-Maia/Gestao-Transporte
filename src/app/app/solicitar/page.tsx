/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Tela de Solicitação de Viagem Ad-Hoc (Fora da grade padrão).
 * POR QUE: Se o professor precisar ir num dia/horário que não é o dele, ele
 * preenche este form. O mapa interativo (Leaflet) facilita a escolha do Ponto.
 * -----------------------------------------------------------------------------
 */

import { criarClienteSupabaseServer } from '../../../compartilhado/supabase/server'
import styles from '../app.module.css'
import { solicitarVagaAdHoc } from '../../../modulos/passageiro/solicitacoes.actions'
import CarregadorDeMapa from './CarregadorDeMapa'

// O carregamento do mapa sem SSR (Leaflet) foi movido para o CarregadorDeMapa.tsx
// para contornar a regra do Next.js 15 de que Server Components não podem ter ssr: false.

export default async function SolicitarViagemPage({
  searchParams,
}: {
  searchParams: { erro?: string; sucesso?: string }
}) {
  const supabase = await criarClienteSupabaseServer()
  
  // Limita o calendário para no mínimo amanhã
  const amanhaObj = new Date()
  amanhaObj.setDate(amanhaObj.getDate() + 1)
  const amanha = amanhaObj.toISOString().split('T')[0]
  
  // Puxa todos os pontos cadastrados pelo Admin para desenhar no mapa
  const { data: pontos } = await supabase
    .from('pontos_embarque')
    .select('*')

  const { data: grade } = await supabase
    .from('grade_horarios')
    .select(`
      id,
      horario_saida,
      direcao,
      ponto_origem_id,
      destino:pontos_embarque!grade_horarios_ponto_destino_id_fkey(nome)
    `)

  return (
    <div>
      <h1 className={styles.title}>Solicitar Viagem Extra</h1>
      <p className={styles.subtitle}>Precisa ir fora da sua grade padrão? Solicite uma vaga avulsa abaixo.</p>

      {searchParams.erro && (
        <div style={{ padding: '1rem', background: '#fee2e2', color: '#b91c1c', borderRadius: '8px', marginBottom: '1rem' }}>
          {searchParams.erro}
        </div>
      )}

      <form action={solicitarVagaAdHoc} className={styles.card} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        
        <div>
          <label className={styles.label}>1. Selecione o Local de Embarque</label>
          {/* O componente MapaSelecao vai injetar um <input type="hidden" name="ponto_embarque_id"> */}
          <CarregadorDeMapa pontos={pontos || []} grade={grade || []} />
        </div>

        <div>
          <label htmlFor="data_viagem" className={styles.label}>2. Data da Viagem</label>
          <input 
            type="date" 
            id="data_viagem" 
            name="data_viagem" 
            className={styles.inputField}
            required
            min={amanha} // Impede data do mesmo dia ou passado
          />
        </div>

        <div>
          <label htmlFor="observacao" className={styles.label}>3. Observação Adicional (Opcional)</label>
          <input 
            type="text" 
            id="observacao" 
            name="observacao" 
            className={styles.inputField}
            placeholder="Ex: Vou com malas, preciso de espaço."
          />
          <small style={{ color: '#6b7280', fontSize: '0.8rem', display: 'block', marginTop: '0.25rem' }}>
            Essa observação aparecerá no tablet do Motorista.
          </small>
        </div>

        <button type="submit" className={styles.btnPrimary} style={{ marginTop: '0.5rem' }}>
          Enviar Solicitação
        </button>
      </form>
    </div>
  )
}
