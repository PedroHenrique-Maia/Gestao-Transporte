'use server'

import { criarClienteSupabaseServer } from '../../compartilhado/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { createClient } from '@supabase/supabase-js'

/**
 * O QUE FAZ: Busca a Latitude e Longitude gratuitas usando o OpenStreetMap (Nominatim).
 * POR QUE: Custo zero e evita o uso obrigatório de cartão de crédito no Google Maps.
 */
async function buscarCoordenadas(endereco: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(endereco)}`
    const resposta = await fetch(url, {
      headers: {
        'User-Agent': 'GTEP_Transporte/1.0 (test@puc-rio.br)' // Nominatim exige User-Agent
      }
    })
    const dados = await resposta.json()
    
    if (dados && dados.length > 0) {
      return {
        lat: parseFloat(dados[0].lat),
        lng: parseFloat(dados[0].lon)
      }
    }
    return null
  } catch (error) {
    console.error('Erro no Geocoding Nominatim:', error)
    return null
  }
}

/**
 * O QUE FAZ: Cria um novo local no mapa. Converte o endereço em coordenadas.
 */
export async function criarPontoEmbarque(formData: FormData) {
  const nome = formData.get('nome') as string
  const endereco = formData.get('endereco') as string

  if (!nome || !endereco) {
    redirect('/dashboard/embarque?erro=Preencha o nome e o endereço do local')
  }

  const coordenadas = await buscarCoordenadas(endereco)
  if (!coordenadas) {
    redirect('/dashboard/embarque?erro=Endereço não encontrado no mapa. Tente ser mais específico (Ex: Rua X, Rio de Janeiro)')
  }

  const supabase = await criarClienteSupabaseServer()

  const { error } = await supabase
    .from('pontos_embarque')
    .insert({
      nome,
      latitude: coordenadas.lat,
      longitude: coordenadas.lng
    })

  if (error) {
    redirect(`/dashboard/embarque?erro=Erro no banco: ${error.message}`)
  }

  revalidatePath('/dashboard/embarque')
  redirect('/dashboard/embarque?sucesso=Ponto de Embarque adicionado com GPS!')
}

/**
 * O QUE FAZ: Deleta um ponto de embarque.
 * REGRA: Cancela automaticamente todas as reservas futuras atreladas a este ponto,
 * e reprocessa o Motor de Alocação para as datas afetadas (liberando vagas).
 */
export async function deletarPontoEmbarque(formData: FormData) {
  const id = formData.get('id') as string
  
  const supabase = await criarClienteSupabaseServer()
  const hoje = new Date().toISOString().split('T')[0]

  // 1. Cancelar reservas atreladas
  const { data: reservasAfetadas } = await supabase
    .from('reservas')
    .select('data_viagem, grade_horarios(direcao)')
    .eq('ponto_embarque_id', id)
    .gte('data_viagem', hoje)
    .eq('status', 'CONFIRMADA')

  if (reservasAfetadas && reservasAfetadas.length > 0) {
    await supabase
      .from('reservas')
      .update({ status: 'CANCELADA_SISTEMA', veiculo_id: null })
      .eq('ponto_embarque_id', id)
      .gte('data_viagem', hoje)
  }

  // 2. Deletar Ponto
  const { error } = await supabase
    .from('pontos_embarque')
    .delete()
    .eq('id', id)

  if (error) {
    redirect(`/dashboard/embarque?erro=Falha ao remover: ${error.message}`)
  }

  // 3. Recalcular frota para os dias afetados
  if (reservasAfetadas && reservasAfetadas.length > 0) {
    // Importação dinâmica para evitar loop se houver dependência circular
    const { recalcularAlocacaoFrota } = await import('../motorista/motor_alocacao')
    const diasUnicos = new Set(reservasAfetadas.map(r => {
      const dir = Array.isArray(r.grade_horarios) ? r.grade_horarios[0]?.direcao : (r.grade_horarios as any)?.direcao
      return `${r.data_viagem}_${dir}`
    }))
    for (const d of diasUnicos) {
      const [dt, dir] = d.split('_')
      if (dt && dir) {
        await recalcularAlocacaoFrota(dt, dir as 'IDA' | 'VOLTA')
      }
    }
  }

  revalidatePath('/dashboard/embarque')
  redirect('/dashboard/embarque?sucesso=Ponto removido e reservas vinculadas canceladas.')
}

/**
 * O QUE FAZ: Adiciona um novo horário padrão de viagem (Grade).
 * POR QUE: O Admin precisa definir quais as opções de horário os professores
 * terão para reservar. Apenas Admins podem alterar isso.
 */
export async function criarGradeHorario(formData: FormData) {
  const ponto_origem_id = formData.get('ponto_origem_id') as string
  const ponto_destino_id = formData.get('ponto_destino_id') as string
  const hora = formData.get('hora') as string
  const minuto = formData.get('minuto') as string
  const direcao = formData.get('direcao') as string

  if (!ponto_origem_id || !ponto_destino_id || !hora || !minuto || !direcao) {
    redirect('/dashboard/grade_horarios?erro=Preencha todos os campos.')
  }

  const horario_saida = `${hora}:${minuto}:00`

  const supabase = await criarClienteSupabaseServer()

  const { error } = await supabase
    .from('grade_horarios')
    .insert({
      ponto_origem_id,
      ponto_destino_id,
      horario_saida,
      direcao
    })

  if (error) {
    redirect(`/dashboard/grade_horarios?erro=Falha ao adicionar: ${error.message}`)
  }

  revalidatePath('/dashboard/grade_horarios')
  redirect('/dashboard/grade_horarios?sucesso=Horário adicionado à grade!')
}

/**
 * O QUE FAZ: Remove um horário da grade.
 * REGRA: Cancela automaticamente todas as reservas futuras atreladas a esta grade,
 * e reprocessa o Motor de Alocação para as datas afetadas (liberando vagas).
 */
export async function deletarGradeHorario(formData: FormData) {
  const id = formData.get('id') as string
  
  const supabase = await criarClienteSupabaseServer()
  const hoje = new Date().toISOString().split('T')[0]
  
  // 1. Cancelar reservas atreladas
  const { data: reservasAfetadas } = await supabase
    .from('reservas')
    .select('data_viagem, grade_horarios(direcao)')
    .eq('grade_horario_id', id)
    .gte('data_viagem', hoje)
    .eq('status', 'CONFIRMADA')

  if (reservasAfetadas && reservasAfetadas.length > 0) {
    await supabase
      .from('reservas')
      .update({ status: 'CANCELADA_SISTEMA', veiculo_id: null })
      .eq('grade_horario_id', id)
      .gte('data_viagem', hoje)
  }

  // 2. Deletar Grade
  const { error } = await supabase
    .from('grade_horarios')
    .delete()
    .eq('id', id)

  if (error) {
    redirect(`/dashboard/grade_horarios?erro=Falha ao remover: ${error.message}`)
  }

  // 3. Recalcular frota para os dias afetados
  if (reservasAfetadas && reservasAfetadas.length > 0) {
    const { recalcularAlocacaoFrota } = await import('../motorista/motor_alocacao')
    const diasUnicos = new Set(reservasAfetadas.map(r => {
      const dir = Array.isArray(r.grade_horarios) ? r.grade_horarios[0]?.direcao : (r.grade_horarios as any)?.direcao
      return `${r.data_viagem}_${dir}`
    }))
    for (const d of diasUnicos) {
      const [dt, dir] = d.split('_')
      if (dt && dir) {
        await recalcularAlocacaoFrota(dt, dir as 'IDA' | 'VOLTA')
      }
    }
  }

  revalidatePath('/dashboard/grade_horarios')
  redirect('/dashboard/grade_horarios?sucesso=Horário removido e reservas vinculadas canceladas.')
}

