'use client'

import { useState, useEffect } from 'react'
import { enviarMensagemLote, buscarHistoricoChat } from '../../modulos/mensageria/actions'

/**
 * -----------------------------------------------------------------------------
 * MÓDULO VISUAL: Chat Direcionado (Admin -> Usuário)
 * -----------------------------------------------------------------------------
 * O QUE FAZ: 
 * Permite ao Administrador abrir um chat 1-a-1 com qualquer Motorista ou Professor.
 * Carrega o histórico completo de mensagens entre eles.
 *
 * POR QUE FAZ ASSIM (SEGURANÇA E AUDITORIA):
 * Atende ao RF009. Ao invés do Admin usar WhatsApp (onde a instituição não tem 
 * registro do que foi falado), as mensagens ficam gravadas no banco do sistema.
 * A Server Action `enviarMensagemLote` garante que os dados não possam 
 * ser adulterados no Client-Side.
 * -----------------------------------------------------------------------------
 */

type Destinatario = {
  id: string
  nome: string
}

type Props = {
  remetenteNome: string
  destinatarios: Destinatario[]
  titulo?: string
  contexto?: string
}

export default function FormMensagemDirecionada({ remetenteNome, destinatarios, titulo = 'Enviar Mensagem', contexto }: Props) {
  const [mensagem, setMensagem] = useState('')
  const [selecionados, setSelecionados] = useState<string[]>([])
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error' | 'empty'>('idle')
  const [aberto, setAberto] = useState(false)
  const [historico, setHistorico] = useState<{mensagem: string, criado_em: string}[]>([])

  // Remove duplicates just in case
  const destinatariosUnicos = destinatarios.reduce((acc, current) => {
    const x = acc.find(item => item.id === current.id);
    if (!x && current.id) {
      return acc.concat([current]);
    } else {
      return acc;
    }
  }, [] as Destinatario[])

  // Carrega histórico quando abre
  useEffect(() => {
    if (aberto && contexto) {
      buscarHistoricoChat(contexto).then(hist => setHistorico(hist))
    }
  }, [aberto, contexto])

  function toggleSelecao(id: string) {
    if (selecionados.includes(id)) {
      setSelecionados(selecionados.filter(i => i !== id))
    } else {
      setSelecionados([...selecionados, id])
    }
  }

  function selecionarTodos() {
    if (selecionados.length === destinatariosUnicos.length) {
      setSelecionados([]) // desmarcar todos se já estiverem marcados
    } else {
      setSelecionados(destinatariosUnicos.map(d => d.id))
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    if (!mensagem.trim() || selecionados.length === 0) return

    setStatus('loading')
    const res = await enviarMensagemLote(remetenteNome, selecionados, mensagem, contexto)
    
    if (res.error) {
      setStatus('error')
    } else {
      setStatus('success')
      if (contexto) {
        setHistorico([...historico, { mensagem: `💬 [Mensagem de ${remetenteNome}]: ${mensagem}`, criado_em: new Date().toISOString() }])
      }
      setMensagem('')
      setSelecionados([])
      setTimeout(() => {
        setStatus('idle')
      }, 2500)
    }
  }

  if (!aberto) {
    return (
      <button 
        onClick={() => setAberto(true)}
        style={{ 
          background: 'none', border: '1px solid #d1d5db', color: '#4b5563', padding: '0.4rem 0.8rem', borderRadius: '4px', fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem'
        }}
      >
        💬 {titulo}
      </button>
    )
  }

  return (
    <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0', marginTop: '0.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h4 style={{ margin: 0, fontSize: '0.95rem', color: '#1e293b' }}>💬 Selecione quem vai receber:</h4>
        <button onClick={() => setAberto(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>✖</button>
      </div>

      {destinatariosUnicos.length === 0 ? (
        <p style={{ fontSize: '0.85rem', color: '#64748b' }}>Nenhum usuário alocado para receber mensagens aqui.</p>
      ) : (
        <>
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

          <form onSubmit={handleSend}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem', maxHeight: '150px', overflowY: 'auto', padding: '0.5rem', border: '1px solid #e2e8f0', borderRadius: '4px', background: '#fff' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', fontWeight: 'bold', color: '#0f172a', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem', marginBottom: '0.25rem', cursor: 'pointer' }}>
              <input 
                type="checkbox" 
                checked={selecionados.length === destinatariosUnicos.length && destinatariosUnicos.length > 0} 
                onChange={selecionarTodos}
              />
              Selecionar Todos
            </label>

            {destinatariosUnicos.map(d => (
              <label key={d.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: '#334155', cursor: 'pointer' }}>
                <input 
                  type="checkbox" 
                  checked={selecionados.includes(d.id)}
                  onChange={() => toggleSelecao(d.id)}
                />
                {d.nome}
              </label>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input 
              type="text"
              placeholder="Digite o recado..."
              value={mensagem}
              onChange={(e) => setMensagem(e.target.value)}
              style={{ flex: 1, padding: '0.5rem', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
            />
            
            <button 
              type="submit" 
              disabled={status === 'loading' || !mensagem.trim() || selecionados.length === 0}
              style={{ 
                background: '#2563eb', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '4px', cursor: (status === 'loading' || !mensagem.trim() || selecionados.length === 0) ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '0.85rem'
              }}
            >
              {status === 'loading' ? 'Enviando...' : 'Enviar'}
            </button>
          </div>
          
          {status === 'success' && <div style={{ color: '#15803d', fontSize: '0.85rem', marginTop: '0.5rem' }}>✓ Mensagem enviada!</div>}
          {status === 'error' && <div style={{ color: '#b91c1c', fontSize: '0.85rem', marginTop: '0.5rem' }}>❌ Erro ao enviar.</div>}
        </form>
        </>
      )}
    </div>
  )
}
