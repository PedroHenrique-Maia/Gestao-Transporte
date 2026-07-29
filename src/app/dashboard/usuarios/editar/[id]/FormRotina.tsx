'use client'

import { useState } from 'react'
import { salvarRotinaSemanal } from '../../../../../modulos/admin/usuarios.actions'

export default function FormRotina({ usuarioId, rotina, grade }: { usuarioId: string, rotina: any, grade: any[] }) {
  const [loading, setLoading] = useState(false)
  const [mensagem, setMensagem] = useState('')

  const gradeIda = grade.filter(g => g.direcao === 'IDA')
  const gradeVolta = grade.filter(g => g.direcao === 'VOLTA')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setMensagem('')
    
    const formData = new FormData(e.currentTarget)
    formData.append('passageiro_id', usuarioId)

    try {
      await salvarRotinaSemanal(formData)
      setMensagem('Rotina salva com sucesso!')
    } catch (err: any) {
      setMensagem(err.message || 'Erro ao salvar rotina.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* DIAS DA SEMANA */}
      <div>
        <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.5rem', color: '#374151' }}>
          Dias de uso do transporte
        </label>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          {['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'].map((dia) => (
            <label key={dia} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', cursor: 'pointer' }}>
              <input type="checkbox" name={dia} defaultChecked={rotina?.[dia]} />
              <span style={{ textTransform: 'capitalize' }}>{dia}</span>
            </label>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        {/* IDA */}
        <div>
          <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.5rem', color: '#374151' }}>
            Embarque Padrão (IDA)
          </label>
          <select 
            name="grade_horario_id_ida" 
            defaultValue={rotina?.grade_horario_id_ida || ''}
            style={{ width: '100%', padding: '0.75rem', borderRadius: '6px', border: '1px solid #d1d5db' }}
          >
            <option value="">-- Não utiliza --</option>
            {gradeIda.map(g => (
              <option key={g.id} value={g.id}>
                {g.horario_saida.substring(0,5)} - Origem: {g.origem?.nome}
              </option>
            ))}
          </select>
        </div>

        {/* VOLTA */}
        <div>
          <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.5rem', color: '#374151' }}>
            Embarque Padrão (VOLTA)
          </label>
          <select 
            name="grade_horario_id_volta" 
            defaultValue={rotina?.grade_horario_id_volta || ''}
            style={{ width: '100%', padding: '0.75rem', borderRadius: '6px', border: '1px solid #d1d5db' }}
          >
            <option value="">-- Não utiliza --</option>
            {gradeVolta.map(g => (
              <option key={g.id} value={g.id}>
                {g.horario_saida.substring(0,5)} - Origem: {g.origem?.nome}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button 
        type="submit" 
        disabled={loading}
        style={{
          padding: '0.75rem',
          backgroundColor: '#000000',
          color: '#ffffff',
          border: 'none',
          borderRadius: '8px',
          fontWeight: 600,
          cursor: loading ? 'not-allowed' : 'pointer',
          opacity: loading ? 0.7 : 1
        }}
      >
        {loading ? 'Salvando...' : 'Salvar Rotina'}
      </button>

      {mensagem && (
        <div style={{ padding: '1rem', backgroundColor: mensagem.includes('sucesso') ? '#dcfce7' : '#fee2e2', color: mensagem.includes('sucesso') ? '#166534' : '#991b1b', borderRadius: '6px' }}>
          {mensagem}
        </div>
      )}
    </form>
  )
}
