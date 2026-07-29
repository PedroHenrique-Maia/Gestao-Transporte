/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Instancia o cliente do Supabase para uso público no Browser.
 * POR QUE: Necessário para componentes "use client" que precisam conectar ao 
 * Supabase diretamente ou iniciar o fluxo do Google OAuth via navegador.
 * -----------------------------------------------------------------------------
 */

import { createBrowserClient } from '@supabase/ssr'

export function criarClienteSupabaseBrowser() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
