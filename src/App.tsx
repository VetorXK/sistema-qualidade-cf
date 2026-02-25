import React, { useState } from 'react';
import * as XLSX from 'xlsx';

// Definição dos Pesos
const PESOS = {
  'LEVE': 1,
  'MEDIO': 3,
  'GRAVE': 5,
  'GRAVISSIMO': 10,
  'NAO': 0
};

interface Analise {
  nome: string;
  total: number;
  errados: number;
  pesosAcumulados: number;
  contagem: { LEVE: number, MEDIO: number, GRAVE: number, GRAVISSIMO: number };
  percentualAcerto: number;
  scoreFinal: number;
  rank?: number;
  homeOffice?: boolean;
}

export default function App() {
  const [ranking, setRanking] = useState<Analise[]>([]);

  const processarPlanilha = (e: any) => {
    const file = e.target.files[0];
    const reader = new FileReader();

    reader.onload = (evt) => {
      const data = evt.target?.result;
      const wb = XLSX.read(data, { type: 'binary' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rawData: any[] = XLSX.utils.sheet_to_json(ws);

      const mapa = new Map<string, Analise>();

      rawData.forEach((linha) => {
        const nome = linha["Operador 2"];
        if (!nome) return;

        const sev = String(linha["SEVERIDADE"] || "NAO").toUpperCase().trim() as keyof typeof PESOS;
        const status = String(linha[" Status Atendimento"]).trim();

        if (!mapa.has(nome)) {
          mapa.set(nome, { 
            nome, total: 0, errados: 0, pesosAcumulados: 0,
            contagem: { LEVE: 0, MEDIO: 0, GRAVE: 0, GRAVISSIMO: 0 },
            percentualAcerto: 0, scoreFinal: 0
          });
        }

        const stats = mapa.get(nome)!;
        stats.total += 1;

        if (status === "NÃO CONFERE") {
          stats.errados += 1;
          const peso = PESOS[sev] || 0;
          stats.pesosAcumulados += peso;
          if (stats.contagem[sev as keyof typeof stats.contagem] !== undefined) {
            stats.contagem[sev as keyof typeof stats.contagem]++;
          }
        }
      });

      // Cálculo de Score Final (Justiça)
      const resultado = Array.from(mapa.values()).map(a => {
        const percAcerto = ((a.total - a.errados) / a.total) * 100;
        // O Score Final penaliza mais quem tem erros pesados
        const scoreFinal = 100 - (a.pesosAcumulados / a.total * 10); 
        return { ...a, percentualAcerto: percAcerto, scoreFinal: scoreFinal };
      }).sort((a, b) => b.scoreFinal - a.scoreFinal);

      // Regra de Ouro: Top 20 + Acerto > 90%
      const final = resultado.map((item, index) => ({
        ...item,
        rank: index + 1,
        homeOffice: (index + 1) <= 20 && item.percentualAcerto >= 90
      }));

      setRanking(final);
    };
    reader.readAsBinaryString(file);
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', backgroundColor: '#f0f2f5' }}>
      <h1>📊 Gestão de Qualidade & Home Office</h1>
      <input type="file" onChange={processarPlanilha} accept=".xlsx, .csv" />

      <div style={{ marginTop: '20px', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff' }}>
          <thead>
            <tr style={{ background: '#333', color: '#fff' }}>
              <th>Pos</th>
              <th>Analista</th>
              <th>Total</th>
              <th>% Acerto</th>
              <th>L</th>
              <th>M</th>
              <th>G</th>
              <th>GG</th>
              <th>Situação</th>
            </tr>
          </thead>
          <tbody>
            {ranking.map((res) => (
              <tr key={res.nome} style={{ borderBottom: '1px solid #ddd', textAlign: 'center' }}>
                <td>{res.rank}º</td>
                <td style={{ textAlign: 'left', padding: '10px' }}>{res.nome}</td>
                <td>{res.total}</td>
                <td style={{ fontWeight: 'bold' }}>{res.percentualAcerto.toFixed(1)}%</td>
                <td style={{ color: 'blue' }}>{res.contagem.LEVE}</td>
                <td style={{ color: 'orange' }}>{res.contagem.MEDIO}</td>
                <td style={{ color: 'red' }}>{res.contagem.GRAVE}</td>
                <td style={{ color: 'purple', fontWeight: 'bold' }}>{res.contagem.GRAVISSIMO}</td>
                <td>
                  <b style={{ color: res.homeOffice ? 'green' : 'red' }}>
                    {res.homeOffice ? '🏠 HOME OFFICE' : '🏢 PRESENCIAL'}
                  </b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}