'use server'

/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Server Actions para processar o fluxo de autenticação via Formulário 
 * e via Google OAuth.
 * POR QUE: Seguindo a diretriz de segurança, toda validação acontece no servidor 
 * com o Zod, escondendo a chave do Supabase do navegador do cliente e prevenindo
 * requisições abusivas.
 * -----------------------------------------------------------------------------
 */

import { redirect } from 'next/navigation'
import { criarClienteSupabaseServer } from '../../compartilhado/supabase/server'
import { z } from 'zod'

// Sanitização e validação forte (Security First - OWASP)
const loginSchema = z.object({
  email: z.string().email('E-mail inválido.'),
  senha: z.string().min(6, 'A senha deve ter no mínimo 6 caracteres.')
})

/**
 * -----------------------------------------------------------------------------
 * 1. FLUXO DE LOGIN (E-MAIL E SENHA)
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Valida os dados de entrada contra ataques de Injection, autentica 
 * no Supabase e direciona o usuário com base no Perfil e na Validade (Temporários).
 * POR QUE: Protege a aplicação garantindo que ninguém acesse rotas erradas.
 * -----------------------------------------------------------------------------
 */
export async function loginComEmail(formData: FormData) {
  const email = formData.get('email')
  const senha = formData.get('senha')

  const parsed = loginSchema.safeParse({ email, senha })
  
  if (!parsed.success) {
    // Falha de validação OWASP
    redirect('/entrar?erro=Validacao_invalida')
  }

  const supabase = await criarClienteSupabaseServer()
  
  // Tenta o login com o Supabase
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.senha,
  })

  if (error) {
    redirect('/entrar?erro=Credenciais_invalidas_ou_nao_cadastrado')
  }

  // Após o login, precisamos descobrir quem é o usuário
  const { data: { user } } = await supabase.auth.getUser()
  
  if (user) {
    const { data: usuarioPerfil } = await supabase
      .from('usuarios')
      .select('perfil, validade_acesso')
      .eq('id', user.id)
      .single()

    // 1. Trava de Segurança: Acesso Expirado (Cérebro Matemático)
    if (usuarioPerfil?.perfil === 'TEMPORARIO' && usuarioPerfil?.validade_acesso) {
      const hoje = new Date()
      const validade = new Date(`${usuarioPerfil.validade_acesso}T23:59:59`) // Fim do dia
      
      if (hoje > validade) {
        await supabase.auth.signOut()
        redirect(`/entrar?erro=Seu acesso expirou em ${new Date(usuarioPerfil.validade_acesso).toLocaleDateString('pt-BR')}`)
      }
    }

    // 2. Roteamento Dinâmico (Por Papel)
    if (usuarioPerfil?.perfil === 'MOTORISTA') {
      redirect('/motorista')
    } else if (usuarioPerfil?.perfil === 'PASSAGEIRO' || usuarioPerfil?.perfil === 'PROFESSOR' || usuarioPerfil?.perfil === 'TEMPORARIO') {
      redirect('/app') // Altere para a rota correta de reservas no futuro
    }
  }

  // O redirecionamento default (Admin) força a quebra da execução
  redirect('/dashboard')
}

/**
 * -----------------------------------------------------------------------------
 * 2. FLUXO DE LOGIN VIA GOOGLE OAUTH
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Redireciona para o provedor Google e força o retorno (Callback) 
 * para uma rota segura do nosso sistema.
 * -----------------------------------------------------------------------------
 */
export async function loginComGoogle() {
  const supabase = await criarClienteSupabaseServer()
  
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      // Redireciona de volta para a nossa rota de Callback interna (Segurança)
      redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
    },
  })

  if (error) {
    redirect('/entrar?erro=Erro_no_Google')
  }

  if (data.url) {
    redirect(data.url) // Encaminha o navegador para a tela de permissão do Google
  }
}

/**
 * -----------------------------------------------------------------------------
 * 3. ENCERRAR SESSÃO (LOGOUT)
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Invalida o token JWT no lado do servidor e chuta para o Login.
 * -----------------------------------------------------------------------------
 */
export async function sairSistema() {
  const supabase = await criarClienteSupabaseServer()
  await supabase.auth.signOut()
  redirect('/entrar')
}

/**
 * -----------------------------------------------------------------------------
 * O QUE FAZ: Registra um novo usuário no Supabase usando E-mail e Senha.
 * POR QUE: Alternativa ao Google OAuth. A inteligência aqui está no Banco: 
 * não pedimos nome ou perfil porque o Supabase vai bater o e-mail na Lista VIP 
 * (tabela autorizacoes) no momento do INSERT via Trigger. Se não estiver na lista, 
 * o Supabase recusa a criação da conta.
 * -----------------------------------------------------------------------------
 */
export async function cadastrarComEmail(formData: FormData) {
  const email = formData.get('email')
  const senha = formData.get('senha')

  const parsed = loginSchema.safeParse({ email, senha })
  
  if (!parsed.success) {
    redirect('/registro?erro=Senha_muito_curta_ou_email_invalido')
  }

  const supabase = await criarClienteSupabaseServer()
  
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.senha,
  })

  // Se o trigger do banco recusar (Não está na Lista VIP), ele devolve erro aqui
  if (error) {
    console.error("Erro no cadastro:", error.message)
    redirect(`/registro?erro=Email não autorizado ou já cadastrado.`)
  }

  // Redireciona o usuário para o dashboard raiz. 
  // O layout master ou os middlewares vão jogar ele pra tela certa (Motorista ou Admin)
  redirect('/dashboard')
}
