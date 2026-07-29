/**
 * ============================================================================
 * 🌐 CÁLCULO DE CERCAS VIRTUAIS (GEOFENCING)
 * ============================================================================
 * O QUE FAZ: 
 * Aplica a Fórmula Matemática de Haversine para calcular a distância exata 
 * em linha reta (esfera) entre duas coordenadas geográficas (Lat/Lon).
 * 
 * POR QUE: 
 * O sistema usa essa função para criar uma "Cerca Virtual" em volta dos Pontos 
 * de Embarque. O Motorista só consegue apertar o botão de "Check-in" se a 
 * distância (em KM) entre o GPS dele e o Ponto for menor que a margem de erro.
 * Evita fraudes onde o motorista inicia a viagem da própria casa.
 * ============================================================================
 */
export function calcularDistancia(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371 // Raio da Terra em KM
  const dLat = (lat2 - lat1) * (Math.PI / 180)
  const dLon = (lon2 - lon1) * (Math.PI / 180)
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2)
    
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  
  return R * c // Distância em KM
}

/**
 * ============================================================================
 * ⏱️ CÁLCULO DE ETA (ESTIMATED TIME OF ARRIVAL)
 * ============================================================================
 * O QUE FAZ: 
 * Pega a distância em KM calculada pela Haversine e converte em minutos de 
 * viagem assumindo uma velocidade média urbana (ex: 30 km/h).
 * 
 * POR QUE: 
 * Alimenta os painéis dos professores com a informação "A van chega em X minutos",
 * reduzindo a ansiedade da espera e a quantidade de ligações pro administrador.
 * ============================================================================
 */
export function calcularTempoEstimado(distanciaKm: number): number {
  const velocidadeMediaKmH = 30
  const tempoHoras = distanciaKm / velocidadeMediaKmH
  return Math.ceil(tempoHoras * 60)
}
