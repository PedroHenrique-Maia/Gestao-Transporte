import { createClient } from '@supabase/supabase-js'

/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Instancia o cliente do Supabase com poderes de ADMIN (Service Role).
 * POR QUE: Algumas lógicas do sistema (como Motor Matemático e Verificação de 
 * Limite de Frota) precisam de uma visão global do banco de dados para somar
 * todas as reservas. Se usarmos o cliente do usuário (RLS), o banco esconderá
 * as reservas das outras pessoas, causando falhas matemáticas graves.
 * 
 * ATENÇÃO: Nunca use este cliente para retornar dados diretamente para o front-end,
 * pois ele ignora todas as regras de segurança (RLS). Use apenas para cálculos 
 * internos do servidor.
 * -----------------------------------------------------------------------------
 */
export function criarClienteSupabaseAdmin() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('A variável SUPABASE_SERVICE_ROLE_KEY não foi encontrada no .env.local')
  }

  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    }
  )
}
