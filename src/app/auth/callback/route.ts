import { NextResponse } from 'next/server'
import { criarClienteSupabaseServer } from '../../../compartilhado/supabase/server'

/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Rota invisível que recebe a resposta do Google após o usuário autorizar.
 * POR QUE: É um requisito do OAuth 2.0 (PKCE). Ele troca o código de autorização 
 * temporário por um cookie de sessão permanente (SSR Seguro) e injeta no navegador.
 * -----------------------------------------------------------------------------
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  
  if (code) {
    const supabase = await criarClienteSupabaseServer()
    // Troca o código gerado pelo Google pela sessão oficial do Supabase
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    
    if (!error) {
      // Se deu tudo certo, e o trigger do Banco não barrou (Invite-Only)
      // Manda o usuário para a área protegida
      return NextResponse.redirect(`${origin}/dashboard`)
    }
  }

  // Falha de segurança ou E-mail não autorizado pela Lista VIP (Trigger recusou)
  return NextResponse.redirect(`${origin}/entrar?erro=nao_autorizado`)
}
