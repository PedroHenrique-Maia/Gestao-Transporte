'use client'

import { useState } from 'react'
import { motoristaAvisarPassageiros } from '../../modulos/mensageria/actions'

/**
 * -----------------------------------------------------------------------------
 * MÓDULO VISUAL: Resposta Rápida (Motorista -> Professor)
 * -----------------------------------------------------------------------------
 * O QUE FAZ: 
 * Interface para o motorista responder rapidamente aos professores que estão
 * aguardando a van.
 *
 * POR QUE FAZ ASSIM (ERGONOMIA MOBILE):
 * Um motorista no trânsito não pode digitar textos longos. Essa interface foi
 * desenhada (Mobile-First) para ter botões de resposta rápida ou mensagens curtas,
 * disparando tudo no backend via Server Actions para não travar o celular antigo
 * que o motorista possa estar usando.
 * -----------------------------------------------------------------------------
 */
export default function FormMotoristaAviso({ motoristaId }: { motoristaId: string }) {
  const [mensagem, setMensagem] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error' | 'empty'>('idle')

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    if (!mensagem.trim()) return

    setStatus('loading')
    const res = await motoristaAvisarPassageiros(motoristaId, mensagem)
    
    if (res.error) {
      if (res.error.includes('Nenhum passageiro')) setStatus('empty')
      else setStatus('error')
    } else {
      setStatus('success')
      setMensagem('')
      setTimeout(() => setStatus('idle'), 3000)
    }
  }

  return (
    <div style={{ background: '#fef3c7', padding: '1rem', borderRadius: '8px', border: '1px solid #fde68a', marginBottom: '1.5rem' }}>
      <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem', color: '#92400e' }}>📢 Avisar Meus Passageiros</h3>
      <p style={{ margin: '0 0 1rem 0', fontSize: '0.85rem', color: '#b45309' }}>
        Envie um alerta instantâneo para todos que estão confirmados na sua van hoje (ex: "Cheguei no ponto", "Vou atrasar 5 min").
      </p>
      
      <form onSubmit={handleSend} style={{ display: 'flex', gap: '0.5rem' }}>
        <input 
          type="text"
          placeholder="Digite seu aviso..."
          value={mensagem}
          onChange={(e) => setMensagem(e.target.value)}
          style={{ flex: 1, padding: '0.5rem', borderRadius: '4px', border: '1px solid #fcd34d' }}
        />
        
        <button 
          type="submit" 
          disabled={status === 'loading' || !mensagem.trim()}
          style={{ 
            background: '#d97706', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '4px', cursor: status === 'loading' ? 'not-allowed' : 'pointer', fontWeight: 'bold', whiteSpace: 'nowrap'
          }}
        >
          {status === 'loading' ? 'Enviando...' : 'Avisar'}
        </button>
      </form>
      
      {status === 'success' && <div style={{ color: '#15803d', fontSize: '0.85rem', marginTop: '0.5rem' }}>✓ Aviso enviado ao sininho dos passageiros!</div>}
      {status === 'empty' && <div style={{ color: '#b91c1c', fontSize: '0.85rem', marginTop: '0.5rem' }}>❌ Você não tem passageiros confirmados hoje.</div>}
      {status === 'error' && <div style={{ color: '#b91c1c', fontSize: '0.85rem', marginTop: '0.5rem' }}>❌ Erro ao enviar aviso.</div>}
    </div>
  )
}
