'use client'

import { useState, useEffect } from 'react'
import { professorAvisarMotorista, buscarHistoricoChat } from '../../modulos/mensageria/actions'

/**
 * -----------------------------------------------------------------------------
 * MÓDULO VISUAL: Chat Professor -> Motorista
 * -----------------------------------------------------------------------------
 * O QUE FAZ: 
 * Interface para o professor avisar o motorista sobre atrasos, cancelamentos
 * ou imprevistos, carregando também o histórico daquela viagem.
 *
 * POR QUE FAZ ASSIM (SERVER ACTIONS):
 * Usamos 'Server Actions' (`professorAvisarMotorista`). Quando o professor clica 
 * em "Enviar", a função não roda no celular dele, ela roda direto no Servidor.
 * Isso garante que a mensagem seja salva no banco com total segurança e que 
 * a notificação (Sininho) seja disparada para o motorista no mesmo milissegundo.
 * -----------------------------------------------------------------------------
 */
export default function FormProfessorAviso({ 
  reservaId, 
  nomeProfessor,
  contexto
}: { 
  reservaId: string, 
  nomeProfessor: string,
  contexto?: string
}) {
  const [mensagem, setMensagem] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error' | 'empty'>('idle')
  const [aberto, setAberto] = useState(false)
  const [historico, setHistorico] = useState<{mensagem: string, criado_em: string}[]>([])

  // Carrega histórico quando abre
  useEffect(() => {
    if (aberto && contexto) {
      buscarHistoricoChat(contexto).then(hist => setHistorico(hist))
    }
  }, [aberto, contexto])

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    if (!mensagem.trim()) return

    setStatus('loading')
    const res = await professorAvisarMotorista(reservaId, nomeProfessor, mensagem, contexto)
    
    if (res.error) {
      if (res.error.includes('Não há veículo')) setStatus('empty')
      else setStatus('error')
    } else {
      setStatus('success')
      if (contexto) {
        setHistorico([...historico, { mensagem: `💬 [Mensagem de ${nomeProfessor}]: ${mensagem}`, criado_em: new Date().toISOString() }])
      }
      setMensagem('')
      setTimeout(() => {
        setStatus('idle')
      }, 2000)
    }
  }

  if (!aberto) {
    return (
      <button 
        onClick={() => setAberto(true)}
        style={{ 
          background: 'none', border: '1px solid #d1d5db', color: '#4b5563', padding: '0.4rem 0.8rem', borderRadius: '4px', fontSize: '0.85rem', cursor: 'pointer', marginTop: '0.5rem', width: '100%' 
        }}
      >
        💬 Falar com o Motorista
      </button>
    )
  }

  return (
    <div style={{ background: '#f3f4f6', padding: '0.75rem', borderRadius: '4px', marginTop: '0.5rem', border: '1px solid #e5e7eb' }}>
      
      {historico.length > 0 && (
        <div style={{ marginBottom: '1rem', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '4px', padding: '0.5rem', maxHeight: '150px', overflowY: 'auto' }}>
          <strong style={{ fontSize: '0.8rem', color: '#475569', display: 'block', marginBottom: '0.5rem' }}>Histórico da Rota:</strong>
          {historico.map((h, i) => (
            <div key={i} style={{ marginBottom: '0.5rem', fontSize: '0.85rem', color: '#334155' }}>
              <span style={{ color: '#94a3b8', fontSize: '0.75rem', marginRight: '0.25rem' }}>
                {new Date(h.criado_em).toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})}
              </span>
              {h.mensagem}
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSend} style={{ display: 'flex', gap: '0.5rem' }}>
        <input 
          type="text"
          placeholder="Ex: Estou chegando no ponto..."
          value={mensagem}
          onChange={(e) => setMensagem(e.target.value)}
          style={{ flex: 1, padding: '0.4rem', borderRadius: '4px', border: '1px solid #d1d5db', fontSize: '0.85rem' }}
          autoFocus
        />
        
        <button 
          type="submit" 
          disabled={status === 'loading' || !mensagem.trim()}
          style={{ 
            background: '#2563eb', color: 'white', border: 'none', padding: '0.4rem 0.8rem', borderRadius: '4px', cursor: status === 'loading' ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '0.85rem'
          }}
        >
          {status === 'loading' ? '...' : 'Enviar'}
        </button>
        
        <button 
          type="button"
          onClick={() => setAberto(false)}
          style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', fontSize: '0.85rem' }}
        >
          ✖
        </button>
      </form>
      
      {status === 'success' && <div style={{ color: '#15803d', fontSize: '0.75rem', marginTop: '0.25rem' }}>✓ Enviado!</div>}
      {status === 'empty' && <div style={{ color: '#b91c1c', fontSize: '0.75rem', marginTop: '0.25rem' }}>❌ O motorista ainda não foi alocado.</div>}
      {status === 'error' && <div style={{ color: '#b91c1c', fontSize: '0.75rem', marginTop: '0.25rem' }}>❌ Erro ao enviar.</div>}
    </div>
  )
}
