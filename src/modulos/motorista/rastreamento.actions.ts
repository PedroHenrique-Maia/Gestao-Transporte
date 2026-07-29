'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { criarClienteSupabaseServer } from '../../compartilhado/supabase/server'

/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Atualiza a posição GPS atual do veículo na nuvem.
 * POR QUE: Alimenta o Cérebro de Rastreamento (WebSockets) do aplicativo dos professores (RF007).
 * -----------------------------------------------------------------------------
 */
export async function atualizarLocalizacaoVeiculo(veiculoId: string, lat: number, lng: number) {
  const supabase = await criarClienteSupabaseServer()
  
  await supabase
    .from('veiculos')
    .update({
      ultima_lat: lat,
      ultima_lng: lng,
      ultima_atualizacao: new Date().toISOString()
    })
    .eq('id', veiculoId)
    
  // Não revalidamos o path porque isso é chamado silenciosamente via Client Component
}

