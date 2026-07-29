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
 * 🛑 FLUXO DE DESISTÊNCIA (NO-SHOW ANTECIPADO)
 * ============================================================================
 * O QUE FAZ: 
 * Permite ao passageiro cancelar sua reserva ANTES da viagem.
 * 
 * POR QUE FAZ ASSIM:
 * Libera a vaga para outro professor que queira ir de carona (Ad-Hoc). 
 * Se o professor cancelar, avisamos o motorista e re-rodamos o Motor Matemático
 * para otimizar os lugares vagos.
 * ============================================================================
 */
export async function cancelarReserva(formData: FormData) {
  const reservaId = formData.get('id') as string

  if (!reservaId) {
    redirect('/app?erro=Reserva inválida.')
  }

  const supabase = await criarClienteSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/entrar')
  }

  // Precisamos saber dados da reserva para o recálculo antes de mudar o status
  const { data: reservaAntiga } = await supabase
    .from('reservas')
    .select('data_viagem, grade_horario_id, status, veiculo_id, usuarios!inner(nome), grade_horarios(direcao)')
    .eq('id', reservaId)
    .single()

  const { error } = await supabase
    .from('reservas')
    .update({
      status: 'CANCELADA_NOSHOW',
      veiculo_id: null,
      data_cancelamento: new Date().toISOString()
    })
    .eq('id', reservaId)
    .eq('passageiro_id', user.id) // Reforço de segurança no nível do código

  if (error) {
    console.error('Erro ao cancelar:', error.message)
    redirect('/app?erro=Falha ao cancelar viagem.')
  }

  if (reservaAntiga && reservaAntiga.status === 'CONFIRMADA') {
    // 1. Notifica o motorista da vaga liberada
    if (reservaAntiga.veiculo_id) {
      const { criarClienteSupabaseAdmin } = await import('../../compartilhado/supabase/admin')
      const supabaseAdmin = criarClienteSupabaseAdmin()

      const { data: veiculo } = await supabaseAdmin
        .from('veiculos')
        .select('motorista_id')
        .eq('id', reservaAntiga.veiculo_id)
        .single()

      if (veiculo && veiculo.motorista_id) {
        const nomeProfessor = Array.isArray(reservaAntiga.usuarios) ? reservaAntiga.usuarios[0]?.nome : (reservaAntiga.usuarios as any)?.nome
        await supabaseAdmin.from('notificacoes').insert({
          usuario_id: veiculo.motorista_id,
          mensagem: `O professor ${nomeProfessor} cancelou a viagem (Vaga liberada).`
        })
      }
    }

    // 2. Recalcula a alocação matemática
    const direcao = Array.isArray(reservaAntiga.grade_horarios)
      ? reservaAntiga.grade_horarios[0]?.direcao
      : (reservaAntiga.grade_horarios as any)?.direcao

    if (direcao) {
      await recalcularAlocacaoFrota(reservaAntiga.data_viagem, direcao)
    }
  }

  revalidatePath('/app')
  redirect('/app?sucesso=Viagem cancelada com sucesso.')
}

