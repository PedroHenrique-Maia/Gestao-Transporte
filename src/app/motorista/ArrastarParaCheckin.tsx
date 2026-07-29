'use client'

/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Componente visual de Check-in usando um Slider "Deslize para Confirmar".
 * POR QUE: A interação "Swipe" foi escolhida como padrão ergonômico para evitar 
 * toques acidentais durante a condução. O motorista precisa de intenção clara.
 * Usamos um input do tipo 'range' (HTML5 Nativo) para evitar bibliotecas externas 
 * pesadas, garantindo que o App carregue instantaneamente mesmo no 3G.
 * -----------------------------------------------------------------------------
 */

import { useState } from 'react'
import { fazerCheckin } from '../../modulos/motorista/viagens.actions'
import styles from './motorista.module.css'

export default function ArrastarParaCheckin({ reservaId, tipo }: { reservaId: string, tipo: 'IDA' | 'VOLTA' }) {
  const [sliderValue, setSliderValue] = useState(0)
  const [loading, setLoading] = useState(false)
  const [concluido, setConcluido] = useState(false)

  // O QUE FAZ: Monitora o arrastar do dedo no input range.
  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSliderValue(Number(e.target.value))
  }

  // O QUE FAZ: Quando o motorista solta o dedo, verificamos se ele arrastou até o fim (100).
  // POR QUE: Se ele soltar no meio do caminho, o botão volta ao início (evita check-in sem querer).
  const handleMouseUpOrTouchEnd = async () => {
    if (sliderValue >= 95) { // Quase no fim já conta como 100%
      setSliderValue(100)
      setLoading(true)
      
      // Criamos um FormData falso para usar a Server Action diretamente
      const formData = new FormData()
      formData.append('reserva_id', reservaId)
      formData.append('tipo', tipo)
      
      await fazerCheckin(formData)
      
      setConcluido(true)
      setLoading(false)
    } else {
      setSliderValue(0) // Volta pro zero (Efeito elástico)
    }
  }

  if (concluido) {
    return (
      <div style={{ backgroundColor: '#064e3b', color: '#34d399', padding: '1rem', borderRadius: '28px', textAlign: 'center', fontWeight: 'bold' }}>
        ✓ Embarque Confirmado
      </div>
    )
  }

  return (
    <div className={styles.sliderContainer}>
      <div className={styles.sliderText}>
        {loading ? 'Salvando...' : `Deslize para Check-in (${tipo})`}
      </div>
      <input
        type="range"
        min="0"
        max="100"
        value={sliderValue}
        onChange={handleSliderChange}
        onMouseUp={handleMouseUpOrTouchEnd}
        onTouchEnd={handleMouseUpOrTouchEnd}
        className={styles.sliderInput}
        disabled={loading}
      />
    </div>
  )
}
