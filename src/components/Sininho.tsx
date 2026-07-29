'use client'

import { useState, useEffect } from 'react'
import { criarClienteSupabaseBrowser } from '../compartilhado/supabase/client'
import { Bell } from 'lucide-react'

type Notificacao = {
  id: string
  mensagem: string
  lida: boolean
  criado_em: string
}

/**
 * -----------------------------------------------------------------------------
 * MÓDULO VISUAL: Central de Notificações (Sininho)
 * -----------------------------------------------------------------------------
 * O QUE FAZ: 
 * Fica ouvindo ativamente o Banco de Dados (Supabase) aguardando qualquer inserção
 * na tabela 'notificacoes' direcionada a este usuário.
 *
 * POR QUE FAZ ASSIM (COMUNICAÇÃO EM TEMPO REAL):
 * Atende ao RF009 (Mensageria e Avisos Direcionados). Em vez do front-end ficar 
 * perguntando ao servidor a cada 5 segundos se há mensagens novas (Polling, que
 * derrubaria nosso servidor), usamos WebSockets (Supabase Realtime). 
 * É o banco de dados que EMPURRA (Push) a notificação para a tela na mesma 
 * fração de segundo em que o Admin envia. Isso é alta escalabilidade.
 * -----------------------------------------------------------------------------
 */
export default function Sininho({ usuarioId }: { usuarioId: string }) {
  const [notificacoes, setNotificacoes] = useState<Notificacao[]>([])
  const [aberto, setAberto] = useState(false)
  const supabase = criarClienteSupabaseBrowser()

  useEffect(() => {
    // 1. Busca as notificações iniciais de hoje
    const buscarNotificacoes = async () => {
      const hoje = new Date()
      hoje.setHours(0, 0, 0, 0)
      
      const { data, error } = await supabase
        .from('notificacoes')
        .select('*')
        .eq('usuario_id', usuarioId)
        .gte('criado_em', hoje.toISOString())
        .order('criado_em', { ascending: false })

      if (data) setNotificacoes(data)
    }

    buscarNotificacoes()

    // 2. Escuta mudanças em tempo real para esse usuário
    const channel = supabase
      .channel('realtime_notificacoes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notificacoes',
          filter: `usuario_id=eq.${usuarioId}`
        },
        (payload) => {
          setNotificacoes(prev => [payload.new as Notificacao, ...prev])
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [usuarioId, supabase])

  const naoLidas = notificacoes.filter(n => !n.lida).length

  const marcarComoLidas = async () => {
    setAberto(!aberto)
    if (!aberto && naoLidas > 0) {
      // Atualiza o estado local para sumir a bolinha instantaneamente
      setNotificacoes(prev => prev.map(n => ({ ...n, lida: true })))
      
      // Envia pro banco
      await supabase
        .from('notificacoes')
        .update({ lida: true })
        .eq('usuario_id', usuarioId)
        .eq('lida', false)
    }
  }

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button 
        onClick={marcarComoLidas}
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          position: 'relative',
          padding: '0.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <Bell size={24} color="#475569" />
        {naoLidas > 0 && (
          <span style={{
            position: 'absolute',
            top: '4px',
            right: '4px',
            background: '#ef4444',
            color: 'white',
            borderRadius: '50%',
            width: '18px',
            height: '18px',
            fontSize: '0.7rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 'bold'
          }}>
            {naoLidas}
          </span>
        )}
      </button>

      {aberto && (
        <div style={{
          position: 'absolute',
          top: '100%',
          right: '0',
          width: '300px',
          background: 'white',
          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
          borderRadius: '8px',
          border: '1px solid #e2e8f0',
          zIndex: 50,
          maxHeight: '400px',
          overflowY: 'auto'
        }}>
          <div style={{ padding: '0.75rem', borderBottom: '1px solid #e2e8f0', background: '#f8fafc', fontWeight: 'bold', color: '#1e293b' }}>
            Notificações de Hoje
          </div>
          
          {notificacoes.length === 0 ? (
            <div style={{ padding: '1rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.9rem' }}>
              Nenhuma notificação nova.
            </div>
          ) : (
            notificacoes.map(notif => (
              <div key={notif.id} style={{ 
                padding: '1rem', 
                borderBottom: '1px solid #f1f5f9',
                background: notif.lida ? 'white' : '#f0f9ff'
              }}>
                <p style={{ margin: 0, fontSize: '0.9rem', color: '#334155' }}>
                  {notif.mensagem}
                </p>
                <small style={{ color: '#94a3b8', fontSize: '0.75rem', marginTop: '0.25rem', display: 'block' }}>
                  {new Date(notif.criado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                </small>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
