'use client'

import { useState } from 'react'
import { adminEnviarComunicado } from '../../modulos/mensageria/actions'

/**
 * -----------------------------------------------------------------------------
 * MÓDULO VISUAL: Disparo de Avisos Globais (Admin)
 * -----------------------------------------------------------------------------
 * O QUE FAZ: 
 * Interface para o Administrador da "Torre de Controle" mandar uma mensagem 
 * de massa para todos os usuários ou grupos específicos (Mural de Recados).
 *
 * POR QUE FAZ ASSIM (DESEMPENHO):
 * Atende ao RF009. Ao invés de criarmos 500 notificações individuais, a 
 * Server Action `adminEnviarComunicado` cria um único registro global. Todos os
 * usuários que logarem depois disso verão o recado automaticamente, poupando
 * espaço no banco de dados e dinheiro.
 * -----------------------------------------------------------------------------
 */
export default function FormAdminComunicado() {
  const [mensagem, setMensagem] = useState('')
  const [alvo, setAlvo] = useState<'professores' | 'motoristas' | 'todos'>('todos')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    if (!mensagem.trim()) return

    setStatus('loading')
    const res = await adminEnviarComunicado(alvo, mensagem)
    
    if (res.error) {
      setStatus('error')
    } else {
      setStatus('success')
      setMensagem('')
      setTimeout(() => setStatus('idle'), 3000)
    }
  }

  return (
    <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '2rem' }}>
      <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', color: '#0f172a' }}>📣 Enviar Comunicado Geral</h3>
      
      <form onSubmit={handleSend} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <select 
          value={alvo} 
          onChange={(e) => setAlvo(e.target.value as any)}
          style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
        >
          <option value="todos">Todos (Professores e Motoristas)</option>
          <option value="professores">Apenas Professores</option>
          <option value="motoristas">Apenas Motoristas</option>
        </select>

        <textarea 
          placeholder="Digite o aviso (ex: Atrasos previstos devido à chuva)..."
          value={mensagem}
          onChange={(e) => setMensagem(e.target.value)}
          rows={3}
          style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #cbd5e1', resize: 'vertical' }}
        />
        
        <button 
          type="submit" 
          disabled={status === 'loading' || !mensagem.trim()}
          style={{ 
            background: '#2563eb', color: 'white', border: 'none', padding: '0.5rem', borderRadius: '4px', cursor: status === 'loading' ? 'not-allowed' : 'pointer', fontWeight: 'bold' 
          }}
        >
          {status === 'loading' ? 'Enviando...' : 'Disparar Alerta'}
        </button>

        {status === 'success' && <span style={{ color: '#16a34a', fontSize: '0.9rem' }}>✓ Mensagem enviada com sucesso!</span>}
        {status === 'error' && <span style={{ color: '#dc2626', fontSize: '0.9rem' }}>❌ Erro ao enviar mensagem.</span>}
      </form>
    </div>
  )
}
