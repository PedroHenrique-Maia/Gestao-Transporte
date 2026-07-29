import { criarClienteSupabaseServer } from '../../compartilhado/supabase/server'

export type LinhaRaioX = {
  id_linha: string
  data: string
  veiculo_id: string
  placa: string
  motorista_id: string
  motorista_nome: string
  capacidade: number
  ocupacaoIda: number
  ocupacaoVolta: number
  passageirosIda: { id: string, nome: string }[]
  passageirosVolta: { id: string, nome: string }[]
}

/**
 * ============================================================================
 * 📊 MOTOR DE ANALYTICS - RAIO-X DA FROTA
 * ============================================================================
 * O QUE FAZ:
 * Esta função é o coração do Painel de Controle (Torre de Controle). Ela busca
 * as reservas confirmadas de um período (D-30 até D+15) e as cruza com a
 * frota atual de veículos para construir as linhas da Tabela de Raio-X.
 * 
 * POR QUE FAZ ASSIM:
 * Em vez de mandar milhares de reservas soltas para a tela (o que deixaria o
 * navegador lento e confuso), nós processamos tudo aqui no Back-end (Server).
 * Agrupamos as informações por "Data + Veículo", criando uma estrutura de 
 * dados enxuta (`LinhaRaioX`). Assim, o Front-end só precisa desenhar a tabela, 
 * sem fazer esforço matemático. Isso é um padrão excelente de separação de 
 * responsabilidades (BFF - Backend For Frontend).
 * ============================================================================
 */
