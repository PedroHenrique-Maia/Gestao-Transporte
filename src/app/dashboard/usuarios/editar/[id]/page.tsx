import { criarClienteSupabaseServer } from '../../../../../compartilhado/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import FormEditarUsuario from './FormEditarUsuario'
import FormRotina from './FormRotina'

export default async function EditarUsuarioPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const resolvedParams = await params
  const supabase = await criarClienteSupabaseServer()
  
  // Validar se o usuário atual é ADMIN
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/entrar')
  
  const { data: currentUserData } = await supabase
    .from('usuarios')
    .select('perfil')
    .eq('id', user.id)
    .single()
    
  if (currentUserData?.perfil !== 'ADMIN') {
    redirect('/dashboard')
  }

  // Buscar os dados do usuário a ser editado
  const { data: usuarioAlvo } = await supabase
    .from('usuarios')
    .select('*')
    .eq('id', resolvedParams.id)
    .single()

  if (!usuarioAlvo) {
    redirect('/dashboard/usuarios?erro=Usuário não encontrado.')
  }

  // Buscar rotina se o usuário for um passageiro
  let rotina = null
  let grade: any[] = []
  
  if (['PROFESSOR', 'TEMPORARIO', 'PASSAGEIRO'].includes(usuarioAlvo.perfil)) {
    const { data: rotinaData } = await supabase
      .from('professores_rotina')
      .select('*')
      .eq('passageiro_id', resolvedParams.id)
      .maybeSingle()
      
    rotina = rotinaData

    const { data: gradeData } = await supabase
      .from('grade_horarios')
      .select(`
        id,
        horario_saida,
        direcao,
        origem:pontos_embarque!grade_horarios_ponto_origem_id_fkey(nome),
        destino:pontos_embarque!grade_horarios_ponto_destino_id_fkey(nome)
      `)
      
    grade = gradeData || []
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem 1rem' }}>
      <header style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
          <Link href="/dashboard/usuarios" style={{ color: '#4b5563', textDecoration: 'none', fontWeight: 600 }}>
            &larr; Voltar
          </Link>
          <h1 style={{ fontSize: '1.8rem', margin: 0 }}>Editar Usuário</h1>
        </div>
        <p style={{ color: '#6b7280' }}>
          Atualize os dados básicos de <strong>{usuarioAlvo.nome}</strong>. A alteração de senha deve ser feita pelo próprio usuário ou requer privilégios avançados de API.
        </p>
      </header>

      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '2rem', marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.2rem', marginBottom: '1.5rem', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.5rem' }}>Dados Pessoais</h2>
        <FormEditarUsuario usuario={usuarioAlvo} />
      </div>

      {['PROFESSOR', 'TEMPORARIO', 'PASSAGEIRO'].includes(usuarioAlvo.perfil) && (
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '2rem' }}>
          <h2 style={{ fontSize: '1.2rem', marginBottom: '1.5rem', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.5rem' }}>Rotina Semanal (Dias Previstos)</h2>
          <FormRotina usuarioId={usuarioAlvo.id} rotina={rotina} grade={grade} />
        </div>
      )}
    </div>
  )
}
