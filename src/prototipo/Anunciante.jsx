import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ANUNCIOS } from './data'
import { useStore } from './store'

// Série de demonstração (14 dias) + o que este navegador registrou de verdade no cardápio.
const BASE = [182, 204, 197, 251, 318, 342, 176, 189, 211, 206, 263, 331, 356, 190].map((imp, n) => ({ imp, clk: Math.round(imp * (0.011 + (n % 4) * 0.002)) }))
const dia = (n) => { const d = new Date(); d.setDate(d.getDate() - (13 - n)); return d }
const PECAS = ANUNCIOS.meio

export default function Anunciante() {
  const met = useStore(s => s.metricas)
  const [pedido, setPedido] = useState(null)
  const [enviado, setEnviado] = useState('')
  const vivoImp = PECAS.reduce((s, p) => s + (met.impressoes[p.id] || 0), 0)
  const vivoClk = PECAS.reduce((s, p) => s + (met.cliques[p.id] || 0), 0)
  const serie = BASE.map((d, n) => n === 13 ? { imp: d.imp + vivoImp, clk: d.clk + vivoClk } : d)
  const imp = serie.reduce((s, d) => s + d.imp, 0)
  const clk = serie.reduce((s, d) => s + d.clk, 0)
  const max = Math.max(...serie.map(d => d.imp))
  const csv = () => {
    const linhas = ['data;visualizacoes;cliques', ...serie.map((d, n) => `${dia(n).toISOString().slice(0, 10)};${d.imp};${d.clk}`)]
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([linhas.join('\n')], { type: 'text/csv' })); a.download = 'campanha-demonstracao.csv'; a.click()
  }
  const SOL = { peca: 'Substituir peça', link: 'Alterar link de destino', area: 'Ampliar abrangência', renovar: 'Solicitar renovação' }
  return (
    <div className="pn">
      <aside className="pn-side">
        <div className="pn-brand"><span className="mk adv">AN</span><div><b>Anunciante exemplo</b><small>Painel do anunciante</small></div></div>
        <nav aria-label="Painel"><a className="active" href="#campanha">Campanha</a><a href="#pecas">Peças</a><a href="#contrato">Contrato</a></nav>
        <Link className="pn-out" to="/prototipo">Sair do painel</Link>
      </aside>
      <main className="pn-main">
        <div className="pn-head" id="campanha"><h1>Campanha de demonstração</h1><p><span className="pill ok">Ativa</span> Banner entre categorias, carrossel com 2 peças · Jhonny's Garage, São Domingos do Norte (ES)</p></div>
        <div className="pc lembrete-pn slate" role="note"><h2>Como sua campanha é exibida</h2>
          <ul>
            <li>O espaço é rotativo: sua peça divide a posição com outros anunciantes e fica de 5 a 10 segundos na tela antes de trocar.</li>
            <li>O anúncio aparece somente nos cardápios contratados, para o público de cada restaurante e da cidade dele.</li>
            <li>O contrato é com a FOODPORN. O restaurante não responde pelo anúncio nem recebe por ele.</li>
          </ul>
        </div>
        <div className="kpis">
          <div className="kpi"><span>Visualizações</span><b>{imp.toLocaleString('pt-BR')}</b><small>{vivoImp > 0 ? `${vivoImp} deste navegador` : 'últimos 14 dias'}</small></div>
          <div className="kpi"><span>Cliques</span><b>{clk.toLocaleString('pt-BR')}</b><small>{vivoClk > 0 ? `${vivoClk} deste navegador` : 'cliques válidos'}</small></div>
          <div className="kpi"><span>Taxa de clique</span><b>{((clk / imp) * 100).toFixed(1).replace('.', ',')}%</b><small>cliques por visualização</small></div>
          <div className="kpi"><span>Veiculação</span><b>14 de 30 dias</b><small>renovação em 16 dias</small></div>
        </div>
        <div className="pc">
          <div className="pc-row"><h2>Visualizações por dia</h2><button type="button" className="sbtn" onClick={csv}>Exportar CSV</button></div>
          <div className="chart" role="img" aria-label="Visualizações por dia nos últimos 14 dias">
            {serie.map((d, n) => (
              <div key={n} className={'bcol' + (n === 13 ? ' hoje' : '')} title={`${dia(n).toLocaleDateString('pt-BR')}: ${d.imp} visualizações, ${d.clk} cliques`}>
                <span className="v">{d.imp}</span><i style={{ height: (d.imp / max) * 100 + '%' }} /><span className="d">{dia(n).toLocaleDateString('pt-BR', { day: '2-digit' })}</span>
              </div>
            ))}
          </div>
          <p className="muted small">Uma visualização conta quando pelo menos metade do banner fica na tela por 1 segundo. Abra o <Link to="/prototipo/cardapio">cardápio</Link>, role até o banner do meio e volte aqui: o número de hoje sobe. Números de demonstração somados aos registros deste navegador.</p>
        </div>
        <div className="pc" id="pecas"><h2>Peças</h2>
          <ul className="pecas">{PECAS.map(p => (
            <li key={p.id}><div className={'ad-ban mini ' + p.estilo}><b>{p.titulo}</b><span>{p.texto}</span></div>
              <dl><div><dt>Visualizações neste navegador</dt><dd>{met.impressoes[p.id] || 0}</dd></div><div><dt>Cliques neste navegador</dt><dd>{met.cliques[p.id] || 0}</dd></div><div><dt>Status</dt><dd>Aprovada</dd></div></dl></li>
          ))}</ul>
        </div>
        <div className="pc" id="contrato"><h2>Contrato e pagamento</h2>
          <dl className="ctr"><div><dt>Período</dt><dd>30 dias</dd></div><div><dt>Locais</dt><dd>1 restaurante</dd></div><div><dt>Pagamento</dt><dd><span className="pill ok">Pago</span></dd></div><div><dt>Seus dados</dt><dd>Você vê só números agregados. Nenhum dado pessoal de consumidor é compartilhado.</dd></div></dl>
          <h2 className="mt">Solicitar alteração</h2>
          <div className="row-btns">{Object.entries(SOL).map(([k, n]) => <button key={k} type="button" className="sbtn" onClick={() => { setPedido(k); setEnviado('') }}>{n}</button>)}</div>
          {pedido && (
            <form className="form mt" onSubmit={e => { e.preventDefault(); setEnviado(SOL[pedido]); setPedido(null) }}>
              <label className="fld"><span>{SOL[pedido]}: descreva o que precisa</span><textarea rows="3" required /></label>
              <div className="row-btns"><button className="sbtn pri" type="submit">Enviar para aprovação</button><button type="button" className="sbtn" onClick={() => setPedido(null)}>Cancelar</button></div>
            </form>
          )}
          {enviado && <p className="okmsg" role="status">{enviado}: enviado para aprovação. A mudança só entra no ar depois de aprovada.</p>}
        </div>
      </main>
    </div>
  )
}
