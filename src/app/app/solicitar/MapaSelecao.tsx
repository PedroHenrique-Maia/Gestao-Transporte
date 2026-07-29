'use client'

/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Componente de mapa interativo (Leaflet) para seleção do ponto de embarque.
 * POR QUE: Em vez do professor ler uma lista chata de texto, ele vê visualmente
 * no mapa do Rio de Janeiro onde as vans param (Pinos). Ao clicar no pino,
 * o ID desse ponto é injetado num input hidden do formulário.
 * -----------------------------------------------------------------------------
 */

import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'

// Correção de ícones nativos do Leaflet no Next.js
const iconMap = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
})

export default function MapaSelecao({ 
  pontos,
  grade
}: { 
  pontos: any[],
  grade: any[]
}) {
  const [selecionado, setSelecionado] = useState<string>('')
  
  // Filtra os horários disponíveis (grade) onde a origem é o ponto selecionado
  const horariosDisponiveis = grade.filter(g => g.ponto_origem_id === selecionado)
  
  // Coordenadas padrão (Rio de Janeiro) se não houver pontos
  const centroPadrao: [number, number] = [-22.9790, -43.2325] // Perto da PUC/Gávea

  return (
    <>
      <input type="hidden" name="ponto_embarque_id" value={selecionado} required />
      
      {/* Aviso caso ele ainda não tenha selecionado */}
      {!selecionado && (
        <div style={{ color: '#b91c1c', fontSize: '0.85rem', marginBottom: '0.5rem', fontWeight: 600 }}>
          * Toque em um pino no mapa para selecionar o local de embarque.
        </div>
      )}

      {/* Mapa */}
      <MapContainer 
        center={centroPadrao} 
        zoom={13} 
        style={{ height: '250px', width: '100%', borderRadius: '8px', zIndex: 0 }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {pontos.map((ponto) => (
          <Marker 
            key={ponto.id} 
            position={[ponto.latitude, ponto.longitude]} 
            icon={iconMap}
            eventHandlers={{
              click: () => {
                setSelecionado(ponto.id)
              },
            }}
          >
            <Popup>
              <strong style={{ color: '#000' }}>{ponto.nome}</strong><br/>
              {selecionado === ponto.id ? (
                <span style={{ color: '#166534', fontWeight: 'bold' }}>✓ Selecionado</span>
              ) : (
                <span style={{ color: '#4b5563' }}>Clique para selecionar</span>
              )}
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Indicação visual do que foi selecionado e seleção de horário */}
      {selecionado && (
        <div style={{ marginTop: '0.5rem', padding: '1rem', backgroundColor: '#f3f4f6', borderRadius: '8px', borderLeft: '4px solid #000000' }}>
          <span style={{ fontSize: '0.9rem', color: '#4b5563', display: 'block' }}>Local de Embarque selecionado:</span>
          <strong style={{ color: '#000', display: 'block', marginBottom: '1rem' }}>
            {pontos.find(p => p.id === selecionado)?.nome}
          </strong>

          <label htmlFor="grade_horario_id" style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, color: '#000', marginBottom: '0.5rem' }}>
            Selecione o Horário e Destino:
          </label>
          <select 
            id="grade_horario_id" 
            name="grade_horario_id" 
            required 
            style={{ width: '100%', padding: '0.75rem', borderRadius: '6px', border: '1px solid #d1d5db' }}
          >
            <option value="">-- Escolha um horário --</option>
            {horariosDisponiveis.map(h => (
              <option key={h.id} value={h.id}>
                {h.horario_saida.substring(0,5)} - Direção: {h.direcao} (Destino: {h.destino?.nome})
              </option>
            ))}
          </select>
          {horariosDisponiveis.length === 0 && (
             <span style={{ color: '#b91c1c', fontSize: '0.8rem', display: 'block', marginTop: '0.25rem' }}>
               Não há vans saindo deste local. Escolha outro ponto no mapa.
             </span>
          )}
        </div>
      )}
    </>
  )
}
