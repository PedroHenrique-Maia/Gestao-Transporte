/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Instancia o cliente do Supabase seguro para uso no Back-end do Next.js
 * (Server Components, Server Actions e Route Handlers).
 * POR QUE: Utiliza a leitura de Cookies para manter a sessão ativa através 
 * do pacote SSR oficial. Essencial para validações RLS.
 * -----------------------------------------------------------------------------
 */

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function criarClienteSupabaseServer() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options)
            })
          } catch (error) {
            // O `setAll` foi chamado dentro de um Server Component.
            // Isso pode ser ignorado em segurança, pois o middleware tratará a renovação.
          }
        },
      },
    }
  )
}
