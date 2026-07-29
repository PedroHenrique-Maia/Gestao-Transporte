'use server'

/**
 * ============================================================================
 * 💬 MÓDULO DE MENSAGERIA / CHAT SIMPLIFICADO
 * ============================================================================
 * O QUE FAZ: 
 * Este módulo aproveita a tabela de "notificações" (O Sininho) para agir como 
 * uma caixa de entrada bidirecional (Chat).
 * 
 * POR QUE?:
 * Em vez de criar N tabelas de chat, usamos a infraestrutura Realtime já existente.
 * O Admin envia comunicados globais, o Motorista avisa passageiros, e o Professor 
 * avisa o Motorista, tudo virando 'eventos' na tabela de notificações.
 * ============================================================================
 */

import { criarClienteSupabaseAdmin } from '../../compartilhado/supabase/admin'
import { criarClienteSupabaseServer } from '../../compartilhado/supabase/server'
import { revalidatePath } from 'next/cache'

/**
 * -----------------------------------------------------------------------------
 * 1. ADMIN: ENVIAR COMUNICADO GLOBAL OU SETORIAL
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Pega todos os usuários do tipo escolhido e insere uma notificação.
 * POR QUE: Útil para avisar de chuva forte, trânsito ou mudança de rota.
 * -----------------------------------------------------------------------------
 */
export async function adminEnviarComunicado(
  alvo: 'professores' | 'motoristas' | 'todos',
  mensagem: string
) {
  const supabase = criarClienteSupabaseAdmin()

  let query = supabase.from('usuarios').select('id')
  
  if (alvo === 'professores') {
    query = query.eq('perfil', 'PASSAGEIRO')
  } else if (alvo === 'motoristas') {
    query = query.eq('perfil', 'MOTORISTA')
  }
  
  const { data: usuarios, error: errUsers } = await query

  if (errUsers || !usuarios) {
    return { error: 'Erro ao buscar usuários para comunicado.' }
  }

  // Prepara lote de inserção (Max 1000 por lote para segurança, mas nossa base é menor)
  const inserts = usuarios.map((u) => ({
    usuario_id: u.id,
    mensagem: `📢 [COMUNICADO ADMIN]: ${mensagem}`
  }))

  if (inserts.length > 0) {
    const { error: errInsert } = await supabase.from('notificacoes').insert(inserts)
    if (errInsert) {
      console.error(errInsert)
      return { error: 'Falha ao enviar notificações.' }
    }
  }

  return { success: true }
}

/**
 * -----------------------------------------------------------------------------
 * 2. MOTORISTA: AVISAR PASSAGEIROS DA SUA VAN
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Dispara push/notificação apenas para quem está confirmado na van HOJE.
 * POR QUE: "Estou chegando", "Van quebrou". Restringe o escopo para evitar SPAM.
 * -----------------------------------------------------------------------------
 */
export async function motoristaAvisarPassageiros(motorista_id: string, mensagem: string) {
  const supabase = criarClienteSupabaseAdmin()

  // Buscar os passageiros confirmados para a van do motorista HOJE
  const { data: veiculo } = await supabase
    .from('veiculos')
    .select('id')
    .eq('motorista_id', motorista_id)
    .single()

  if (!veiculo) return { error: 'Veículo não encontrado.' }

  const { data: reservas } = await supabase
    .from('reservas')
    .select('passageiro_id')
    .eq('veiculo_id', veiculo.id)
    .eq('data_viagem', new Date().toISOString().split('T')[0])
    .eq('status', 'CONFIRMADA')

  if (!reservas || reservas.length === 0) {
    return { error: 'Nenhum passageiro confirmado para avisar hoje.' }
  }

  const inserts = reservas.map((r) => ({
    usuario_id: r.passageiro_id,
    mensagem: `🚌 [AVISO DO MOTORISTA]: ${mensagem}`
  }))

  const { error } = await supabase.from('notificacoes').insert(inserts)

  if (error) {
    console.error(error)
    return { error: 'Falha ao enviar avisos.' }
  }

  return { success: true }
}

