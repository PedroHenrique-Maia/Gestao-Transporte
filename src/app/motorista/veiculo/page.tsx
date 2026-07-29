/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Tela onde o motorista cadastra a van dele e quantos lugares tem.
 * POR QUE: Sem essa informação preenchida, o sistema (Cérebro Matemático) 
 * não sabe quantos professores colocar na rota. É o coração logístico (RF002).
 * -----------------------------------------------------------------------------
 */

import { criarClienteSupabaseServer } from '../../../compartilhado/supabase/server'
import { salvarVeiculo } from '../../../modulos/motorista/frota.actions'
import styles from '../motorista.module.css'

export default async function VeiculoPage({
  searchParams,
}: {
  searchParams: { erro?: string; sucesso?: string }
}) {
  const supabase = await criarClienteSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()

  // Buscamos se ele já tem um veículo cadastrado para preencher o formulário
  const { data: veiculo } = await supabase
    .from('veiculos')
    .select('placa, capacidade_assentos')
    .eq('motorista_id', user?.id)
    .single()

  return (
    <div>
      <h1 className={styles.title}>Meu Veículo</h1>
      <p style={{ color: '#4b5563', marginBottom: '1.5rem', lineHeight: '1.5' }}>
        Atualize os dados da sua Van/Carro. É essencial manter o número de assentos exato.
      </p>

      {searchParams.erro && (
        <div style={{ padding: '1rem', background: '#fee2e2', color: '#b91c1c', borderRadius: '8px', marginBottom: '1rem' }}>
          {searchParams.erro}
        </div>
      )}
      {searchParams.sucesso && (
        <div style={{ padding: '1rem', background: '#dcfce3', color: '#166534', borderRadius: '8px', marginBottom: '1rem' }}>
          {searchParams.sucesso}
        </div>
      )}

      <div className={styles.card}>
        <form action={salvarVeiculo} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label htmlFor="placa" style={{ fontWeight: 600, color: '#374151' }}>Placa do Veículo</label>
            <input 
              type="text" 
              id="placa" 
              name="placa" 
              className={styles.inputField} 
              defaultValue={veiculo?.placa || ''}
              placeholder="Ex: ABC-1234"
              required 
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label htmlFor="capacidade_assentos" style={{ fontWeight: 600, color: '#374151' }}>Quantidade de Assentos (Livres)</label>
            <input 
              type="number" 
              id="capacidade_assentos" 
              name="capacidade_assentos" 
              className={styles.inputField} 
              defaultValue={veiculo?.capacidade_assentos || ''}
              placeholder="Ex: 15"
              min="1"
              required 
            />
          </div>

          <button type="submit" className={styles.btnPrimary} style={{ marginTop: '1rem' }}>
            Salvar Veículo
          </button>
        </form>
      </div>
    </div>
  )
}
