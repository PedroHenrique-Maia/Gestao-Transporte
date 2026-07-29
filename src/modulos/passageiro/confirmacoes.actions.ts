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
/**
 * ============================================================================
 * 🧠 PREVENÇÃO DE OVERBOOKING (CÉREBRO MATEMÁTICO - LIMITE DE VAGAS)
 * ============================================================================
 * O QUE FAZ: 
 * Permite que um passageiro confirme presença ("Eu vou") na manhã da viagem.
 * Antes de mudar o status para 'CONFIRMADA', calcula a capacidade total da frota 
 * e verifica se o número de pessoas que já confirmaram não estourou o limite.
 * 
 * POR QUE: 
 * Cumpre o requisito exato de "cálculo automático da quantidade de veículos 
 * necessária para atender às confirmações". Se só existem 4 vagas na frota,
 * o sistema aceita infinitas solicitações 'RESERVADA', mas atua como um funil rígido 
 * na hora do "First Come, First Served". O 5º passageiro tomará block!
 * 
 * ACID / CONCORRÊNCIA: 
 * Em sistemas de alta escala, usaríamos 'SELECT FOR UPDATE' ou RPC no banco para 
 * evitar "Race Conditions" (duas pessoas clicando no mesmo milissegundo).
 * Aqui fazemos a verificação linear para fins didáticos da arquitetura.
 * ============================================================================
 */
export async function confirmarReserva(formData: FormData) {
  const reserva_id = formData.get('id') as string

  if (!reserva_id) redirect('/app?erro=ID da reserva não encontrado.')

  const supabase = await criarClienteSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/entrar')

  // 1. Busca os detalhes da reserva que está tentando ser confirmada
  const { data: reservaAtual } = await supabase
    .from('reservas')
    .select('data_viagem, grade_horario_id, grade_horarios(direcao)')
    .eq('id', reserva_id)
    .single()

  if (!reservaAtual) redirect('/app?erro=Reserva não existe.')

  // 2. Calcula a CAPACIDADE MÁXIMA TOTAL DA FROTA (Soma dos lugares de todos os veículos)
  // Nota: Isso é dinâmico. Se cadastrarem mais veículos, a capacidade sobe na hora!
  const { data: veiculos } = await supabase
    .from('veiculos')
    .select('capacidade_assentos')

  const capacidadeTotal = veiculos?.reduce((acc, v) => acc + Number(v.capacidade_assentos), 0) || 0

  if (capacidadeTotal === 0) {
    redirect('/app?erro=Nenhum veículo cadastrado no sistema. Impossível confirmar.')
  }

  // 3. Calcula a OCUPAÇÃO ATUAL GLOBAL (Requer Bypass do RLS com Admin Client)
  const { criarClienteSupabaseAdmin } = await import('../../compartilhado/supabase/admin')
  const supabaseAdmin = criarClienteSupabaseAdmin()

  const direcao = Array.isArray(reservaAtual.grade_horarios)
    ? reservaAtual.grade_horarios[0]?.direcao
    : (reservaAtual.grade_horarios as any)?.direcao

  const { data: reservasDoDia } = await supabaseAdmin
    .from('reservas')
    .select('id, grade_horarios(direcao)')
    .eq('data_viagem', reservaAtual.data_viagem)
    .eq('status', 'CONFIRMADA')

  const vagasOcupadas = reservasDoDia?.filter(r => {
    const dir = Array.isArray(r.grade_horarios) ? r.grade_horarios[0]?.direcao : (r.grade_horarios as any)?.direcao
    return dir === direcao
  }).length || 0

  // 4. A TRAVA MATEMÁTICA (Overbooking Block)
  if ((vagasOcupadas || 0) >= capacidadeTotal) {
    redirect(`/app?erro=Limite atingido! Todas as ${capacidadeTotal} vagas já foram preenchidas por quem confirmou antes.`)
  }

  // 5. Se passou pela trava, confirma a reserva! Recorda a hora exata.
  const { error } = await supabase
    .from('reservas')
    .update({ status: 'CONFIRMADA', data_confirmacao: new Date().toISOString() })
    .eq('id', reserva_id)

  if (error) {
    redirect(`/app?erro=Falha ao confirmar presença: ${error.message}`)
  }

  // 6. Recalcula a alocação das Vans (O Motor Matemático)
  if (direcao) {
    await recalcularAlocacaoFrota(reservaAtual.data_viagem, direcao)
  }

  // 7. Busca a Van que foi alocada e Notifica o Motorista
  const { data: reservaAlocada } = await supabaseAdmin
    .from('reservas')
    .select('veiculo_id, usuarios!inner(nome)')
    .eq('id', reserva_id)
    .single()

  if (reservaAlocada && reservaAlocada.veiculo_id) {
    const { data: veiculo } = await supabaseAdmin
      .from('veiculos')
      .select('motorista_id')
      .eq('id', reservaAlocada.veiculo_id)
      .single()

    if (veiculo && veiculo.motorista_id) {
      const nomeProfessor = Array.isArray(reservaAlocada.usuarios) ? reservaAlocada.usuarios[0]?.nome : (reservaAlocada.usuarios as any)?.nome
      await supabaseAdmin.from('notificacoes').insert({
        usuario_id: veiculo.motorista_id,
        mensagem: `O professor ${nomeProfessor} confirmou presença na viagem (Vaga garantida).`
      })
    }
  }

  revalidatePath('/app')
  redirect('/app?sucesso=Presença confirmada! Seu assento está garantido.')
}

