/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Dashboard principal do Professor/Passageiro (Home).
 * POR QUE: Exibe as viagens ativas dele para o dia atual e permite cancelar.
 * Foi desenhado de forma limpa para não gerar confusão cognitiva no usuário.
 * -----------------------------------------------------------------------------
 */

import { criarClienteSupabaseServer } from '../../compartilhado/supabase/server'
import styles from './app.module.css'
import { cancelarReserva } from '../../modulos/passageiro/cancelamentos.actions'
import { confirmarReserva } from '../../modulos/passageiro/confirmacoes.actions'
import Link from 'next/link'
import TempoEstimadoChegada from '../../components/TempoEstimadoChegada'
import Sininho from '../../components/Sininho'
import FormProfessorAviso from '../../components/mensageria/FormProfessorAviso'

export default async function ProfessorDashboard({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; sucesso?: string }>
}) {
  const resolvedSearchParams = await searchParams
  
  const supabase = await criarClienteSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return null

  const hoje = new Date().toISOString().split('T')[0]

  // 1. O QUE FAZ: Busca apenas as viagens ativas ou solicitadas do Professor logado, de hoje em diante.
  // POR QUE: O app do professor é focado no "agora" e no "futuro próximo". Viagens passadas (histórico)
  // não são carregadas aqui para economizar banda no celular (3G/4G).
  // Nota sobre a Query: Fazemos um "JOIN" triplo usando as chaves estrangeiras do Supabase (pontos, grades, veiculos).
  const { data: viagens } = await supabase
    .from('reservas')
    .select(`
      id,
      data_viagem,
      status,
      tentativas_confirmacao,
      veiculo_id,
      pontos_embarque(nome, latitude, longitude),
      grade_horarios(horario_saida, direcao),
      veiculos(placa, usuarios(nome))
    `)
    .eq('passageiro_id', user.id) // Apenas viagens deste professor
    .gte('data_viagem', hoje)     // De hoje para a frente
    .in('status', ['PENDENTE', 'CONFIRMADA', 'RESERVADA', 'SOLICITADA_AD_HOC']) // Ignora as CANCELADAS e ENCERRADAS
    .order('data_viagem', { ascending: true }) // Mais próximas primeiro

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className={styles.title}>Viagens de {user?.user_metadata?.nome || 'Professor'}</h1>
          <p className={styles.subtitle}>Confira suas próximas viagens agendadas ou solicite uma nova vaga.</p>
        </div>
        <Sininho usuarioId={user.id} />
      </div>

      {/* BANNER DE AVISO AUTOMÁTICO (O "Envio de Solicitação" visual na manhã do dia) */}
      {(() => {
        const viagensHoje = viagens?.filter(v => v.status === 'RESERVADA' && v.data_viagem === hoje) || []
        if (viagensHoje.length === 0) return null

        // Pega o maior número de tentativas entre as viagens de hoje
        const maxTentativas = Math.max(...viagensHoje.map(v => v.tentativas_confirmacao || 0))

        if (maxTentativas >= 3) {
          return (
            <div style={{ padding: '1rem', background: '#fee2e2', color: '#b91c1c', borderLeft: '4px solid #ef4444', borderRadius: '4px', marginBottom: '1rem', fontWeight: '500' }}>
              🚨 ÚLTIMA CHANCE: Sua reserva será cancelada às 06:30 se você não confirmar agora!
            </div>
          )
        } else if (maxTentativas > 0) {
          return (
            <div style={{ padding: '1rem', background: '#fef9c3', color: '#854d0e', borderLeft: '4px solid #eab308', borderRadius: '4px', marginBottom: '1rem', fontWeight: '500' }}>
              ⚠️ Lembrete {maxTentativas} de 3: Você tem viagens para HOJE aguardando sua confirmação!
            </div>
          )
        } else {
          return (
            <div style={{ padding: '1rem', background: '#fef9c3', color: '#854d0e', borderLeft: '4px solid #eab308', borderRadius: '4px', marginBottom: '1rem', fontWeight: '500' }}>
              ⚠️ Atenção: Você tem viagens para HOJE aguardando sua confirmação! Confirme abaixo para garantir seu assento.
            </div>
          )
        }
      })()}

      {resolvedSearchParams.erro && (
        <div style={{ padding: '1rem', background: '#fee2e2', color: '#b91c1c', borderRadius: '8px', marginBottom: '1rem' }}>
          {resolvedSearchParams.erro}
        </div>
      )}
      {resolvedSearchParams.sucesso && (
        <div style={{ padding: '1rem', background: '#dcfce3', color: '#166534', borderRadius: '8px', marginBottom: '1rem' }}>
          {resolvedSearchParams.sucesso}
        </div>
      )}

      {(!viagens || viagens.length === 0) ? (
        <div className={styles.card} style={{ textAlign: 'center' }}>
          <span style={{ fontSize: '3rem', display: 'block', marginBottom: '1rem' }}>📭</span>
          <h3 style={{ marginBottom: '0.5rem', color: '#000' }}>Nenhuma viagem prevista</h3>
          <p style={{ color: '#4b5563', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
            Você não tem viagens confirmadas ou solicitadas para os próximos dias.
          </p>
          <Link href="/app/solicitar" className={styles.btnPrimary}>
            Solicitar Viagem
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {viagens.map((v: any, index: number) => {
            const isPrimeiraConfirmada = viagens.find((vi: any) => vi.status === 'CONFIRMADA')?.id === v.id
            
            return (
            <div key={v.id} className={styles.card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <div>
                  <strong style={{ display: 'block', fontSize: '1.1rem', color: '#000' }}>
                    Embarque: {v.pontos_embarque?.nome || 'Local não definido'}
                  </strong>
                  <span style={{ fontSize: '0.9rem', color: '#4b5563', display: 'block', marginTop: '0.25rem' }}>
                    📅 {new Date(v.data_viagem).toLocaleDateString('pt-BR', { timeZone: 'UTC' })} 
                    {v.grade_horarios?.horario_saida ? ` às ${v.grade_horarios.horario_saida.substring(0,5)}` : ''}
                  </span>
                  
                  {/* Exibição Dinâmica do Cérebro Matemático (Alocação do Transporte) */}
                  {v.veiculos && (
                    <div style={{ marginTop: '1rem', padding: '1rem', background: '#e0e7ff', borderRadius: '8px', border: '1px solid #c7d2fe' }}>
                      <p style={{ margin: 0, fontWeight: 'bold', color: '#3730a3' }}>
                        🚐 Transporte: {v.veiculos.placa} ({v.veiculos.usuarios?.nome || 'Motorista'})
                      </p>
                    </div>
                  )}
                </div>
                
                <span style={{ 
                  fontSize: '0.75rem', 
                  fontWeight: 700, 
                  padding: '0.25rem 0.5rem', 
                  borderRadius: '4px',
                  backgroundColor: v.status === 'CONFIRMADA' ? '#dcfce3' : '#fef3c7',
                  color: v.status === 'CONFIRMADA' ? '#166534' : '#92400e'
                }}>
                  {v.status.replace('_', ' ')}
                </span>
              </div>
              
              {/* Cérebro de Rastreamento (TempoEstimadoChegada) inserido dinamicamente */}
              {isPrimeiraConfirmada && v.veiculo_id && v.pontos_embarque?.latitude && (
                <TempoEstimadoChegada 
                  veiculoId={v.veiculo_id} 
                  pontoLat={v.pontos_embarque.latitude} 
                  pontoLng={v.pontos_embarque.longitude} 
                />
              )}
              
              {/* MENSAGERIA: PROFESSOR PARA O MOTORISTA */}
              {v.veiculo_id && user && (
                <FormProfessorAviso 
                  reservaId={v.id} 
                  nomeProfessor={user.user_metadata?.nome || 'Professor'} 
                  contexto={`rota_${v.data_viagem}_${v.veiculo_id}_${v.grade_horarios?.direcao || 'IDA'}`}
                />
              )}
              
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                {v.status === 'RESERVADA' && (
                  <form action={confirmarReserva} style={{ flex: 1 }}>
                    <input type="hidden" name="id" value={v.id} />
                    <button 
                      type="submit" 
                      disabled={false}
                      className={styles.btnPrimary} 
                      style={{ 
                        width: '100%', 
                        backgroundColor: '#16a34a',
                        color: '#ffffff',
                        cursor: 'pointer'
                      }}
                      title="LIBERADO PARA TESTES: Confirme a qualquer momento"
                    >
                      Confirmar Presença
                    </button>
                  </form>
                )}

                <form action={cancelarReserva} style={{ flex: 1 }}>
                  <input type="hidden" name="id" value={v.id} />
                  <button type="submit" className={styles.btnDanger} style={{ width: '100%' }}>
                    Cancelar Viagem
                  </button>
                </form>
              </div>
            </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