/**
 * -----------------------------------------------------------------------------
 * 3. PROFESSOR: AVISAR O MOTORISTA DIRETAMENTE
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Busca qual é a van atual da reserva e notifica o motorista dono dela.
 * POR QUE: "Vou atrasar 5 min", "Estou na esquina".
 * -----------------------------------------------------------------------------
 */
export async function professorAvisarMotorista(
  reserva_id: string,
  nome_professor: string,
  mensagem: string,
  contexto?: string
) {
  const supabase = criarClienteSupabaseAdmin()

  // Buscar a reserva para descobrir o veículo e o motorista
  const { data: reserva } = await supabase
    .from('reservas')
    .select('veiculo_id')
    .eq('id', reserva_id)
    .single()

  if (!reserva || !reserva.veiculo_id) {
    return { error: 'Não há veículo alocado para esta viagem ainda.' }
  }

  const { data: veiculo } = await supabase
    .from('veiculos')
    .select('motorista_id')
    .eq('id', reserva.veiculo_id)
    .single()

  if (!veiculo || !veiculo.motorista_id) {
    return { error: 'Motorista não encontrado.' }
  }

  const clientServer = await criarClienteSupabaseServer()
  const { data: { user } } = await clientServer.auth.getUser()

  const { error } = await supabase.from('notificacoes').insert({
    usuario_id: veiculo.motorista_id,
    mensagem: `💬 [Mensagem de ${nome_professor}]: ${mensagem}`,
    contexto: contexto || null,
    remetente_id: user?.id || null
  })

  if (error) {
    console.error(error)
    return { error: 'Falha ao enviar mensagem.' }
  }

  return { success: true }
}

// 4. GENÉRICA: Enviar mensagem para IDs selecionados via checkboxes
export async function enviarMensagemLote(
  remetente_nome: string,
  destinatarios_ids: string[], 
  mensagem: string,
  contexto?: string
) {
  if (!destinatarios_ids || destinatarios_ids.length === 0) {
    return { error: 'Nenhum destinatário selecionado.' }
  }

  const supabase = criarClienteSupabaseAdmin()

  const clientServer = await criarClienteSupabaseServer()
  const { data: { user } } = await clientServer.auth.getUser()

  const inserts = destinatarios_ids.map((id) => ({
    usuario_id: id,
    mensagem: `💬 [Mensagem de ${remetente_nome}]: ${mensagem}`,
    contexto: contexto || null,
    remetente_id: user?.id || null
  }))

  const { error } = await supabase.from('notificacoes').insert(inserts)

  if (error) {
    console.error(error)
    return { error: 'Falha ao enviar mensagens.' }
  }

  return { success: true }
}

// 5. HISTÓRICO: Buscar o chat de uma viagem específica (desduplicado)
export async function buscarHistoricoChat(contexto: string) {
  if (!contexto) return []

  const clientServer = await criarClienteSupabaseServer()
  const { data: { user } } = await clientServer.auth.getUser()
  
  if (!user) return []

  // Verificar se é ADMIN para mostrar tudo, senão filtra por envolvimento (remetente ou destinatário)
  let isAdmin = user.user_metadata?.perfil === 'ADMIN'
  
  if (!isAdmin) {
    const { data: usuarioDb } = await clientServer
      .from('usuarios')
      .select('perfil')
      .eq('id', user.id)
      .single()
      
    if (usuarioDb?.perfil === 'ADMIN') {
      isAdmin = true
    }
  }

  const supabase = criarClienteSupabaseAdmin()
  let query = supabase
    .from('notificacoes')
    .select('mensagem, criado_em')
    .eq('contexto', contexto)
    .order('criado_em', { ascending: true })

  if (!isAdmin) {
    query = query.or(`usuario_id.eq.${user.id},remetente_id.eq.${user.id}`)
  }

  const { data, error } = await query

  if (error || !data) {
    return []
  }

  // Desduplicar (já que a mesma mensagem foi inserida N vezes para N destinatários)
  const unicos = new Map()
  for (const row of data) {
    // Usamos a mensagem + timestamp aproximado (ou só a mensagem se for garantido que é única no contexto)
    unicos.set(row.mensagem, row)
  }

  return Array.from(unicos.values())
}
