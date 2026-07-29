/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: O Dashboard Analítico Inicial (Visão Geral).
 * POR QUE: O Administrador precisa bater o olho e ver a saúde logística da operação.
 * Os cálculos complexos (Analytics real) ficarão para a fase final de polimento.
 * -----------------------------------------------------------------------------
 */

import styles from './admin.module.css'
import { obterRaioXDaFrota } from '../../modulos/admin/motor_raiox'
import TorreDeControle from './TorreDeControle'
import { criarClienteSupabaseServer } from '../../compartilhado/supabase/server'

export default async function PainelDashboard() {
  // A busca agora traz dados de D-30 até D+15
  const raioX = await obterRaioXDaFrota()
  const supabase = await criarClienteSupabaseServer()
  
  // 1. Transportes Ativos (e capacidade total)
  const { data: veiculos } = await supabase.from('veiculos').select('capacidade_assentos').not('motorista_id', 'is', null)
  const transportesAtivos = veiculos?.length || 0
  const capacidadeTotalAtivos = veiculos?.reduce((acc, v) => acc + v.capacidade_assentos, 0) || 0

  // 2. Vagas Ocupadas (Hoje) e Reservas Hoje (Não pendentes)
  const hoje = new Date().toISOString().split('T')[0]
  const { data: reservasHoje } = await supabase
    .from('reservas')
    .select('id, status')
    .eq('data_viagem', hoje)
    
  const reservasConfirmadasHoje = reservasHoje?.filter(r => ['CONFIRMADA', 'ANDAMENTO', 'ENCERRADA'].includes(r.status)).length || 0
  
  // Vagas Livres
  const vagasLivres = capacidadeTotalAtivos - reservasConfirmadasHoje

  // 3. Reservas Pendentes (Global)
  const { count: pendentesCount } = await supabase
    .from('reservas')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'PENDENTE')
    
  const reservasPendentes = pendentesCount || 0

  return (
    <div>
      <h1 className={styles.pageTitle}>Visão Geral (Dashboard)</h1>
      <p style={{ color: '#6b7280', fontSize: '1.1rem', marginBottom: '2rem' }}>
        Acompanhe a eficiência logística e o status da frota.
      </p>

      {/* CARDS ESTATÍSTICOS */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 200px', backgroundColor: '#fff', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #e2e8f0' }}>
          <h3 style={{ margin: 0, fontSize: '0.9rem', color: '#64748b', textTransform: 'uppercase' }}>Transportes Ativos</h3>
          <p style={{ margin: '0.5rem 0 0 0', fontSize: '2rem', fontWeight: 'bold', color: '#0f172a' }}>{transportesAtivos}</p>
        </div>
        <div style={{ flex: '1 1 200px', backgroundColor: '#fff', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #e2e8f0' }}>
          <h3 style={{ margin: 0, fontSize: '0.9rem', color: '#64748b', textTransform: 'uppercase' }}>Vagas Livres (Hoje)</h3>
          <p style={{ margin: '0.5rem 0 0 0', fontSize: '2rem', fontWeight: 'bold', color: '#16a34a' }}>{vagasLivres}</p>
        </div>
        <div style={{ flex: '1 1 200px', backgroundColor: '#fff', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #e2e8f0' }}>
          <h3 style={{ margin: 0, fontSize: '0.9rem', color: '#64748b', textTransform: 'uppercase' }}>Vagas Ocupadas (Hoje)</h3>
          <p style={{ margin: '0.5rem 0 0 0', fontSize: '2rem', fontWeight: 'bold', color: '#0f172a' }}>{reservasConfirmadasHoje}</p>
        </div>
        <div style={{ flex: '1 1 200px', backgroundColor: '#fff', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #e2e8f0' }}>
          <h3 style={{ margin: 0, fontSize: '0.9rem', color: '#64748b', textTransform: 'uppercase' }}>Reservas (Hoje)</h3>
          <p style={{ margin: '0.5rem 0 0 0', fontSize: '2rem', fontWeight: 'bold', color: '#0f172a' }}>{reservasConfirmadasHoje}</p>
        </div>
        <div style={{ flex: '1 1 200px', backgroundColor: '#fff', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', border: '1px solid #e2e8f0' }}>
          <h3 style={{ margin: 0, fontSize: '0.9rem', color: '#64748b', textTransform: 'uppercase' }}>Reservas Pendentes</h3>
          <p style={{ margin: '0.5rem 0 0 0', fontSize: '2rem', fontWeight: 'bold', color: '#ea580c' }}>{reservasPendentes}</p>
        </div>
      </div>

      <TorreDeControle raioXBruto={raioX} />
    </div>
  )
}
