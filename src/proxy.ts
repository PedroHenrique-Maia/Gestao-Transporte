/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Guarda-Costas da aplicação. Executa em TODAS as requisições (Edge).
 * POR QUE: Verifica a validade do Token de sessão e barra usuários não autenticados 
 * de acessar rotas protegidas (Princípio do Menor Privilégio).
 * -----------------------------------------------------------------------------
 */

import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Validação segura com a API do Supabase
  const { data: { user } } = await supabase.auth.getUser()

  // Regras de Roteamento de Segurança:
  const isAuthRoute =
    request.nextUrl.pathname.startsWith('/entrar') ||
    request.nextUrl.pathname.startsWith('/auth')
  const isApiRoute = request.nextUrl.pathname.startsWith('/api')

  // Se não estiver logado e tentar acessar área restrita, manda pro Login
  if (!user && !isAuthRoute && !isApiRoute && request.nextUrl.pathname !== '/') {
    const url = request.nextUrl.clone()
    url.pathname = '/entrar'
    return NextResponse.redirect(url)
  }

  // Se já estiver logado e tentar acessar tela de login, manda pro painel principal
  if (user && isAuthRoute) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard' 
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    // Roda em tudo, exceto estáticos e arquivos de imagem
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
