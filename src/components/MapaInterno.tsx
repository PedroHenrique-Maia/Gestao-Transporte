'use client'

import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'

/**
 * -----------------------------------------------------------------------------
 * MÓDULO VISUAL: Motor de Renderização do Mapa e Rota
 * -----------------------------------------------------------------------------
 * O QUE FAZ: 
 * Desenha o mapa do OpenStreetMap, plota a Van e o Destino, e desenha uma
 * linha azul (Polyline) indicando a rota real nas ruas.
 *
 * POR QUE FAZ ASSIM (REGRAS DE NEGÓCIO E CUSTOS):
 * Para exibir a rota real (ruas), usamos a API gratuita OSRM (Project OSRM)
 * em vez do Google Maps Directions API. Isso zera nossos custos logísticos
 * no Front-end sem perder a precisão do trajeto das vias públicas.
 * -----------------------------------------------------------------------------
 */

// Correção do ícone padrão do Leaflet no Next.js
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
})

// Ícone da Van (Azul)
const vanIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
})

// Ícone do Destino (Vermelho)
const destinoIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
})

type Props = {
  vLat: number
  vLng: number
  dLat: number
  dLng: number
}

// Componente para re-centralizar o mapa
function RecenterMap({ lat, lng }: { lat: number, lng: number }) {
  const map = useMap()
  useEffect(() => {
    map.setView([lat, lng])
  }, [lat, lng, map])
  return null
}

export default function MapaInterno({ vLat, vLng, dLat, dLng }: Props) {
  const [rota, setRota] = useState<[number, number][]>([])

  useEffect(() => {
    const fetchRota = async () => {
      try {
        // OSRM espera longitude,latitude
        const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${vLng},${vLat};${dLng},${dLat}?overview=full&geometries=geojson`)
        const data = await res.json()
        if (data.routes && data.routes[0]) {
          // OSRM retorna [lon, lat], Leaflet precisa de [lat, lon]
          const coordLeaflet = data.routes[0].geometry.coordinates.map((coord: number[]) => [coord[1], coord[0]])
          setRota(coordLeaflet)
        }
      } catch (error) {
        console.error("Erro ao buscar rota OSRM:", error)
      }
    }

    fetchRota()
  }, [vLat, vLng, dLat, dLng])

  return (
    <MapContainer 
      center={[vLat, vLng]} 
      zoom={14} 
      style={{ height: '200px', width: '100%', borderRadius: '8px', zIndex: 1 }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Marker position={[vLat, vLng]} icon={vanIcon} />
      <Marker position={[dLat, dLng]} icon={destinoIcon} />
      
      {rota.length > 0 && (
        <Polyline positions={rota} pathOptions={{ color: '#3b82f6', weight: 4 }} />
      )}
      
      <RecenterMap lat={vLat} lng={vLng} />
    </MapContainer>
  )
}
