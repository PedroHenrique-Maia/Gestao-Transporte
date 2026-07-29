/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: O Painel Principal (Dashboard) do Motorista. Exibe a rota do dia e a 
 * lista de passageiros para realização da Auditoria (Check-in).
 * POR QUE: Seguindo a regra arquitetural do "Bloqueio Fraco", o motorista que não 
 * possui van no dia ainda deve ver a tela, mas as ações de viagem ficam ocultas até 
 * que ele preencha a Placa.
 * -----------------------------------------------------------------------------
 */

import { cookies } from 'next/headers'
import Link from 'next/link'
import ArrastarParaCheckin from './ArrastarParaCheckin'
import styles from './motorista.module.css'
import { criarClienteSupabaseServer } from '../../compartilhado/supabase/server'
import { registrarFalta, finalizarCorrida } from '../../modulos/motorista/viagens.actions'
import RastreadorGPS from '../../components/RastreadorGPS'
import Sininho from '../../components/Sininho'
import FormMensagemDirecionada from '../../components/mensageria/FormMensagemDirecionada'

export default async function DashboardMotorista() {
  const supabase = await criarClienteSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()

  // 1. O QUE FAZ: Busca a van vinculada ao motorista logado.
  // POR QUE: A RF002 exige que ele não inicie a operação com dados fantasmas da frota.
  // Se não encontrar, 'veiculo' será nulo e o 'Bloqueio Fraco' será ativado.
  const { data: veiculo } = await supabase
    .from('veiculos')
    .select('id, placa, capacidade_assentos')
    .eq('motorista_id', user?.id)
    .single()

  // Buscar o nome real do usuário no banco de dados (tabela usuarios)
  const { data: perfilUsuario } = await supabase
    .from('usuarios')
    .select('nome')
    .eq('id', user?.id)
    .single()

  const nomeMotorista = perfilUsuario?.nome || 'Sem Nome'

  const temVeiculoAtivo = Boolean(veiculo?.id)
  const bloqueioFraco = !veiculo

  // 2. O QUE FAZ: Busca a lista de passageiros alocados NA VAN DESSE MOTORISTA PARA HOJE.
  // POR QUE: O Cérebro Matemático roda nos bastidores e salva o veiculo_id. O app do
  // motorista agora é burro, ele só precisa ler o que foi mandado pra ele.
  let passageiros: any[] = []

  if (!bloqueioFraco && veiculo) {
    const hoje = new Date().toISOString().split('T')[0]

      // Executa a query pedindo os passageiros para hoje
      // .gte e .lte criam um "range" (de meia noite às 23:59 de hoje)
      const { data: reservasMotorista } = await supabase
        .from('reservas')
        .select(`
          id,
          passageiro_id,
          data_viagem,
          ponto_embarque_id,
          status,
          grade_horario_id,
          usuarios (id, nome),
          pontos_embarque (nome, latitude, longitude),
          grade_horarios (direcao, horario_saida)
        `)
        .eq('veiculo_id', veiculo.id) // O Cérebro Matemático amarrou a van na reserva
        .gte('data_viagem', hoje) // Permite ver todas as viagens confirmadas daqui para frente
        .in('status', ['CONFIRMADA', 'ANDAMENTO']) // Ignora reservas canceladas ou pendentes
      .order('data_viagem', { ascending: true })

    // Simulando o checkins_auditoria que o usuário disse ter criado:
    // (Para manter didático, vamos buscar os checkins em uma query separada,
    // já que o Supabase/PostgREST às vezes se perde em joins triplos dependendo de como a tabela foi criada manual)
    if (reservasMotorista && reservasMotorista.length > 0) {
      const { data: checkins } = await supabase
        .from('checkins_auditoria')
        .select('reserva_id, tipo')
        .eq('motorista_id', user?.id)

      passageiros = reservasMotorista.map(r => ({
        ...r,
        checkins_auditoria: checkins?.filter(c => c.reserva_id === r.id) || []
      }))
    }
  }

  return (
    <div>
      {/* Componente Invisível que transmite o GPS a cada 10 min */}
      {!bloqueioFraco && <RastreadorGPS veiculoId={veiculo.id} />}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 className={styles.title} style={{ margin: 0 }}>Painel do Motorista - {nomeMotorista}</h1>
        {user?.id && <Sininho usuarioId={user.id} />}
      </div>

      {/* BLOQUEIO FRACO: O Alerta Crítico */}
      {bloqueioFraco && (
        <div style={{ backgroundColor: '#fee2e2', color: '#b91c1c', padding: '1rem', borderRadius: '12px', marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <div className={styles.card} style={{ textAlign: 'center', color: '#b91c1c', backgroundColor: '#fee2e2' }}>
            <p style={{ margin: 0, fontSize: '0.9rem' }}>Você não pode realizar check-ins ou iniciar a corrida porque seu Transporte não está cadastrado.</p>
          </div>  <Link href="/motorista/veiculo" className={styles.btnPrimary} style={{ backgroundColor: '#b91c1c', color: '#ffffff', textDecoration: 'none', padding: '0.5rem', marginTop: '0.5rem' }}>
            Cadastrar Veículo Agora
          </Link>
        </div>
      )}

      {!bloqueioFraco && (
        <div style={{ marginBottom: '1rem', padding: '0.5rem 1rem', backgroundColor: '#f3f4f6', borderRadius: '8px', display: 'inline-block', fontSize: '0.85rem', color: '#4b5563' }}>
          Transporte logado: <strong style={{ color: '#000' }}>{veiculo.placa}</strong> ({veiculo.capacidade_assentos} lugares)
        </div>
      )}

      {/* LISTA DE PASSAGEIROS E AUDITORIA */}
      {(!passageiros || passageiros.length === 0) ? (
        <div className={styles.card} style={{ textAlign: 'center', color: '#4b5563' }}>
          Nenhum passageiro alocado para você nesta faixa de horário.
        </div>
      ) : (
        (() => {
          // Ordenar cronologicamente combinando Data + Horário
          const passageirosOrdenados = [...passageiros].sort((a, b) => {
            const horaA = Array.isArray(a.grade_horarios) ? a.grade_horarios[0]?.horario_saida : (a.grade_horarios as any)?.horario_saida
            const horaB = Array.isArray(b.grade_horarios) ? b.grade_horarios[0]?.horario_saida : (b.grade_horarios as any)?.horario_saida
            const dataA = new Date(`${a.data_viagem}T${horaA || '00:00:00'}`)
            const dataB = new Date(`${b.data_viagem}T${horaB || '00:00:00'}`)
            return dataA.getTime() - dataB.getTime()
          })

          // Agrupar por rota (Data + Direção + Horário)
          const rotasMap = new Map<string, any[]>()
          for (const p of passageirosOrdenados) {
            const dir = Array.isArray(p.grade_horarios) ? p.grade_horarios[0]?.direcao : (p.grade_horarios as any)?.direcao || 'IDA'
            // 3. O QUE FAZ: Agrupa as reservas (viagens) usando a Direção, Horário e Data como "Chave".
            // POR QUE: O motorista não faz "1 viagem por passageiro". Ele faz "1 Rota" que leva N passageiros.
            // Precisamos empilhar todos que vão na mesma hora e mesma direção dentro de um único bloco no HTML.
            const hora = Array.isArray(p.grade_horarios) ? p.grade_horarios[0]?.horario_saida : (p.grade_horarios as any)?.horario_saida
            const dataBr = new Date(p.data_viagem).toLocaleDateString('pt-BR', { timeZone: 'UTC' })
            const title = `${dataBr} - Sentido ${dir} (${hora ? hora.substring(0, 5) : '18:00'})`
            
            if (!rotasMap.has(title)) {
              rotasMap.set(title, [])
            }
            rotasMap.get(title)!.push(p)
          }

          const rotasComponents = Array.from(rotasMap.entries()).map(([tituloDaRota, listaDePassageiros]) => {
            const rotaData = listaDePassageiros[0].data_viagem
            const rotaDir = Array.isArray(listaDePassageiros[0].grade_horarios) ? listaDePassageiros[0].grade_horarios[0]?.direcao : (listaDePassageiros[0].grade_horarios as any)?.direcao || 'IDA'
            const rotaHora = Array.isArray(listaDePassageiros[0].grade_horarios) ? listaDePassageiros[0].grade_horarios[0]?.horario_saida : (listaDePassageiros[0].grade_horarios as any)?.horario_saida

            return (
              <div key={tituloDaRota} style={{ marginBottom: '2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #e5e7eb', paddingBottom: '0.5rem', marginBottom: '1rem' }}>
                  <h2 style={{ fontSize: '1.2rem', color: '#000000', margin: 0 }}>
                    {tituloDaRota}
                  </h2>
                  <form action={finalizarCorrida}>
                    <input type="hidden" name="data_viagem" value={rotaData} />
                    <input type="hidden" name="veiculo_id" value={veiculo?.id} />
                    <input type="hidden" name="direcao" value={rotaDir} />
                    <input type="hidden" name="horario" value={rotaHora} />
                    <button type="submit" style={{ backgroundColor: '#2563eb', color: 'white', border: 'none', borderRadius: '4px', padding: '0.5rem 1rem', fontSize: '0.9rem', fontWeight: 'bold', cursor: 'pointer' }}>
                      🏁 Finalizar Corrida
                    </button>
                  </form>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {listaDePassageiros.map((p: any) => {
                    const dir = Array.isArray(p.grade_horarios) ? p.grade_horarios[0]?.direcao : (p.grade_horarios as any)?.direcao || 'IDA'
                    const jaEmbarcou = p.checkins_auditoria.some((c: any) => c.tipo === dir)

                    return (
                      <div key={p.id} className={styles.card}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong style={{ fontSize: '1.1rem', color: '#000' }}>{p.usuarios.nome}</strong>
                          <span style={{ fontSize: '0.8rem', background: '#e5e7eb', color: '#4b5563', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                            {p.pontos_embarque?.nome || 'Ponto Padrão'}
                          </span>
                        </div>

                        <div style={{ marginTop: '0.5rem' }}>
                          {jaEmbarcou ? (
                            <div style={{ backgroundColor: '#dcfce3', color: '#166534', padding: '0.5rem', borderRadius: '8px', textAlign: 'center', fontSize: '0.9rem', fontWeight: 'bold' }}>
                              ✓ A Bordo
                            </div>
                          ) : (
                            !bloqueioFraco && (
                              <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <div style={{ flex: 1 }}>
                                  <ArrastarParaCheckin reservaId={p.id} tipo={dir} />
                                </div>
                                <form action={registrarFalta}>
                                  <input type="hidden" name="reserva_id" value={p.id} />
                                  <button type="submit" style={{ backgroundColor: '#fee2e2', color: '#b91c1c', border: 'none', borderRadius: '8px', padding: '0 1rem', height: '100%', fontWeight: 'bold', cursor: 'pointer' }}>
                                    Faltou
                                  </button>
                                </form>
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })

          const passageirosIda = passageirosOrdenados.filter(p => {
            const dir = Array.isArray(p.grade_horarios) ? p.grade_horarios[0]?.direcao : (p.grade_horarios as any)?.direcao || 'IDA'
            return dir === 'IDA'
          })
          const passageirosVolta = passageirosOrdenados.filter(p => {
            const dir = Array.isArray(p.grade_horarios) ? p.grade_horarios[0]?.direcao : (p.grade_horarios as any)?.direcao || 'IDA'
            return dir === 'VOLTA'
          })

          const rotaData = passageirosOrdenados.length > 0 ? passageirosOrdenados[0].data_viagem : new Date().toISOString().split('T')[0]

          return (
            <>
              {rotasComponents}

              <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem', borderTop: '2px solid #e5e7eb', paddingTop: '1rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#0f172a' }}>Mensageria (Painel do Transporte)</h3>

                {passageirosIda.length > 0 && (
                  <FormMensagemDirecionada
                    remetenteNome={nomeMotorista}
                    destinatarios={passageirosIda.map((p: any) => ({
                      id: p.usuarios?.id || p.id,
                      nome: p.usuarios?.nome || 'Passageiro'
                    }))}
                    titulo="Mensagens da Viagem (IDA)"
                    contexto={`rota_${rotaData}_${veiculo?.id}_IDA`}
                  />
                )}

                {passageirosVolta.length > 0 && (
                  <FormMensagemDirecionada
                    remetenteNome={nomeMotorista}
                    destinatarios={passageirosVolta.map((p: any) => ({
                      id: p.usuarios?.id || p.id,
                      nome: p.usuarios?.nome || 'Passageiro'
                    }))}
                    titulo="Mensagens da Viagem (VOLTA)"
                    contexto={`rota_${rotaData}_${veiculo?.id}_VOLTA`}
                  />
                )}
              </div>
            </>
          )
        })()
      )}
    </div>
  )
}
