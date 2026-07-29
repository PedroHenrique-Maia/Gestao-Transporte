import { criarClienteSupabaseServer } from '../../compartilhado/supabase/server'

/**
 * ============================================================================
 * 🧠 CÉREBRO MATEMÁTICO V2: ALOCAÇÃO DINÂMICA DE FROTA
 * ============================================================================
 * O QUE FAZ:
 * 1. Pega todas as reservas confirmadas de um dia e de uma grade.
 * 2. Ordena pela data/hora em que confirmaram (First Come, First Served).
 * 3. Pega os veículos ativos, priorizando os maiores (para otimizar combustível)
 *    e desempata pela senioridade do motorista (ID menor/código).
 * 4. Distribui os passageiros preenchendo 100% do Veículo 1, depois passa pro 2.
 * 5. SALVA a alocação (veiculo_id) na tabela de reservas, para que o Motorista 
 *    e o Professor possam consultar rapidamente depois.
 * 
 * IDA vs VOLTA (Regra de Fidelidade):
 * Se for uma grade de VOLTA, o sistema tenta priorizar que o professor volte
 * no MESMO CARRO em que ele foi.
 * ============================================================================
 */
export async function recalcularAlocacaoFrota(data_viagem: string, direcao: 'IDA' | 'VOLTA') {
  // Importação dinâmica do cliente Admin do Supabase (que possui bypass na Row Level Security)
  // POR QUE: Esse cálculo é executado pelo sistema em background. Precisamos
  // ler todos os dados sem nos importarmos com quem é o usuário logado agora.
  const { criarClienteSupabaseAdmin } = await import('../../compartilhado/supabase/admin')
  const supabaseAdmin = criarClienteSupabaseAdmin()

  /**
   * --------------------------------------------------------------------------
   * PASSO 1: BUSCAR A FILA DE PASSAGEIROS CONFIRMADOS DO DIA
   * --------------------------------------------------------------------------
   */
  // Fazemos uma query no banco buscando apenas reservas que estejam CONFIRMADAS
  // e na data informada. Ordenamos pelo timestamp (First Come, First Served).
  const { data: reservasBrutas } = await supabaseAdmin
    .from('reservas')
    .select('id, passageiro_id, data_confirmacao, grade_horarios(direcao)')
    .eq('data_viagem', data_viagem)
    .eq('status', 'CONFIRMADA')
    .order('data_confirmacao', { ascending: true })

  // O PostgREST (camada de API do Supabase) tem dificuldades com relacionamentos
  // Inner Join em tabelas 1-para-N. Portanto, fazemos o filtro de Direção em memória.
  // Se for array (devido ao join genérico do Supabase), pegamos o primeiro item.
  const reservas = reservasBrutas?.filter(r => {
    const dir = Array.isArray(r.grade_horarios) ? r.grade_horarios[0]?.direcao : (r.grade_horarios as any)?.direcao
    return dir === direcao
  })

  // Condição de parada (Early Return): Se não tem nenhuma reserva confirmada 
  // para essa direção e dia, não há sentido em rodar o algoritmo pesado de frota.
  if (!reservas || reservas.length === 0) return

  /**
   * --------------------------------------------------------------------------
   * PASSO 2: BUSCAR A FROTA DE VEÍCULOS E APLICAR CRITÉRIO DE PRIORIDADE
   * --------------------------------------------------------------------------
   */
  // O motor lógico precisa saber as peças que tem no tabuleiro. Buscamos as vans ativas.
  const { data: veiculosData } = await supabaseAdmin
    .from('veiculos')
    .select(`
      id, 
      capacidade_assentos,
      usuarios!inner(codigo)
    `)
  
  // Condição de parada: Se por algum motivo a instituição não tiver veículos 
  // ativos no banco, o motor de alocação morre aqui (para não crashar depois).
  if (!veiculosData || veiculosData.length === 0) return

  // Ordenação de Frota Customizada:
  // POR QUE: Para gastar menos gasolina (RF008). Nós sempre preferimos lotar 
  // os ônibus maiores antes de acionar as vans menores.
  const veiculos = veiculosData.sort((a, b) => {
    // 1º Critério de desempate: Capacidade do veículo (Ordem Decrescente)
    if (b.capacidade_assentos !== a.capacidade_assentos) {
      return b.capacidade_assentos - a.capacidade_assentos
    }
    // 2º Critério de desempate: Senioridade do Motorista. 
    // Se temos duas vans idênticas (ex: 15 lugares), quem dirige primeiro? 
    // Priorizamos o motorista com código menor (mais antigo na instituição).
    // @ts-ignore - Contornando tipagem imperfeita de joins no Supabase
    const codigoA = Array.isArray(a.usuarios) ? a.usuarios[0].codigo : a.usuarios.codigo
    // @ts-ignore
    const codigoB = Array.isArray(b.usuarios) ? b.usuarios[0].codigo : b.usuarios.codigo
    return codigoA - codigoB
  })

  // Inicializa a lista de quem precisa de carona e cria o array vazio de lugares definidos
  let passageirosPendentes = [...reservas]
  const alocacoes: { reservaId: string, veiculoId: string }[] = []

  /**
   * --------------------------------------------------------------------------
   * PASSO 3: REGRA DE NEGÓCIO DE FIDELIDADE (APENAS PARA ROTAS DE VOLTA)
   * --------------------------------------------------------------------------
   */
  // Se o professor veio com a Van A de manhã, por motivos sociais e de organização,
  // tentamos colocá-lo na mesma Van A para voltar (RF005 - Consistência de Grupo).
  if (direcao === 'VOLTA') {
    
    // Busca no banco onde cada professor estava sentado na IDA.
    const { data: reservasIdaBrutas } = await supabaseAdmin
      .from('reservas')
      .select('passageiro_id, veiculo_id, grade_horarios(direcao)')
      .eq('data_viagem', data_viagem)
      .eq('status', 'CONFIRMADA')
      .not('veiculo_id', 'is', null) // Só pega quem de fato teve van designada

    // Filtra novamente a direção em memória
    const reservasIda = reservasIdaBrutas?.filter(r => {
      const dir = Array.isArray(r.grade_horarios) ? r.grade_horarios[0]?.direcao : (r.grade_horarios as any)?.direcao
      return dir === 'IDA'
    })
    
    // Se realmente existiram viagens de IDA hoje...
    if (reservasIda && reservasIda.length > 0) {
      // Cria um Hash Map de O(1) vinculando Passageiro -> Veiculo da ida
      const mapaIda = new Map(reservasIda.map(r => [r.passageiro_id, r.veiculo_id]))
      
      // Iteramos veículo por veículo (já ordenados do maior pro menor)
      for (const v of veiculos) {
        let assentosLivres = v.capacidade_assentos // Começamos com a van vazia
        
        // Identificamos quem está na fila agora querendo voltar que JÁ ERA passageiro dessa van.
        const clientesFiéis = passageirosPendentes.filter(p => mapaIda.get(p.passageiro_id) === v.id)
        
        // Colocamos eles para dentro, um a um, garantindo que não estoura o limite da van
        for (const fiel of clientesFiéis) {
          if (assentosLivres > 0) {
            alocacoes.push({ reservaId: fiel.id, veiculoId: v.id }) // Alocado!
            assentosLivres-- // Subtrai uma cadeira livre
            
            // Retira o passageiro da "fila do relento", pois ele já entrou na van
            passageirosPendentes = passageirosPendentes.filter(p => p.id !== fiel.id)
          }
        }
      }
    }
  }

  /**
   * --------------------------------------------------------------------------
   * PASSO 4: ALOCAÇÃO NATURAL (FIRST-IN, FIRST-OUT)
   * --------------------------------------------------------------------------
   */
  // Aqui resolvemos a IDA (que não tem fidelidade) e as sobras da VOLTA 
  // (ex: gente que veio de táxi mas quer voltar de van).
  // Preenchemos os veículos rigorosamente um por um até o talo, antes de passar pro próximo.
  for (const v of veiculos) {
    // Calculamos quantas cadeiras restaram nesse veículo após a fase de fidelidade
    const ocupadosAqui = alocacoes.filter(a => a.veiculoId === v.id).length
    let assentosLivres = v.capacidade_assentos - ocupadosAqui

    // Enquanto tiver cadeira e tiver gente fora no frio...
    while (assentosLivres > 0 && passageirosPendentes.length > 0) {
      const passageiro = passageirosPendentes.shift()! // Tira da ponta da fila (o mais antigo)
      alocacoes.push({ reservaId: passageiro.id, veiculoId: v.id }) // Senta na cadeira
      assentosLivres-- // Diminui vaga
    }
  }

  /**
   * --------------------------------------------------------------------------
   * PASSO 5: TRATAMENTO DE OVERBOOKING (PUNIÇÃO DO SISTEMA)
   * --------------------------------------------------------------------------
   */
  // Se sobrou gente em `passageirosPendentes`, a matemática provou que
  // a faculdade vendeu mais passagens do que o número de assentos da frota inteira
  // naquele horário (overbooking pesado).
  // REGRA DE PROTEÇÃO: Rebaixamos esses clientes para 'PENDENTE'. Isso alerta a
  // Torre de Controle (Admin) visualmente e não deixa o passageiro com uma falsa
  // esperança de que terá carro.
  if (passageirosPendentes.length > 0) {
    for (const p of passageirosPendentes) {
      await supabaseAdmin
        .from('reservas')
        .update({ status: 'PENDENTE', veiculo_id: null })
        .eq('id', p.id)
    }
  }

  /**
   * --------------------------------------------------------------------------
   * PASSO 6: PERSISTÊNCIA BATCH NO BANCO DE DADOS
   * --------------------------------------------------------------------------
   */
  // Agora que toda a matemática em memória rodou e deu match entre Passageiro e Banco,
  // salvamos de fato no banco. Usamos um loop de Update simples (Num projeto 
  // gigantesco, usaríamos Supabase RPC para Bulk Update).
  for (const aloc of alocacoes) {
    await supabaseAdmin
      .from('reservas')
      .update({ veiculo_id: aloc.veiculoId }) // O passageiro finalmente sabe qual é seu carro
      .eq('id', aloc.reservaId)
  }
}

