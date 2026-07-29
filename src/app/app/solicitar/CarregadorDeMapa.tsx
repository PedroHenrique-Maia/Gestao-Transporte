'use client'

/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Wrapper Client-Side para o mapa interativo.
 * POR QUE: No Next.js 15+, não podemos usar `dynamic({ ssr: false })` dentro
 * de um Server Component (`page.tsx`). Por isso, criamos este wrapper Client
 * Component que faz o carregamento assíncrono (lazy load) do Leaflet.
 * -----------------------------------------------------------------------------
 */

import dynamic from 'next/dynamic'

const MapaSelecao = dynamic(() => import('./MapaSelecao'), { 
  ssr: false,
  loading: () => (
    <div style={{ height: '250px', background: '#e5e5e5', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      Carregando mapa...
    </div>
  )
})

export default function CarregadorDeMapa({ pontos, grade }: { pontos: any[], grade: any[] }) {
  return <MapaSelecao pontos={pontos} grade={grade} />
}
