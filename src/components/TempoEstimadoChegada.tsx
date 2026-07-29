'use client'

import { useEffect, useState } from 'react'
import { criarClienteSupabaseBrowser } from '../compartilhado/supabase/client'
import { calcularDistancia, calcularTempoEstimado } from '../compartilhado/CalculoGeolocalizacao'
import MapaAoVivo from './MapaAoVivo'

type Props = {
  veiculoId: string | null
  pontoLat: number
  pontoLng: number
}

/**
 * -----------------------------------------------------------------------------
 * MÓDULO VISUAL: Tempo Estimado de Chegada (ETA)
 * -----------------------------------------------------------------------------
 * O QUE FAZ: 
 * Ouve os eventos do banco de dados (WebSockets do Supabase Realtime) e calcula
 * a distância e o tempo estimado do transporte até o ponto do passageiro.
 *
 * POR QUE FAZ ASSIM (REGRAS DE NEGÓCIO):
 * Atende ao RF007 (Rastreamento Dinâmico em Tempo Real). Usar a API do Google Maps 
 * custaria muito caro (Cobrança por cada vez que o mapa atualiza). A solução
 * arquitetural genial aqui foi:
 * 1. O celular do motorista atualiza a Lat/Lng no nosso banco a cada 10 mins.
 * 2. O Supabase dispara um "aviso de mudança" (Realtime/WebSocket).
 * 3. Esta tela recebe o aviso, pega a fórmula de Haversine (geolocalizacao.ts) 
 *    e calcula o novo tempo sem gastar um centavo de APIs de terceiros.
 * -----------------------------------------------------------------------------
 */
export default function TempoEstimadoChegada({ veiculoId, pontoLat, pontoLng }: Props) {
  const [distancia, setDistancia] = useState<number | null>(null)
  const [tempo, setTempo] = useState<number | null>(null)
  const [ultimaAtt, setUltimaAtt] = useState<string | null>(null)
  const [vLatAtual, setVLatAtual] = useState<number | null>(null)
  const [vLngAtual, setVLngAtual] = useState<number | null>(null)

  useEffect(() => {
    if (!veiculoId) return

    const supabase = criarClienteSupabaseBrowser()

    // 1. Busca a posição inicial logo que abre a tela
    const buscarPosicaoAtual = async () => {
      const { data } = await supabase
        .from('veiculos')
        .select('ultima_lat, ultima_lng, ultima_atualizacao')
        .eq('id', veiculoId)
        .single()

      if (data && data.ultima_lat && data.ultima_lng) {
        atualizarCalculo(data.ultima_lat, data.ultima_lng, data.ultima_atualizacao)
      }
    }

    buscarPosicaoAtual()

    // 2. Inscreve no WebSocket para ouvir atualizações
    const channel = supabase
      .channel('rastreamento-veiculo')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'veiculos',
          filter: `id=eq.${veiculoId}`,
        },
        (payload) => {
          const { ultima_lat, ultima_lng, ultima_atualizacao } = payload.new as any
          if (ultima_lat && ultima_lng) {
            atualizarCalculo(ultima_lat, ultima_lng, ultima_atualizacao)
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [veiculoId, pontoLat, pontoLng])

  const atualizarCalculo = (vLat: number, vLng: number, att: string) => {
    const dist = calcularDistancia(vLat, vLng, pontoLat, pontoLng)
    setDistancia(dist)
    setTempo(calcularTempoEstimado(dist))
    setUltimaAtt(new Date(att).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }))
    setVLatAtual(vLat)
    setVLngAtual(vLng)
  }

  if (!veiculoId) return null
  if (distancia === null || tempo === null || vLatAtual === null || vLngAtual === null) {
    return (
      <div style={{ marginTop: '1rem', padding: '0.75rem', background: '#f3f4f6', borderRadius: '8px', fontSize: '0.9rem', color: '#6b7280', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span className="spinner" style={{ display: 'inline-block', width: '12px', height: '12px', border: '2px solid #cbd5e1', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></span>
        Buscando satélite e rota...
      </div>
    )
  }

  return (
    <div style={{ marginTop: '1rem', overflow: 'hidden', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px' }}>

      {/* Mapa do Leaflet renderizado no topo */}
      <div style={{ width: '100%', borderBottom: '1px solid #bfdbfe' }}>
        <MapaAoVivo vLat={vLatAtual} vLng={vLngAtual} dLat={pontoLat} dLng={pontoLng} />
      </div>

      {/* Dados de Distância e Tempo abaixo do mapa */}
      <div style={{ padding: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
          <h4 style={{ margin: 0, color: '#1e3a8a', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            📍 Rastreador ao Vivo
          </h4>
          <span style={{ fontSize: '0.8rem', color: '#3b82f6', background: '#dbeafe', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
            Atualizado {ultimaAtt}
          </span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span style={{ display: 'block', fontSize: '0.8rem', color: '#64748b' }}>Distância</span>
            <strong style={{ fontSize: '1.2rem', color: '#0f172a' }}>{distancia.toFixed(1)} km</strong>
          </div>

          <div style={{ textAlign: 'right' }}>
            <span style={{ display: 'block', fontSize: '0.8rem', color: '#64748b' }}>Chegada Estimada</span>
            <strong style={{ fontSize: '1.2rem', color: '#16a34a' }}>~{tempo} min</strong>
          </div>
        </div>
      </div>
    </div>
  )
}