export async function obterRaioXDaFrota(): Promise<LinhaRaioX[]> {
  const supabase = await criarClienteSupabaseServer()

  /**
   * --------------------------------------------------------------------------
   * PASSO 1: MAPEAMENTO DA FROTA ATIVA
   * --------------------------------------------------------------------------
   * O QUE FAZ: Busca todos os veículos que estão ativos no banco.
   * POR QUE: Para sabermos qual é a nossa capacidade total diária. Mesmo que
   * um veículo não tenha nenhuma reserva no dia, ele precisa aparecer na
   * tabela com "Zero passageiros" para mostrar que está ocioso.
   */
  const { data: veiculos } = await supabase
    .from('veiculos')
    .select(`
      id,
      placa,
      capacidade_assentos,
      motorista_id,
      usuarios(nome)
    `)
  
  if (!veiculos || veiculos.length === 0) return []

  /**
   * --------------------------------------------------------------------------
   * PASSO 2: DEFINIÇÃO DA JANELA DE TEMPO (D-30 a D+15)
   * --------------------------------------------------------------------------
   * O QUE FAZ: Calcula as datas limite para a consulta no banco.
   * POR QUE: Não queremos carregar reservas de 2 anos atrás e travar o 
   * sistema. Limitamos a janela para 30 dias no passado (histórico recente) 
   * e 15 dias no futuro (projeção).
   */
  const hoje = new Date()
  
  const inicio = new Date()
  inicio.setDate(inicio.getDate() - 30)
  const isoInicio = inicio.toISOString().split('T')[0]

  const fim = new Date()
  fim.setDate(fim.getDate() + 15)
  const isoFim = fim.toISOString().split('T')[0]

  /**
   * --------------------------------------------------------------------------
   * PASSO 3: BUSCA DAS RESERVAS CONFIRMADAS
   * --------------------------------------------------------------------------
   * O QUE FAZ: Traz as reservas da janela de tempo que têm um veículo 
   * atribuído e que não estão canceladas/pendentes.
   * POR QUE: Queremos montar o Raio-X real da frota. Se está pendente, não
   * afeta a capacidade oficial da van ainda. Usamos JOIN (`grade_horarios`, 
   * `usuarios`) para já trazer o nome e direção de uma só vez (Performance).
   */
  const { data: reservas } = await supabase
    .from('reservas')
    .select(`
      id,
      data_viagem,
      veiculo_id,
      passageiro_id,
      grade_horarios(direcao),
      usuarios(nome)
    `)
    .gte('data_viagem', isoInicio)
    .lte('data_viagem', isoFim)
    .in('status', ['CONFIRMADA', 'ANDAMENTO', 'ENCERRADA'])
    .not('veiculo_id', 'is', null)

  // Usamos um Map para agrupar facilmente as viagens pela chave única: "DATA_VEICULO"
  const mapa = new Map<string, LinhaRaioX>()

  /**
   * --------------------------------------------------------------------------
   * PASSO 4: PRÉ-PREENCHIMENTO DO DIA DE HOJE
   * --------------------------------------------------------------------------
   * O QUE FAZ: Injeta no Map todos os veículos ativos para o dia de HOJE.
   * POR QUE: Se uma van estiver vazia hoje, ela não retornaria no SQL de
   * reservas. Ao injetar manualmente, garantimos que o Admin verá que a Van
   * existe e está vazia hoje.
   */
  const hojeIso = hoje.toISOString().split('T')[0]
  for (const v of veiculos) {
    const key = `${hojeIso}_${v.id}`
    mapa.set(key, {
      id_linha: key,
      data: hojeIso,
      veiculo_id: v.id,
      placa: v.placa,
      motorista_id: v.motorista_id || '',
      // @ts-ignore
      motorista_nome: v.usuarios?.nome || 'Motorista Desconhecido',
      capacidade: v.capacidade_assentos,
      ocupacaoIda: 0,
      ocupacaoVolta: 0,
      passageirosIda: [],
      passageirosVolta: []
    })
  }

  /**
   * --------------------------------------------------------------------------
   * PASSO 5: PROCESSAMENTO E AGRUPAMENTO (O "REDUCE" MANUAL)
   * --------------------------------------------------------------------------
   * O QUE FAZ: Itera sobre todas as reservas, descobre a qual "Data+Veículo" 
   * ela pertence, e soma +1 na ocupação, além de guardar o nome do passageiro.
   * POR QUE: O banco relacional devolve linhas planas. Nós precisamos de 
   * um formato estruturado (lista de passageiros de ida, lista da volta) para
   * a tabela exibir as caixinhas e enviar mensagens direcionadas facilmente.
   */
  if (reservas) {
    for (const r of reservas) {
      if (!r.veiculo_id) continue

      const key = `${r.data_viagem}_${r.veiculo_id}`
      
      // Se a chave não existir, inicializamos ela com os dados do veículo
      if (!mapa.has(key)) {
        const vInfo = veiculos.find(v => v.id === r.veiculo_id)
        if (!vInfo) continue

        mapa.set(key, {
          id_linha: key,
          data: r.data_viagem,
          veiculo_id: vInfo.id,
          placa: vInfo.placa,
          motorista_id: vInfo.motorista_id || '',
          // @ts-ignore
          motorista_nome: vInfo.usuarios?.nome || 'Motorista Desconhecido',
          capacidade: vInfo.capacidade_assentos,
          ocupacaoIda: 0,
          ocupacaoVolta: 0,
          passageirosIda: [],
          passageirosVolta: []
        })
      }

      const linha = mapa.get(key)!
      
      // Determina a direção (Ida ou Volta) baseado no relacionamento da grade
      let direcao = 'IDA'
      if (r.grade_horarios) {
        if (Array.isArray(r.grade_horarios)) {
          direcao = r.grade_horarios[0]?.direcao || 'IDA'
        } else {
          direcao = (r.grade_horarios as any).direcao || 'IDA'
        }
      }

      // @ts-ignore
      const nomePassageiro = r.usuarios?.nome || 'Passageiro'

      // Soma a métrica correspondente
      if (direcao === 'IDA') {
        linha.ocupacaoIda++
        linha.passageirosIda.push({ id: r.passageiro_id, nome: nomePassageiro })
      } else {
        linha.ocupacaoVolta++
        linha.passageirosVolta.push({ id: r.passageiro_id, nome: nomePassageiro })
      }
    }
  }

  /**
   * --------------------------------------------------------------------------
   * PASSO 6: ORDENAÇÃO E RETORNO
   * --------------------------------------------------------------------------
   * O QUE FAZ: Converte o Map para Array e ordena por Data (mais recentes
   * primeiro) e depois por Placa do Veículo.
   * POR QUE: Para garantir que, na visão da Tabela, a linha do tempo seja
   * sempre consistente e os veículos fiquem agrupados de forma organizada.
   */
  return Array.from(mapa.values()).sort((a, b) => {
    if (a.data !== b.data) return b.data.localeCompare(a.data)
    return a.placa.localeCompare(b.placa)
  })
}

