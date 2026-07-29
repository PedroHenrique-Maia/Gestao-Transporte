'use client'

import React, { useState, useMemo } from 'react'
import { LinhaRaioX } from '../../modulos/admin/motor_raiox'
import styles from './admin.module.css'
import FormMensagemDirecionada from '../../components/mensageria/FormMensagemDirecionada'

type TabelaControleFrotaProps = {
  raioXBruto: LinhaRaioX[]
}

export default function TorreDeControle({ raioXBruto }: TabelaControleFrotaProps) {
  /**
   * ============================================================================
   * 1. GERENCIAMENTO DE ESTADO (STATES)
   * ============================================================================
   * O QUE FAZ: Controla os filtros de data e a página atual da tabela.
   * POR QUE: Como esta é uma aplicação React (Client Component), qualquer 
   * mudança nesses valores vai automaticamente "re-renderizar" a tabela na 
   * tela do usuário, criando uma experiência rápida e fluída (sem recarregar 
   * a página).
   */
  const [dataInicio, setDataInicio] = useState('')
  const [dataFim, setDataFim] = useState('')
  
  // Estado de Paginação
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [itensPorPagina, setItensPorPagina] = useState(10)
  
  /**
   * ============================================================================
   * 2. MOTOR DE FILTRAGEM (USE MEMO)
   * ============================================================================
   * O QUE FAZ: Filtra o "raioXBruto" (que veio do servidor) com base nas datas 
   * que o usuário escolheu.
   * POR QUE USAR USEMEMO: O useMemo "memoriza" o resultado matemático. Se o 
   * componente re-renderizar por outro motivo, ele não roda o filtro de novo, 
   * economizando muita CPU. Ele só roda se `raioXBruto`, `dataInicio` ou `dataFim` mudarem.
   */
  const dadosFiltrados = useMemo(() => {
    return raioXBruto.filter(linha => {
      // Filtro de Data Inicial
      if (dataInicio && linha.data < dataInicio) return false
      // Filtro de Data Final
      if (dataFim && linha.data > dataFim) return false
      
      return true
    })
  }, [raioXBruto, dataInicio, dataFim])

  /**
   * ============================================================================
   * 3. LÓGICA DE PAGINAÇÃO (SLICE)
   * ============================================================================
   * O QUE FAZ: Pega a lista filtrada gigante e corta (fatia) apenas os 10 
   * ou 20 itens que devem aparecer na tela agora.
   * POR QUE: Renderizar mil linhas no navegador trava o computador do Admin.
   * Fatiar a lista (slice) garante que a DOM tenha apenas poucos elementos de 
   * cada vez (Performance Front-end).
   */
  const totalPaginas = Math.ceil(dadosFiltrados.length / itensPorPagina)
  const dadosPaginados = React.useMemo(() => {
    const inicio = (paginaAtual - 1) * itensPorPagina
    return dadosFiltrados.slice(inicio, inicio + itensPorPagina)
  }, [dadosFiltrados, paginaAtual])

  /**
   * ============================================================================
   * 4. EFEITOS COLATERAIS (USE EFFECT)
   * ============================================================================
   * O QUE FAZ: Joga a tabela de volta para a Página 1 sempre que o filtro de
   * data ou a quantidade por página mudar.
   * POR QUE: Evita o bug de você estar na "Página 10", mudar a data, o novo 
   * resultado ter apenas "2 Páginas" e a tela bugar ficando em branco.
   */
  React.useEffect(() => {
    setPaginaAtual(1)
  }, [dataInicio, dataFim, itensPorPagina])

  /**
   * ============================================================================
   * 5. CÁLCULO DE KPIs RÁPIDOS
   * ============================================================================
   */
  const viagensTotais = dadosFiltrados.reduce((acc, r) => acc + r.ocupacaoIda + r.ocupacaoVolta, 0)
  const vansAtivas = new Set(dadosFiltrados.map(r => r.veiculo_id)).size

  return (
    <div>

      <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>Torre de Controle: Raio-X da Frota</h2>

      {/* Controles da Planilha (Filtros) */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem', background: '#f9fafb', padding: '1rem', borderRadius: '12px', border: '1px solid #e5e7eb', alignItems: 'flex-end' }}>
        <div style={{ display: 'flex', flexDirection: 'column', flex: '1', minWidth: '150px' }}>
          <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#374151', marginBottom: '0.25rem' }}>Data Início</label>
          <input 
            type="date" 
            value={dataInicio}
            onChange={(e) => setDataInicio(e.target.value)}
            style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '1rem' }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', flex: '1', minWidth: '150px' }}>
          <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#374151', marginBottom: '0.25rem' }}>Data Fim</label>
          <input 
            type="date" 
            value={dataFim}
            onChange={(e) => setDataFim(e.target.value)}
            style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '1rem' }}
          />
        </div>

        {/* Botão para limpar filtros caso o usuário queira ver TODO o histórico */}
        <div style={{ display: 'flex', alignItems: 'flex-end' }}>
          <button 
            onClick={() => { setDataInicio(''); setDataFim(''); }}
            style={{ padding: '0.75rem 1rem', background: '#e5e7eb', color: '#374151', border: 'none', borderRadius: '8px', fontWeight: 600, cursor: 'pointer', height: '46px' }}
          >
            Ver Todo o Histórico
          </button>
        </div>
      </div>

      {/* Tabela */}
      {dadosFiltrados.length === 0 ? (
        <div className={styles.cardList}>
          <div className={styles.card}>
            <div className={styles.cardInfo}>
              <strong>Sem Resultados</strong>
              <span>Não encontramos operação para os filtros selecionados.</span>
            </div>
          </div>
        </div>
      ) : (
        <div style={{ overflowX: 'auto', background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)' }}>
          {/* 
            ====================================================================
            6. RENDERIZAÇÃO DA TABELA E LÓGICA VISUAL
            ====================================================================
            O QUE FAZ: Para cada item em 'dadosPaginados', desenha uma <tr> (linha).
            Durante a iteração, ele calcula se a Van está "LOTADA" ou "OPERANDO"
            com base na matemática simples: (capacidade - ocupacaoIda).
          */}
          <table style={{ width: '100%', minWidth: '800px', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e5e7eb', backgroundColor: '#f9fafb' }}>
                <th style={{ padding: '1rem', fontWeight: 600, color: '#374151', fontSize: '0.875rem' }}>Data</th>
                <th style={{ padding: '1rem', fontWeight: 600, color: '#374151', fontSize: '0.875rem' }}>Veículo & Motorista</th>
                <th style={{ padding: '1rem', fontWeight: 600, color: '#374151', fontSize: '0.875rem' }}>Assentos (Ida)</th>
                <th style={{ padding: '1rem', fontWeight: 600, color: '#374151', fontSize: '0.875rem' }}>Assentos (Volta)</th>
                <th style={{ padding: '1rem', fontWeight: 600, color: '#374151', fontSize: '0.875rem' }}>Status Frota</th>
              </tr>
            </thead>
            <tbody>
              {dadosPaginados.map(linha => {
                const vagasLivresIda = Math.max(0, linha.capacidade - linha.ocupacaoIda)
                const vagasLivresVolta = Math.max(0, linha.capacidade - linha.ocupacaoVolta)
                
                const isIdaLotado = vagasLivresIda === 0
                const isVoltaLotado = vagasLivresVolta === 0

                // Destinatários Ida
                const destinatariosIda = []
                if (linha.motorista_id) destinatariosIda.push({ id: linha.motorista_id, nome: `[Motorista] ${linha.motorista_nome}` })
                linha.passageirosIda.forEach(p => destinatariosIda.push({ id: p.id, nome: `[Passageiro] ${p.nome}` }))

                // Destinatários Volta
                const destinatariosVolta = []
                if (linha.motorista_id) destinatariosVolta.push({ id: linha.motorista_id, nome: `[Motorista] ${linha.motorista_nome}` })
                linha.passageirosVolta.forEach(p => destinatariosVolta.push({ id: p.id, nome: `[Passageiro] ${p.nome}` }))

                return (
                  <tr key={linha.id_linha} style={{ borderBottom: '1px solid #f3f4f6', transition: 'background-color 0.2s' }}>
                    <td style={{ padding: '1rem', fontSize: '0.9rem', color: '#111827', fontWeight: 500 }}>
                      {new Date(linha.data + 'T12:00:00Z').toLocaleDateString('pt-BR')}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#111827' }}>🚐 {linha.placa}</span>
                        <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>{linha.motorista_nome} (Cap: {linha.capacidade})</span>
                      </div>
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.9rem' }}>
                      <strong style={{ color: isIdaLotado ? '#ef4444' : '#111827' }}>
                        {linha.ocupacaoIda}/{linha.capacidade} ocupados
                      </strong>
                      <br/>
                      <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>
                        ({vagasLivresIda} sobrando)
                      </span>
                      
                      {/* Lista de Passageiros da IDA */}
                      {linha.passageirosIda.length > 0 && (
                        <details style={{ marginTop: '0.5rem', cursor: 'pointer' }}>
                          <summary style={{ fontSize: '0.8rem', color: '#3b82f6', fontWeight: 600 }}>Visualizar {linha.passageirosIda.length} passageiros</summary>
                          <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.2rem', paddingLeft: '0.5rem', borderLeft: '2px solid #e5e7eb' }}>
                            {linha.passageirosIda.map((p, idx) => (
                              <span key={idx} style={{ fontSize: '0.75rem', backgroundColor: '#f3f4f6', color: '#4b5563', padding: '0.1rem 0.4rem', borderRadius: '4px', display: 'inline-block', width: 'fit-content' }}>
                                👤 {p.nome}
                              </span>
                            ))}
                          </div>
                        </details>
                      )}
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.9rem' }}>
                      <strong style={{ color: isVoltaLotado ? '#ef4444' : '#111827' }}>
                        {linha.ocupacaoVolta}/{linha.capacidade} ocupados
                      </strong>
                      <br/>
                      <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>
                        ({vagasLivresVolta} sobrando)
                      </span>

                      {/* Lista de Passageiros da VOLTA */}
                      {linha.passageirosVolta.length > 0 && (
                        <details style={{ marginTop: '0.5rem', cursor: 'pointer' }}>
                          <summary style={{ fontSize: '0.8rem', color: '#3b82f6', fontWeight: 600 }}>Visualizar {linha.passageirosVolta.length} passageiros</summary>
                          <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.2rem', paddingLeft: '0.5rem', borderLeft: '2px solid #e5e7eb' }}>
                            {linha.passageirosVolta.map((p, idx) => (
                              <span key={idx} style={{ fontSize: '0.75rem', backgroundColor: '#f3f4f6', color: '#4b5563', padding: '0.1rem 0.4rem', borderRadius: '4px', display: 'inline-block', width: 'fit-content' }}>
                                👤 {p.nome}
                              </span>
                            ))}
                          </div>
                        </details>
                      )}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      {(isIdaLotado && isVoltaLotado) ? (
                        <span style={{ backgroundColor: '#fee2e2', color: '#b91c1c', padding: '0.25rem 0.75rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 700 }}>
                          100% LOTADO
                        </span>
                      ) : (linha.ocupacaoIda === 0 && linha.ocupacaoVolta === 0) ? (
                        <span style={{ backgroundColor: '#f3f4f6', color: '#4b5563', padding: '0.25rem 0.75rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 700 }}>
                          OCIOSO
                        </span>
                      ) : (
                        <span style={{ backgroundColor: '#dcfce3', color: '#166534', padding: '0.25rem 0.75rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 700 }}>
                          OPERANDO
                        </span>
                      )}

                      {/* CAIXA DE MENSAGENS DIRECIONADAS DA VIAGEM */}
                      <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <FormMensagemDirecionada 
                          remetenteNome="Administração"
                          destinatarios={destinatariosIda}
                          titulo="Mensagem (Viagem de Ida)"
                          contexto={`rota_${linha.id_linha}_IDA`}
                        />
                        <FormMensagemDirecionada 
                          remetenteNome="Administração"
                          destinatarios={destinatariosVolta}
                          titulo="Mensagem (Viagem de Volta)"
                          contexto={`rota_${linha.id_linha}_VOLTA`}
                        />
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          
          {/* Controles de Paginação */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', borderTop: '1px solid #e5e7eb', background: '#f9fafb' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                Mostrar:
              </span>
              <select 
                value={itensPorPagina} 
                onChange={(e) => setItensPorPagina(Number(e.target.value))}
                style={{ padding: '0.25rem 0.5rem', borderRadius: '4px', border: '1px solid #d1d5db' }}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
            
            <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>
              Página <strong>{paginaAtual}</strong> de <strong>{Math.max(1, totalPaginas)}</strong> (Total: {dadosFiltrados.length})
            </span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button 
                onClick={() => setPaginaAtual(p => Math.max(1, p - 1))}
                disabled={paginaAtual <= 1}
                style={{ padding: '0.5rem 1rem', border: '1px solid #d1d5db', background: paginaAtual <= 1 ? '#f3f4f6' : '#fff', borderRadius: '6px', cursor: paginaAtual <= 1 ? 'not-allowed' : 'pointer' }}
              >
                Anterior
              </button>
              <button 
                onClick={() => setPaginaAtual(p => Math.min(totalPaginas, p + 1))}
                disabled={paginaAtual >= totalPaginas}
                style={{ padding: '0.5rem 1rem', border: '1px solid #d1d5db', background: paginaAtual >= totalPaginas ? '#f3f4f6' : '#fff', borderRadius: '6px', cursor: paginaAtual >= totalPaginas ? 'not-allowed' : 'pointer' }}
              >
                Próxima
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
