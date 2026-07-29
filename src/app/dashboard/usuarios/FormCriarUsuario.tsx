'use client'

import { useState } from 'react'
import { criarUsuario } from '../../../modulos/admin/usuarios.actions'

export default function FormCriarUsuario({ grades }: { grades: any[] }) {
  const [perfil, setPerfil] = useState('PROFESSOR')

  const gradesIda = grades.filter(g => g.direcao === 'IDA')
  const gradesVolta = grades.filter(g => g.direcao === 'VOLTA')

  return (
    <form action={criarUsuario} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', alignItems: 'end' }}>
      <div>
        <label style={{ display: 'block', fontSize: '0.85rem', color: '#4b5563', marginBottom: '0.3rem' }}>Nome Completo</label>
        <input type="text" name="nome" required style={{ width: '100%', padding: '0.6rem', border: '1px solid #d1d5db', borderRadius: '6px' }} />
      </div>
      <div>
        <label style={{ display: 'block', fontSize: '0.85rem', color: '#4b5563', marginBottom: '0.3rem' }}>E-mail</label>
        <input type="email" name="email" required style={{ width: '100%', padding: '0.6rem', border: '1px solid #d1d5db', borderRadius: '6px' }} />
      </div>
      <div>
        <label style={{ display: 'block', fontSize: '0.85rem', color: '#4b5563', marginBottom: '0.3rem' }}>Perfil</label>
        <select 
          name="perfil" 
          required 
          value={perfil}
          onChange={(e) => setPerfil(e.target.value)}
          style={{ width: '100%', padding: '0.6rem', border: '1px solid #d1d5db', borderRadius: '6px' }}
        >
          <option value="PROFESSOR">Professor</option>
          <option value="TEMPORARIO">Temporário</option>
          <option value="MOTORISTA">Motorista</option>
          <option value="ADMIN">Administrador</option>
        </select>
      </div>
      
      {perfil === 'TEMPORARIO' && (
        <div>
          <label style={{ display: 'block', fontSize: '0.85rem', color: '#4b5563', marginBottom: '0.3rem' }}>Data Limite de Acesso</label>
          <input type="date" name="validade_acesso" required style={{ width: '100%', padding: '0.6rem', border: '1px solid #d1d5db', borderRadius: '6px' }} />
        </div>
      )}

      {(perfil === 'PROFESSOR' || perfil === 'PASSAGEIRO') && (
        <div style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: '1rem', background: '#f3f4f6', padding: '1rem', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
          <h4 style={{ margin: 0, fontSize: '0.9rem', color: '#374151', textTransform: 'uppercase' }}>Rotina Padrão (Opcional)</h4>
          
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}><input type="checkbox" name="seg" /> Segunda</label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}><input type="checkbox" name="ter" /> Terça</label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}><input type="checkbox" name="qua" /> Quarta</label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}><input type="checkbox" name="qui" /> Quinta</label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}><input type="checkbox" name="sex" /> Sexta</label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: '#4b5563', marginBottom: '0.3rem' }}>Ponto de IDA Padrão</label>
              <select name="grade_ida" style={{ width: '100%', padding: '0.6rem', border: '1px solid #d1d5db', borderRadius: '6px' }}>
                <option value="">-- Sem Padrão --</option>
                {gradesIda.map((g: any) => (
                  <option key={g.id} value={g.id}>{g.origem?.nome} ({g.horario_saida?.substring(0,5)})</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: '#4b5563', marginBottom: '0.3rem' }}>Ponto de VOLTA Padrão</label>
              <select name="grade_volta" style={{ width: '100%', padding: '0.6rem', border: '1px solid #d1d5db', borderRadius: '6px' }}>
                <option value="">-- Sem Padrão --</option>
                {gradesVolta.map((g: any) => (
                  <option key={g.id} value={g.id}>{g.destino?.nome} ({g.horario_saida?.substring(0,5)})</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      <div>
        <label style={{ display: 'block', fontSize: '0.85rem', color: '#4b5563', marginBottom: '0.3rem' }}>Senha Inicial</label>
        <input type="text" name="senha" required minLength={6} placeholder="Mínimo 6 dígitos" style={{ width: '100%', padding: '0.6rem', border: '1px solid #d1d5db', borderRadius: '6px' }} />
      </div>
      <div>
        <button type="submit" style={{ width: '100%', padding: '0.6rem', backgroundColor: '#2563eb', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}>
          Criar Conta
        </button>
      </div>
    </form>
  )
}
