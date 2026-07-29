'use server'

import { criarClienteSupabaseServer } from '../../compartilhado/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { createClient } from '@supabase/supabase-js'

/**
 * ============================================================================
 * 🛠️ APROVAÇÃO MANUAL PELO ADMINISTRADOR
 * ============================================================================
 * O QUE FAZ: 
 * Recebe o ID de uma solicitação que estava 'PENDENTE' (ou seja, que o 
 * Validador Automático barrou por ser Ad-Hoc) e muda seu status para 'RESERVADA'.
 * 
 * POR QUE: 
 * O sistema foi desenhado com o Cérebro Matemático para aprovar o que é rotina.
 * Quando não é rotina (ex: um professor quer ir na quarta de manhã, mas a grade 
 * dele só diz quarta à noite), o sistema bloqueia e deixa a decisão final humana.
 * Ao aprovar, o status vira RESERVADA, entrando no fluxo normal de "aguardar 
 * a confirmação matinal do passageiro" (que mudará para CONFIRMADA).
 * ============================================================================
 */
export async function aprovarAdHoc(formData: FormData) {
  const id = formData.get('id') as string
  
  const supabase = await criarClienteSupabaseServer()
  const { criarClienteSupabaseAdmin } = await import('../../compartilhado/supabase/admin')
  const supabaseAdmin = criarClienteSupabaseAdmin()

  // 1. Busca os dados da reserva sendo aprovada
  const { data: reservaAtual } = await supabaseAdmin
    .from('reservas')
    .select('data_viagem, grade_horarios(direcao)')
    .eq('id', id)
    .single()

  if (!reservaAtual) redirect('/dashboard/aprovacoes?erro=Reserva não encontrada')

  const direcao = Array.isArray(reservaAtual.grade_horarios) 
    ? reservaAtual.grade_horarios[0]?.direcao 
    : (reservaAtual.grade_horarios as any)?.direcao

  // 2. Busca a capacidade total da frota
  const { data: veiculos } = await supabaseAdmin.from('veiculos').select('capacidade_assentos')
  const capacidadeTotal = veiculos?.reduce((acc, v) => acc + Number(v.capacidade_assentos), 0) || 0

  if (capacidadeTotal === 0) {
    redirect('/dashboard/aprovacoes?erro=Nenhum veículo cadastrado na frota.')
  }

  // 3. Conta quantas vagas já estão comprometidas (Confirmadas ou pré-Reservadas)
  const { data: reservasDoDia } = await supabaseAdmin
    .from('reservas')
    .select('id, grade_horarios(direcao)')
    .eq('data_viagem', reservaAtual.data_viagem)
    .in('status', ['CONFIRMADA', 'RESERVADA'])

  const vagasOcupadas = reservasDoDia?.filter(r => {
    const dir = Array.isArray(r.grade_horarios) ? r.grade_horarios[0]?.direcao : (r.grade_horarios as any)?.direcao
    return dir === direcao
  }).length || 0

  if (vagasOcupadas >= capacidadeTotal) {
    redirect('/dashboard/aprovacoes?erro=Limite de Frota Atingido! Não há mais vagas disponíveis para essa data/direção.')
  }

  // 4. Se passou pela trava, aprova a solicitação (Status passa a ser RESERVADA)
  const { error } = await supabase
    .from('reservas')
    .update({ status: 'RESERVADA' })
    .eq('id', id)

  if (error) {
    redirect(`/dashboard/aprovacoes?erro=Falha ao aprovar: ${error.message}`)
  }

  revalidatePath('/dashboard/aprovacoes')
  redirect('/dashboard/aprovacoes?sucesso=Solicitação aprovada e confirmada!')
}

/**
 * O QUE FAZ: Recusa uma solicitação Ad-Hoc, excluindo do banco.
 */
export async function recusarAdHoc(formData: FormData) {
  const id = formData.get('id') as string
  
  const supabase = await criarClienteSupabaseServer()
  
  const { error } = await supabase
    .from('reservas')
    .delete()
    .eq('id', id)

  if (error) {
    redirect(`/dashboard/aprovacoes?erro=Falha ao recusar: ${error.message}`)
  }

  revalidatePath('/dashboard/aprovacoes')
  redirect('/dashboard/aprovacoes?sucesso=Solicitação recusada e removida.')
}

