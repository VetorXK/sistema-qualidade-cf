import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';

// Tipagens para o sistema
interface RegraBonus {
  categoria: string;
  minAcerto: number;
  premio: number;
}

interface Config {
  vagasHO: number;
  acertoCorteHO: number;
  pesos: { LEVE: number; MEDIO: number; GRAVE: number; GRAVISSIMO: number };
  bonificacoes: RegraBonus[];
}

export default function App() {
  // --- ESTADOS ---
  const [listaOriginal, setListaOriginal] = useState<any[]>([]);
  const [config, setConfig] = useState<Config>({
    vagasHO: 20,
    acertoCorteHO: 90,
    pesos: { LEVE: 1, MEDIO: 3, GRAVE: 5, GRAVISSIMO: 10 },
    bonificacoes: [
      { categoria: 'Diamante', minAcerto: 100, premio: 200 },
      { categoria: 'Ouro', minAcerto: 98, premio: 100 },
    ]
  });
  const [showConfig, setShowConfig] = useState(false);
  
  // Filtros
  const [filtroNome, setFiltroNome] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('Todos');

  // --- LÓGICA DE PROCESSAMENTO ---
  const processarPlanilha = (e: any) => {
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onload = (evt) => {
      const data = evt.target?.result;
      const wb = XLSX.read(data, { type: 'binary' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const raw: any[] = XLSX.utils.sheet_to_json(ws);

      const mapa = new Map();
      raw.forEach(linha => {
        const nome = linha["Operador 2"];
        if (!nome) return;
        const status = String(linha[" Status Atendimento"]).trim();
        const sev = String(linha["SEVERIDADE"] || "").toUpperCase().trim();

        if (!mapa.has(nome)) {
          mapa.set(nome, { nome, total: 0, erros: 0, L: 0, M: 0, G: 0, GG: 0, pesoTotal: 0 });
        }
        const item = mapa.get(nome);
        item.total++;
        if (status === "NÃO CONFERE") {
          item.erros++;
          if (sev === 'LEVE') { item.L++; item.pesoTotal += config.pesos.LEVE; }
          if (sev === 'MEDIO') { item.M++; item.pesoTotal += config.pesos.MEDIO; }
          if (sev === 'GRAVE') { item.G++; item.pesoTotal += config.pesos.GRAVE; }
          if (sev === 'GRAVISSIMO') { item.GG++; item.pesoTotal += config.pesos.GRAVISSIMO; }
        }
      });

      const calculado = Array.from(mapa.values()).map(a => {
        const acerto = ((a.total - a.erros) / a.total) * 100;
        // Score para o ranking: 100 - (penalidade média)
        const score = 100 - (a.pesoTotal / a.total);
        
        // Achar bônus
        const bonus = config.bonificacoes
          .filter(b => acerto >= b.minAcerto)
          .sort((x, y) => y.minAcerto - x.minAcerto)[0];

        return { ...a, acerto, score, bonus: bonus?.premio || 0, catBonus: bonus?.categoria || '-' };
      }).sort((a, b) => b.score - a.score);

      setListaOriginal(calculado.map((item, idx) => ({
        ...item,
        rank: idx + 1,
        isHO: (idx + 1) <= config.vagasHO && item.acerto >= config.acertoCorteHO
      })));
    };
    reader.readAsBinaryString(file);
  };

  // --- FILTRAGEM ---
  const listaFiltrada = useMemo(() => {
    return listaOriginal.filter(it => {
      const bateNome = it.nome.toLowerCase().includes(filtroNome.toLowerCase());
      const bateStatus = filtroStatus === 'Todos' || 
                        (filtroStatus === 'HO' && it.isHO) || 
                        (filtroStatus === 'Presencial' && !it.isHO);
      return bateNome && bateStatus;
    });
  }, [listaOriginal, filtroNome, filtroStatus]);

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', backgroundColor: '#f8f9fa' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>🛡️ Portal de Qualidade</h1>
        <button 
          onClick={() => setShowConfig(!showConfig)}
          style={{ padding: '10px 20px', cursor: 'pointer', borderRadius: '5px', border: '1px solid #ccc' }}
        >
          {showConfig ? 'Voltar para Dashboard' : '⚙️ Configurar Regras'}
        </button>
      </div>

      {showConfig ? (
        // --- TELA DE CONFIGURAÇÃO ---
        <div style={{ background: '#white', padding: '20px', borderRadius: '8px', border: '1px solid #ddd' }}>
          <h2>Configurações do Sistema</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div>
              <h3>Regras de Home Office</h3>
              <label>Limite de Vagas: </label>
              <input type="number" value={config.vagasHO} onChange={e => setConfig({...config, vagasHO: Number(e.target.value)})} /><br/><br/>
              <label>% Mínima de Acerto: </label>
              <input type="number" value={config.acertoCorteHO} onChange={e => setConfig({...config, acertoCorteHO: Number(e.target.value)})} />
            </div>
            <div>
              <h3>Pesos de Erro</h3>
              <label>Leve: </label> <input type="number" value={config.pesos.LEVE} onChange={e => setConfig({...config, pesos: {...config.pesos, LEVE: Number(e.target.value)}})} /><br/>
              <label>Médio: </label> <input type="number" value={config.pesos.MEDIO} onChange={e => setConfig({...config, pesos: {...config.pesos, MEDIO: Number(e.target.value)}})} /><br/>
              <label>Grave: </label> <input type="number" value={config.pesos.GRAVE} onChange={e => setConfig({...config, pesos: {...config.pesos, GRAVE: Number(e.target.value)}})} /><br/>
              <label>Gravíssimo: </label> <input type="number" value={config.pesos.GRAVISSIMO} onChange={e => setConfig({...config, pesos: {...config.pesos, GRAVISSIMO: Number(e.target.value)}})} />
            </div>
          </div>
        </div>
      ) : (
        // --- DASHBOARD PRINCIPAL ---
        <>
          <div style={{ margin: '20px 0', padding: '15px', background: '#fff', borderRadius: '8px' }}>
            <input type="file" onChange={processarPlanilha} style={{ marginBottom: '15px' }} />
            <div style={{ display: 'flex', gap: '10px' }}>
              <input 
                placeholder="Filtrar por Analista..." 
                value={filtroNome} 
                onChange={e => setFiltroNome(e.target.value)}
                style={{ padding: '8px', flex: 1 }}
              />
              <select value={filtroStatus} onChange={e => setFiltroStatus(e.target.value)} style={{ padding: '8px' }}>
                <option value="Todos">Todos os Status</option>
                <option value="HO">Apenas Home Office</option>
                <option value="Presencial">Apenas Presencial</option>
              </select>
            </div>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff' }}>
            <thead style={{ background: '#f2f2f2' }}>
              <tr>
                <th>Rank</th>
                <th>Analista</th>
                <th>Acerto %</th>
                <th>L</th>
                <th>M</th>
                <th>G</th>
                <th>GG</th>
                <th>Bônus</th>
                <th>Situação</th>
              </tr>
            </thead>
            <tbody>
              {listaFiltrada.map((it) => (
                <tr key={it.nome} style={{ borderBottom: '1px solid #eee', textAlign: 'center' }}>
                  <td>{it.rank}º</td>
                  <td style={{ textAlign: 'left', padding: '10px' }}>{it.nome}</td>
                  <td style={{ fontWeight: 'bold' }}>{it.acerto.toFixed(1)}%</td>
                  <td style={{ color: '#2980b9' }}>{it.L}</td>
                  <td style={{ color: '#f39c12' }}>{it.M}</td>
                  <td style={{ color: '#e67e22' }}>{it.G}</td>
                  <td style={{ color: '#c0392b' }}>{it.GG}</td>
                  <td style={{ color: '#27ae60' }}>{it.bonus > 0 ? `R$ ${it.bonus}` : '-'}</td>
                  <td>
                    <span style={{ 
                      padding: '4px 8px', borderRadius: '4px', color: '#fff',
                      background: it.isHO ? '#27ae60' : '#e74c3c'
                    }}>
                      {it.isHO ? 'Home Office' : 'Presencial'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}