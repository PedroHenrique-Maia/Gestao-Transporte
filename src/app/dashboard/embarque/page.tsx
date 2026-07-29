/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Página de Gestão dos Pontos de Embarque. Permite cadastrar e excluir locais.
 * POR QUE: Em vez do Administrador procurar as coordenadas de GPS manualmente, ele 
 * digita o endereço, e o nosso Next.js envia uma requisição silenciosa ao Nominatim (Geocoding) 
 * que converte o texto em Latitude/Longitude reais, totalmente de graça e sem Google Maps.
 * Essa é uma sacada genial de engenharia para reduzir custos e atritos na operação.
 * -----------------------------------------------------------------------------
 */

import { criarClienteSupabaseServer } from '../../../compartilhado/supabase/server'
import { criarPontoEmbarque, deletarPontoEmbarque } from '../../../modulos/admin/malha_logistica.actions'
import styles from '../admin.module.css'

export default async function PontosEmbarquePage({
  searchParams,
}: {
  searchParams: { erro?: string; sucesso?: string }
}) {
  const supabase = await criarClienteSupabaseServer()
  
  // Busca os pontos atuais
  const { data: pontos, error } = await supabase
    .from('pontos_embarque')
    .select('*')
    .order('nome', { ascending: true })

  return (
    <div>
      <h1 className={styles.pageTitle}>Pontos de Embarque (Mapas)</h1>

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

      {/* Formulário Inline de Inserção com Geocoding Oculto */}
      <div className={styles.formContainer}>
        <form action={criarPontoEmbarque} className={styles.inputGroup}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label htmlFor="nome" style={{ fontWeight: 600, fontSize: '0.9rem' }}>Apelido do Local</label>
            <input 
              type="text" 
              id="nome" 
              name="nome" 
              className={styles.inputField} 
              placeholder="Ex: PUC-Rio (Gávea)"
              required 
            />
          </div>
          
          <div style={{ flex: 2, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label htmlFor="endereco" style={{ fontWeight: 600, fontSize: '0.9rem' }}>Endereço Completo (Para busca de GPS)</label>
            <input 
              type="text" 
              id="endereco" 
              name="endereco" 
              className={styles.inputField}
              placeholder="Ex: Marquês de São Vicente, 225, Gávea, Rio de Janeiro"
              required 
            />
          </div>

          <button type="submit" className={styles.primaryBtn}>
            Geolocalizar & Salvar
          </button>
        </form>
      </div>

      <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>Locais Ativos</h2>
      
      {error && (
        <p style={{ color: 'red' }}>Erro ao carregar lista: {error.message}</p>
      )}

      <div className={styles.cardList}>
        {!pontos || pontos.length === 0 ? (
          <p style={{ color: '#6b7280' }}>Nenhum ponto de embarque criado.</p>
        ) : (
          pontos.map((ponto) => (
            <div key={ponto.id} className={styles.card}>
              <div className={styles.cardInfo}>
                <strong>{ponto.nome}</strong>
                <span style={{ fontSize: '0.85rem' }}>
                  📍 Lat: {ponto.latitude} | Lng: {ponto.longitude}
                </span>
              </div>
              <form action={deletarPontoEmbarque}>
                <input type="hidden" name="id" value={ponto.id} />
                <button type="submit" className={styles.deleteBtn}>
                  Excluir
                </button>
              </form>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
