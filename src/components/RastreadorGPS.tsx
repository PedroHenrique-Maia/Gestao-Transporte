'use client'

import { useEffect, useRef } from 'react'
import { atualizarLocalizacaoVeiculo } from '../modulos/motorista/rastreamento.actions'

/**
 * -----------------------------------------------------------------------------
 * MÓDULO INVISÍVEL: Rastreador de Background (GPS Worker)
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Pede permissão de GPS e envia a localização do veículo a cada 10 min.
 * Ele não renderiza absolutamente NADA na tela (retorna null no final).
 * 
 * POR QUE FAZ ASSIM (ARQUITETURA DE BACKGROUND):
 * Para alimentar a tela do professor/passageiro via WebSockets (RF007) de 
 * maneira constante sem que o Motorista precise apertar um botão de "Atualizar".
 * Isso é chamado de 'Silent Background Worker' em SPAs (Single Page Applications).
 * -----------------------------------------------------------------------------
 */
export default function RastreadorGPS({ veiculoId }: { veiculoId: string }) {
  const intervaloRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    // 1. Tentar pegar a localização inicial imediatamente
    const transmitirPosicao = () => {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const { latitude, longitude } = pos.coords
            // Dispara a server action silenciosamente
            atualizarLocalizacaoVeiculo(veiculoId, latitude, longitude)
          },
          (err) => {
            // Em vez de console.error (que trava a tela no Next.js Dev), usamos warn.
            // É normal o usuário negar o GPS. O app deve continuar funcionando sem rastrear.
            console.warn('Aviso de GPS:', err.message)
          },
          { enableHighAccuracy: true, maximumAge: 0 }
        )
      }
    }

    transmitirPosicao() // Envia logo ao abrir a tela

    // 2. Configurar o loop a cada 10 minutos (600.000 ms)
    intervaloRef.current = setInterval(() => {
      transmitirPosicao()
    }, 600000)

    // Limpa o loop se o motorista fechar o app
    return () => {
      if (intervaloRef.current) clearInterval(intervaloRef.current)
    }
  }, [veiculoId])

  // Componente invisível, apenas roda a lógica de background
  return null
}
