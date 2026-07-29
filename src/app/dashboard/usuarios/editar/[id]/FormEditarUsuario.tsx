'use client'

import { useState } from 'react'
import { editarUsuario } from '../../../../../modulos/admin/usuarios.actions'

export default function FormEditarUsuario({ usuario }: { usuario: any }) {
  const [perfil, setPerfil] = useState(usuario.perfil)

  return (
    <form action={editarUsuario} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Hidden field for the user ID */}
      <input type="hidden" name="id" value={usuario.id} />

      <div>
        <label style={{ display: 'block', fontSize: '0.9rem', color: '#374151', marginBottom: '0.5rem', fontWeight: 600 }}>E-mail (Apenas Leitura)</label>
        <input 
          type="email" 
          value={usuario.email} 
          disabled 
          style={{ width: '100%', padding: '0.8rem', border: '1px solid #d1d5db', borderRadius: '6px', backgroundColor: '#f3f4f6', color: '#6b7280', cursor: 'not-allowed' }} 
        />
        <small style={{ display: 'block', marginTop: '0.3rem', color: '#9ca3af' }}>O e-mail é o identificador mestre no cofre e não pode ser alterado por aqui.</small>
      </div>

      <div>
        <label style={{ display: 'block', fontSize: '0.9rem', color: '#374151', marginBottom: '0.5rem', fontWeight: 600 }}>Nome Completo</label>
        <input 
          type="text" 
          name="nome" 
          defaultValue={usuario.nome}
          required 
          style={{ width: '100%', padding: '0.8rem', border: '1px solid #d1d5db', borderRadius: '6px' }} 
        />
      </div>

      <div>
        <label style={{ display: 'block', fontSize: '0.9rem', color: '#374151', marginBottom: '0.5rem', fontWeight: 600 }}>Perfil</label>
        <select 
          name="perfil" 
          required 
          value={perfil}
          onChange={(e) => setPerfil(e.target.value)}
          style={{ width: '100%', padding: '0.8rem', border: '1px solid #d1d5db', borderRadius: '6px' }}
        >
          <option value="PROFESSOR">Professor</option>
          <option value="TEMPORARIO">Temporário</option>
          <option value="MOTORISTA">Motorista</option>
          <option value="ADMIN">Administrador</option>
          {usuario.perfil === 'PASSAGEIRO' && <option value="PASSAGEIRO">Legado (Passageiro)</option>}
        </select>
      </div>
      
      {perfil === 'TEMPORARIO' && (
        <div>
          <label style={{ display: 'block', fontSize: '0.9rem', color: '#374151', marginBottom: '0.5rem', fontWeight: 600 }}>Data Limite de Acesso</label>
          <input 
            type="date" 
            name="validade_acesso" 
            defaultValue={usuario.validade_acesso ? new Date(usuario.validade_acesso).toISOString().split('T')[0] : ''}
            required 
            style={{ width: '100%', padding: '0.8rem', border: '1px solid #d1d5db', borderRadius: '6px' }} 
          />
        </div>
      )}

      <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
        <button type="submit" style={{ padding: '0.8rem 2rem', backgroundColor: '#10b981', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 600, cursor: 'pointer', fontSize: '1rem' }}>
          Salvar Alterações
        </button>
      </div>
    </form>
  )
}
