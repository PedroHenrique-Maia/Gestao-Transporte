'use client'

import dynamic from 'next/dynamic'

/**
 * -----------------------------------------------------------------------------
 * MÓDULO VISUAL: Escudo de Mapa Ao Vivo (Componente Envelope)
 * -----------------------------------------------------------------------------
 * O QUE FAZ: 
 * Este arquivo serve apenas como uma "casca" ou "envelope" para carregar o
 * MapaInterno. Ele impede que o Servidor (Next.js SSR) tente ler o mapa.
 *
 * POR QUE FAZ ASSIM (ARQUITETURA DE FRONT-END):
 * O `react-leaflet` precisa do objeto `window` (janela do navegador) para renderizar.
 * O Next.js, por padrão, renderiza as coisas no Backend (Node.js) antes de mandar
 * para a tela. Como no Node.js não existe `window`, o sistema daria "Crash".
 * O `dynamic()` com `ssr: false` é uma técnica avançada que diz ao Next.js:
 * "Espere a tela carregar no celular do usuário primeiro, e só então mostre o mapa".
 * É por isso que não podemos juntar este arquivo com o MapaInterno.tsx!
 * -----------------------------------------------------------------------------
 */
const MapaInterno = dynamic(() => import('./MapaInterno'), {
  ssr: false,
  loading: () => (
    <div style={{ height: '200px', width: '100%', background: '#e5e7eb', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280' }}>
      Carregando mapa...
    </div>
  )
})

type Props = {
  vLat: number
  vLng: number
  dLat: number
  dLng: number
}

export default function MapaAoVivo(props: Props) {
  return <MapaInterno {...props} />
}
