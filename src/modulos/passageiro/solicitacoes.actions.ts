'use server'

/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Actions de servidor exclusivas para o Passageiro (Professor/Temporário).
 * POR QUE: Protege as inserções no banco garantindo que o usuário só consiga
 * solicitar ou cancelar vagas vinculadas ao próprio ID dele.
 * -----------------------------------------------------------------------------
 */

import { redirect } from 'next/navigation'
import { criarClienteSupabaseServer } from '../../compartilhado/supabase/server'
import { revalidatePath } from 'next/cache'
import { recalcularAlocacaoFrota } from '../motorista/motor_alocacao'
export async function solicitarVagaAdHoc(formData: FormData) {
  const ponto_embarque_id = formData.get('ponto_embarque_id') as string
  const grade_horario_id = formData.get('grade_horario_id') as string
  const data_viagem = formData.get('data_viagem') as string
  const observacao = formData.get('observacao') as string

  if (!ponto_embarque_id || !grade_horario_id || !data_viagem) {
    redirect('/app/solicitar?erro=Preencha todos os campos obrigatórios.')
  }

  // Trava de segurança: Bloqueia solicitação pro mesmo dia ou dias anteriores.
  // Somente D+1 em diante.
  const hoje = new Date().toISOString().split('T')[0]
  if (data_viagem <= hoje) {
    redirect('/app/solicitar?erro=A data da viagem precisa ser planejada com pelo menos 1 dia de antecedência.')
  }

  const supabase = await criarClienteSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/entrar')
  }

  // Trava de Duplicidade: Impede marcar a mesma viagem duas vezes
  const { data: reservaExistente } = await supabase
    .from('reservas')
    .select('id')
    .eq('passageiro_id', user.id)
    .eq('data_viagem', data_viagem)
    .eq('grade_horario_id', grade_horario_id)
    .neq('status', 'CANCELADA_NOSHOW')
    .maybeSingle()

  if (reservaExistente) {
    redirect('/app/solicitar?erro=Você já possui uma solicitação ou reserva ativa para esta mesma data e horário.')
  }

  /**
   * ============================================================================
   * 🧠 INÍCIO DO ALGORITMO DE VALIDAÇÃO (O CÉREBRO MATEMÁTICO)
   * ============================================================================
   * O QUE FAZ: 
   * Esta seção cruza a solicitação atual do professor com a "Rotina Padrão" 
   * que o Administrador definiu para ele. Se bater, a viagem é pré-aprovada.
   * 
   * POR QUE: 
   * Elimina o trabalho humano do Admin. Se o professor já tem direito a ir 
   * na Terça-feira às 18h, e ele está solicitando exatamente isso (por algum 
   * motivo, como o cron não ter rodado ou ele ter cancelado sem querer), 
   * o sistema deve aprovar automaticamente. Se ele pedir algo fora desse padrão 
   * (Ad-Hoc), o sistema trava e joga para aprovação manual (PENDENTE).
   * ============================================================================
   */

  // PASSO 1: Busca a rotina (Dias Previstos e Horários) do professor no banco
  const { data: rotina } = await supabase
    .from('professores_rotina')
    .select('*')
    .eq('passageiro_id', user.id)
    .maybeSingle()

  // PASSO 2: Converte a Data Escolhida para o Dia da Semana (Seg, Ter, Qua...)
  // 'T12:00:00Z' é injetado para forçar o fuso horário neutro (UTC) e evitar que 
  // o JavaScript mude o dia por causa do GMT-3 (Fuso do Brasil).
  const dateObj = new Date(data_viagem + 'T12:00:00Z')

  // getUTCDay() retorna um número (0 = Domingo, 1 = Segunda, etc).
  // O array abaixo mapeia esse número diretamente para o nome da coluna no banco.
  const diasSemanaMap = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab']
  const diaDaSemanaSelecionado = diasSemanaMap[dateObj.getUTCDay()]

  // PASSO 3: Define o Status Base.
  // Assumimos que o professor está pedindo algo FORA da rotina até que se prove o contrário.
  // PENDENTE = Vai aparecer no painel do Admin para aprovação manual.
  let statusCalculado = 'PENDENTE'

  // PASSO 4: Executa a Regra de Decisão se o professor tiver uma rotina cadastrada
  if (rotina) {
    // 4.1 Verifica se o dia escolhido (ex: 'ter') está marcado como TRUE na rotina dele
    const temDiaNaRotina = rotina[diaDaSemanaSelecionado] === true

    // 4.2 Verifica se o Horário escolhido é exatamente o horário padrão dele de IDA ou VOLTA
    const bateComHorario = (grade_horario_id === rotina.grade_horario_id_ida || grade_horario_id === rotina.grade_horario_id_volta)

    // Se o dia estiver certo E o horário estiver certo, o Cérebro Matemático aprova!
    if (temDiaNaRotina && bateComHorario) {
      statusCalculado = 'RESERVADA' // O sistema diz: "Tudo certo, já reservei sua vaga."
    }
  }

  // PASSO 5: Salva a Solicitação / Reserva no Banco de Dados com o status calculado.
  const { error } = await supabase
    .from('reservas')
    .insert({
      passageiro_id: user.id,
      ponto_embarque_id,
      grade_horario_id,
      data_viagem,
      status: statusCalculado,
      observacao_passageiro: observacao || null
    })

  if (error) {
    console.error('Erro ao solicitar ad hoc:', error.message)
    redirect('/app/solicitar?erro=Falha ao registrar solicitação.')
  }

  revalidatePath('/app')
  redirect('/app?sucesso=Solicitação enviada ao Administrador!')
}

