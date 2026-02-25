export interface ResultadoAnalise {
  categoria: 'Leve' | 'Medio' | 'Grave' | 'Gravissimo';
  justificativa: string;
}

// Essa função será usada para enviar os dados para a IA do Cloudflare
export const promptIA = (esperado: string, feito: string) => {
  return `Compare os textos abaixo e categorize o erro.
  Texto Esperado: "${esperado}"
  Texto do Analista: "${feito}"
  
  Categorias:
  - Leve: Erro bobo (acentos, espaços).
  - Medio: Mudança de palavra sem perder o sentido total.
  - Grave: Informação errada ou faltante.
  - Gravissimo: Fraude ou erro que fere a lei/normas.
  
  Responda apenas em JSON: {"categoria": "...", "justificativa": "..."}`;
};