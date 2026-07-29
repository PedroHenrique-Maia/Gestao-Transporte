'use server'

import { criarClienteSupabaseServer } from '../../compartilhado/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { createClient } from '@supabase/supabase-js'

/**
 * O QUE FAZ: Cria um novo usuário diretamente (Auth + Banco)
 */
export async function criarUsuario(formData: FormData) {
  const nome = formData.get('nome') as string
  const email = formData.get('email') as string
  const perfil = formData.get('perfil') as string
  const senha = formData.get('senha') as string
  const validadeAcesso = formData.get('validade_acesso') as string | null

  if (!nome || !email || !perfil || !senha || senha.length < 6) {
    redirect('/dashboard/usuarios?erro=Preencha todos os campos e use uma senha de no mínimo 6 caracteres.')
  }

  // 1. Criar no Auth do Supabase (Client Stateless)
  const supabaseSemSessao = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  )

  const { data: authData, error: errorAuth } = await supabaseSemSessao.auth.signUp({
    email,
    password: senha
  })

  if (errorAuth || !authData.user) {
    console.error('Erro ao criar conta no Auth:', errorAuth?.message)
    redirect(`/dashboard/usuarios?erro=Falha ao criar conta: ${errorAuth?.message}`)
  }

  // 2. Inserir na tabela public.usuarios (já que removemos o Gatilho do Banco)
  const supabaseServer = await criarClienteSupabaseServer()
  const { error: errorUsr } = await supabaseServer
    .from('usuarios')
    .insert({
      id: authData.user.id,
      nome,
      email,
      perfil,
      validade_acesso: perfil === 'TEMPORARIO' && validadeAcesso ? validadeAcesso : null
    })

  if (errorUsr) {
    console.error('Erro ao inserir na tabela usuarios:', errorUsr.message)
    redirect(`/dashboard/usuarios?erro=Conta Auth criada, mas falha no perfil: ${errorUsr.message}`)
  }

  // Lógica: Salvar rotina se for Professor/Passageiro
  if (perfil === 'PROFESSOR' || perfil === 'PASSAGEIRO') {
    const seg = formData.get('seg') === 'on'
    const ter = formData.get('ter') === 'on'
    const qua = formData.get('qua') === 'on'
    const qui = formData.get('qui') === 'on'
    const sex = formData.get('sex') === 'on'
    const grade_ida = formData.get('grade_ida') as string
    const grade_volta = formData.get('grade_volta') as string
    
    if (seg || ter || qua || qui || sex || grade_ida || grade_volta) {
      const { error: errRotina } = await supabaseServer.from('professores_rotina').insert({
        passageiro_id: authData.user.id,
        grade_horario_id_ida: grade_ida || null,
        grade_horario_id_volta: grade_volta || null,
        seg, ter, qua, qui, sex, sab: false, dom: false
      })
      if (errRotina) {
        console.error('Erro ao salvar rotina:', errRotina.message)
      }
    }
  }
  
  revalidatePath('/dashboard/usuarios')
  redirect('/dashboard/usuarios?sucesso=Conta criada e ativa com sucesso!')
}

/**
 * O QUE FAZ: Atualiza os dados abertos de um usuário (Nome, Perfil, Validade).
 * Não altera a senha, pois isso exigiria a Chave de Serviço do Supabase.
 */
export async function editarUsuario(formData: FormData) {
  const id = formData.get('id') as string
  const nome = formData.get('nome') as string
  const perfil = formData.get('perfil') as string
  const validadeAcesso = formData.get('validade_acesso') as string | null

  if (!id || !nome || !perfil) {
    redirect(`/dashboard/usuarios/editar/${id}?erro=Preencha os campos obrigatórios.`)
  }

  const supabaseServer = await criarClienteSupabaseServer()
  const { error } = await supabaseServer
    .from('usuarios')
    .update({
      nome,
      perfil,
      validade_acesso: perfil === 'TEMPORARIO' && validadeAcesso ? validadeAcesso : null
    })
    .eq('id', id)

  if (error) {
    console.error('Erro ao atualizar usuário:', error.message)
    redirect(`/dashboard/usuarios/editar/${id}?erro=Falha ao salvar: ${error.message}`)
  }

  revalidatePath('/dashboard/usuarios')
  redirect('/dashboard/usuarios?sucesso=Usuário atualizado com sucesso!')
}

/**
 * O QUE FAZ: Apaga o registro da tabela usuarios. 
 */
export async function deletarPessoa(formData: FormData) {
  const email = formData.get('email') as string
  
  const supabase = await criarClienteSupabaseServer()
  
  const { error } = await supabase
    .from('usuarios')
    .delete()
    .eq('email', email)

  if (error) {
    console.error('Erro ao deletar pessoa:', error.message)
    redirect(`/dashboard/usuarios?erro=Falha ao remover: ${error.message}`)
  }

  // GATILHO: Se for um motorista, a exclusão pode reduzir a frota. 
  // Reprocessamos o Motor Matemático para o futuro.
  const hoje = new Date().toISOString().split('T')[0]
  const { data: reservasFuturas } = await supabase
    .from('reservas')
    .select('data_viagem, grade_horarios(direcao)')
    .gte('data_viagem', hoje)
    .eq('status', 'CONFIRMADA')

  if (reservasFuturas && reservasFuturas.length > 0) {
    const { recalcularAlocacaoFrota } = await import('../motorista/motor_alocacao')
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

  revalidatePath('/dashboard/usuarios')
  redirect('/dashboard/usuarios?sucesso=Conta excluída com sucesso.')
}

/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Salva ou atualiza a rotina semanal de um passageiro/professor.
 * POR QUE: Necessário para o "Cérebro Matemático" saber quais são os dias 
 * previstos do professor e conseguir rodar as CRONs gerando reservas automáticas.
 * -----------------------------------------------------------------------------
 */
export async function salvarRotinaSemanal(formData: FormData) {
  const supabase = await criarClienteSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) throw new Error('Não autenticado')

  // Verifica se é ADMIN
  const { data: admin } = await supabase.from('usuarios').select('perfil').eq('id', user.id).single()
  if (admin?.perfil !== 'ADMIN') throw new Error('Acesso negado')

  const passageiro_id = formData.get('passageiro_id') as string
  const grade_horario_id_ida = formData.get('grade_horario_id_ida') as string || null
  const grade_horario_id_volta = formData.get('grade_horario_id_volta') as string || null

  const seg = formData.get('seg') === 'on'
  const ter = formData.get('ter') === 'on'
  const qua = formData.get('qua') === 'on'
  const qui = formData.get('qui') === 'on'
  const sex = formData.get('sex') === 'on'
  const sab = formData.get('sab') === 'on'
  const dom = formData.get('dom') === 'on'

  // Como passageiro_id é UNIQUE, usamos upsert com onConflict
  const { error } = await supabase
    .from('professores_rotina')
    .upsert({
      passageiro_id,
      grade_horario_id_ida,
      grade_horario_id_volta,
      seg, ter, qua, qui, sex, sab, dom
    }, { onConflict: 'passageiro_id' })

  if (error) {
    console.error('Erro ao salvar rotina:', error)
    throw new Error('Falha ao salvar rotina: ' + error.message)
  }

  revalidatePath(`/dashboard/usuarios/editar/${passageiro_id}`)
}

