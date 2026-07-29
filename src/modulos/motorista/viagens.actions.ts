'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { criarClienteSupabaseServer } from '../../compartilhado/supabase/server'

/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Registra fisicamente que o passageiro embarcou na van.
 * POR QUE: (RF008 - Auditoria de Presença). É o núcleo do controle de vagas.
 * Precisamos cruzar a intenção com a realidade.
 * -----------------------------------------------------------------------------
 */
export async function fazerCheckin(formData: FormData) {
  const reserva_id = formData.get('reserva_id') as string
  const tipo = formData.get('tipo') as string // IDA ou VOLTA

  if (!reserva_id || !tipo) return;

  const supabase = await criarClienteSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return;

  // Insere o checkin na tabela de auditoria
  await supabase
    .from('checkins_auditoria')
    .insert({
      reserva_id,
      motorista_id: user.id,
      tipo
    })

  // Atualiza o status da reserva para ANDAMENTO garantindo que a corrida aconteceu
  await supabase
    .from('reservas')
    .update({ status: 'ANDAMENTO' })
    .eq('id', reserva_id)

  // Atualiza a interface da lista
  revalidatePath('/motorista')
}

/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Cancela a corrida do passageiro se ele não aparecer (No-Show).
 * POR QUE: Libera a logística e mantém o relatório fiel à realidade.
 * -----------------------------------------------------------------------------
 */
export async function registrarFalta(formData: FormData) {
  const reserva_id = formData.get('reserva_id') as string

  if (!reserva_id) return;

  const supabase = await criarClienteSupabaseServer()
  
  // Atualiza o status da reserva para CANCELADA (No-Show)
  await supabase
    .from('reservas')
    .update({ status: 'CANCELADA' })
    .eq('id', reserva_id)

  revalidatePath('/motorista')
}

/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Finaliza a corrida inteira. Muda ANDAMENTO -> ENCERRADA e CONFIRMADA -> CANCELADA.
 * POR QUE: Limpa a tela do motorista e consolida os dados no dashboard.
 * -----------------------------------------------------------------------------
 */
export async function finalizarCorrida(formData: FormData) {
  const data_viagem = formData.get('data_viagem') as string
  const veiculo_id = formData.get('veiculo_id') as string
  const direcao = formData.get('direcao') as string
  const horario = formData.get('horario') as string

  if (!data_viagem || !veiculo_id || !direcao || !horario) return;

  const supabase = await criarClienteSupabaseServer()

  // 1. Busca todas as reservas dessa viagem específica
  const { data: reservas } = await supabase
    .from('reservas')
    .select('id, status, grade_horarios!inner(direcao, horario_saida)')
    .eq('data_viagem', data_viagem)
    .eq('veiculo_id', veiculo_id)
    .in('status', ['CONFIRMADA', 'ANDAMENTO'])
    .eq('grade_horarios.direcao', direcao)
    .eq('grade_horarios.horario_saida', horario)

  const agora = new Date().toISOString()

  if (reservas && reservas.length > 0) {
    for (const r of reservas) {
      if (r.status === 'ANDAMENTO') {
        // Estava a bordo -> Viagem finalizada
        await supabase.from('reservas').update({ status: 'ENCERRADA', data_encerramento: agora }).eq('id', r.id)
      } else if (r.status === 'CONFIRMADA') {
        // Não embarcou -> No Show
        await supabase.from('reservas').update({ status: 'CANCELADA', data_encerramento: agora }).eq('id', r.id)
      }
    }
  }

  revalidatePath('/motorista')
}

