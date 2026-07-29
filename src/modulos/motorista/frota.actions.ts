'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { criarClienteSupabaseServer } from '../../compartilhado/supabase/server'

/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Cadastra ou atualiza o veículo do motorista logado.
 * POR QUE: (RN001 e RF002) O Administrador não pode cadastrar carros. Apenas o
 * Motorista dono do veículo pode fazê-lo. É obrigatório ter os assentos certos
 * para o algoritmo matemático não enviar pessoas a mais.
 * -----------------------------------------------------------------------------
 */
export async function salvarVeiculo(formData: FormData) {
  const placa = formData.get('placa') as string
  const capacidade_assentos = Number(formData.get('capacidade_assentos'))

  if (!placa || !capacidade_assentos || capacidade_assentos <= 0) {
    redirect('/motorista/veiculo?erro=Placa e Assentos (maior que 0) são obrigatórios.')
  }

  const supabase = await criarClienteSupabaseServer()
  
  // Pegamos o UUID do usuário logado (O Motorista real)
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/entrar')

  // O Banco de Dados faz UPSERT: Se o motorista já tem veículo (motorista_id é Unique? Não no BD atual)
  // Como não forçamos UNIQUE constraint no BD, vamos buscar primeiro se ele tem um veículo.
  const { data: veiculoExistente } = await supabase
    .from('veiculos')
    .select('id')
    .eq('motorista_id', user.id)
    .single()

  let error;

  if (veiculoExistente) {
    // Atualizar o existente (O "Como" -> usando update. O "Por Que" -> Evitar que um motorista crie infinitos veículos)
    const { error: updateError } = await supabase
      .from('veiculos')
      .update({ placa, capacidade_assentos })
      .eq('id', veiculoExistente.id)
    error = updateError
  } else {
    // Criar um novo
    const { error: insertError } = await supabase
      .from('veiculos')
      .insert({
        motorista_id: user.id,
        placa,
        capacidade_assentos
      })
    error = insertError
  }

  if (error) {
    redirect(`/motorista/veiculo?erro=Erro ao salvar: ${error.message}`)
  }

  // --------------------------------------------------------------------------
  // GATILHO DE REALOCAÇÃO (Cérebro Matemático)
  // Se o motorista mudou a capacidade (ex: a van quebrou e ele alugou um carro menor)
  // ou se é um carro novo, precisamos rodar a roleta russa e realocar as pessoas.
  // Usamos Admin Client para ver a operação logística inteira e evitar RLS
  // --------------------------------------------------------------------------
  const { criarClienteSupabaseAdmin } = await import('../../compartilhado/supabase/admin')
  const supabaseAdmin = criarClienteSupabaseAdmin()

  const hoje = new Date().toISOString().split('T')[0]
  
  // Buscar dias futuros que têm reservas confirmadas
  const { data: reservasFuturas } = await supabaseAdmin
    .from('reservas')
    .select('data_viagem, grade_horarios(direcao)')
    .gte('data_viagem', hoje)
    .eq('status', 'CONFIRMADA')

  if (reservasFuturas && reservasFuturas.length > 0) {
    const { recalcularAlocacaoFrota } = await import('./motor_alocacao')
    const diasUnicos = new Set(reservasFuturas.map(r => {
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

  revalidatePath('/motorista')
  redirect('/motorista/veiculo?sucesso=Veículo atualizado e pronto para operar!')
}

