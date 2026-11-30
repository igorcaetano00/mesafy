import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ANUNCIOS } from './data'
import { useStore, set, get, categoriasAtuais, precoAtual, fmt, uid, linha, useRest } from './store'

// ===== Espaço publicitário com medição de impressão visível =====
// Regra: 50% do banner na tela por 1 segundo contínuo, aba ativa, uma por peça a cada 30 min na sessão.
function registrarImpressao(id) {
  const k = 'fp-imp-' + id
  try {
    const ult = Number(sessionStorage.getItem(k) || 0)
    if (Date.now() - ult < 30 * 60 * 1000) return
    sessionStorage.setItem(k, String(Date.now()))
  } catch { /* sem sessionStorage */ }
  set(s => ({ metricas: { ...s.metricas, impressoes: { ...s.metricas.impressoes, [id]: (s.metricas.impressoes[id] || 0) + 1 } } }))
}
function registrarClique(id) {
  const k = 'fp-clk-' + id
  try {
    if (!sessionStorage.getItem('fp-imp-' + id)) return // clique só conta com impressão anterior
    const ult = Number(sessionStorage.getItem(k) || 0)
    if (Date.now() - ult < 10 * 1000) return
    sessionStorage.setItem(k, String(Date.now()))
  } catch { return }
  set(s => ({ metricas: { ...s.metricas, cliques: { ...s.metricas.cliques, [id]: (s.metricas.cliques[id] || 0) + 1 } } }))
}

export function AdSlot({ pecas, formato = 'sec' }) {
  const [i, setI] = useState(0)
  const ref = useRef()
  const atual = pecas[i % pecas.length]
  useEffect(() => {
    if (pecas.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setI(x => x + 1), 8000)
    return () => clearInterval(t)
  }, [pecas.length])
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) return
    let timer = null
    const io = new IntersectionObserver(([e]) => {
      clearTimeout(timer)
      if (e.intersectionRatio >= 0.5 && document.visibilityState === 'visible') timer = setTimeout(() => registrarImpressao(atual.id), 1000)
    }, { threshold: [0, 0.5, 1] })
    io.observe(el)
    return () => { clearTimeout(timer); io.disconnect() }
  }, [atual.id])
  return (
    <aside className={'ad ad-' + formato} aria-label="Publicidade">
      <span className="ad-label">Publicidade FOODPORN · o restaurante não é responsável por este anúncio</span>
      <a ref={ref} className={'ad-ban ' + atual.estilo} href="/#anunciantes" target="_blank" rel="noopener sponsored" onClick={() => registrarClique(atual.id)}>
        <b>{atual.titulo}</b><span>{atual.texto}</span><em>{atual.cta}</em>
      </a>
      {pecas.length > 1 && (
        <div className="ad-dots" role="tablist" aria-label="Peças do carrossel">
          {pecas.map((p, n) => <button key={p.id} type="button" role="tab" aria-selected={n === i % pecas.length} aria-label={'Peça ' + (n + 1)} onClick={() => setI(n)} />)}
        </div>
      )}
    </aside>
  )
}

// ===== Folha do produto: variações, adicionais, observação e quantidade =====
function FolhaProduto({ item, onClose, fechado }) {
  const [variacao, setVariacao] = useState(item.variacao?.opcoes[0]?.id || null)
  const [ads, setAds] = useState([])
  const [obs, setObs] = useState('')
  const [qtd, setQtd] = useState(1)
  const fechar = useRef()
  useEffect(() => {
    fechar.current?.focus()
    const k = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [onClose])
  const max = item.adicionais?.max ?? 0
  const toggle = (id) => setAds(a => a.includes(id) ? a.filter(x => x !== id) : a.length >= max ? a : [...a, id])
  const l = linha({ id: item.id, qtd, variacao, adicionais: ads }, get().produtos)
  const adicionar = () => {
    set(s => ({ carrinho: [...s.carrinho, { uid: uid(), id: item.id, qtd, variacao, adicionais: ads, obs: obs.trim() }] }))
    onClose(true)
  }
  return (
    <div className="sheet-bg" onClick={() => onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-t" onClick={e => e.stopPropagation()}>
        <button ref={fechar} type="button" className="sheet-x" onClick={() => onClose()} aria-label="Fechar">×</button>
        <h2 id="sheet-t">{item.nome}</h2>
        {item.desc && <p className="sheet-desc">{item.desc}</p>}
        <div className="sheet-preco">{item.promo ? <><s>{fmt(item.preco)}</s> {fmt(item.promo)}</> : fmt(item.preco)}</div>

        {item.variacao && (
          <fieldset className="grp"><legend>{item.variacao.nome}<small>Obrigatório</small></legend>
            {item.variacao.opcoes.map(o => (
              <label key={o.id} className="opt"><input type="radio" name="var" checked={variacao === o.id} onChange={() => setVariacao(o.id)} /><span>{o.nome}</span>{o.preco > 0 && <b>+ {fmt(o.preco)}</b>}</label>
            ))}
          </fieldset>
        )}
        {item.adicionais && (
          <fieldset className="grp"><legend>{item.adicionais.nome}<small>Até {max}</small></legend>
            {item.adicionais.opcoes.map(o => (
              <label key={o.id} className={'opt' + (!ads.includes(o.id) && ads.length >= max ? ' off' : '')}>
                <input type="checkbox" checked={ads.includes(o.id)} onChange={() => toggle(o.id)} /><span>{o.nome}</span><b>{o.preco ? '+ ' + fmt(o.preco) : 'Grátis'}</b>
              </label>
            ))}
          </fieldset>
        )}
        <label className="obs"><span>Observação</span><textarea rows="2" maxLength="140" placeholder="Ex.: ponto da carne, sem cebola" value={obs} onChange={e => setObs(e.target.value)} /></label>
        <div className="sheet-foot">
          <div className="qtd" aria-label="Quantidade">
            <button type="button" onClick={() => setQtd(q => Math.max(1, q - 1))} aria-label="Diminuir">−</button>
            <output>{qtd}</output>
            <button type="button" onClick={() => setQtd(q => Math.min(99, q + 1))} aria-label="Aumentar">+</button>
          </div>
          <button type="button" className="add" onClick={adicionar} disabled={fechado}>{fechado ? 'Fechado agora' : 'Adicionar ' + fmt(l.total)}</button>
        </div>
      </div>
    </div>
  )
}

export default function Cardapio() {
  const R = useRest()
  const overrides = useStore(s => s.produtos)
  const carrinho = useStore(s => s.carrinho)
  const cats = useMemo(() => categoriasAtuais(overrides), [overrides])
  const [q, setQ] = useState('')
  const [aberto, setAberto] = useState(null)
  const [ativa, setAtiva] = useState(cats[0].id)
  const [toast, setToast] = useState('')
  const nav = useNavigate()

  useEffect(() => {
    document.title = `${R.nome} | Cardápio (protótipo)`
    set(s => ({ metricas: { ...s.metricas, acessos: (s.metricas.acessos || 0) + 1 } }))
  }, [])
  // Destaca a aba da categoria visível
  useEffect(() => {
    const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting && setAtiva(e.target.id.replace('cat-', ''))) }, { rootMargin: '-45% 0px -50% 0px' })
    document.querySelectorAll('.cat').forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [q])
  useEffect(() => { document.querySelector(`[data-tab="${ativa}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }) }, [ativa])

  const termo = q.trim().toLowerCase()
  const filtradas = cats.map(c => ({ ...c, itens: c.itens.filter(i => !termo || (i.nome + ' ' + (i.desc || '')).toLowerCase().includes(termo)) })).filter(c => c.itens.length)
  const destaques = cats.flatMap(c => c.itens.filter(i => i.destaque || i.promo).map(i => ({ ...i, img: c.img })))
  const linhas = carrinho.map(l => linha(l, overrides)).filter(Boolean)
  const qtd = linhas.reduce((s, l) => s + l.qtd, 0)
  const total = linhas.reduce((s, l) => s + l.total, 0)
  const fecharFolha = (adicionou) => { setAberto(null); if (adicionou) { setToast('Adicionado ao pedido'); setTimeout(() => setToast(''), 1800) } }

  return (
    <div className="mn">
      <header className="mn-cover" style={{ backgroundImage: `url(${R.capa})` }}>
        <div className="mn-cover-in">
          <div className="mn-logo" aria-hidden="true">JG</div>
          <div>
            <h1>{R.nome}</h1>
            <p>{R.subtitulo} · {R.cidade}, {R.uf}</p>
            {R.aberto ? <span className="mn-open"><i />{R.fechaAs ? `Aberto até ${R.fechaAs}` : 'Aberto agora'}</span> : <span className="mn-open off"><i />Fechado agora</span>}
          </div>
        </div>
      </header>

      {!R.aberto && <div className="mn-closed" role="status">Estamos fechados agora. Você pode ver o cardápio, mas não enviar pedidos.</div>}
      <div className="mn-body">
        <details className="mn-info">
          <summary>Horários, endereço e contato</summary>
          <dl>
            <div><dt>Funcionamento</dt><dd>{R.horario}</dd></div>
            <div><dt>Endereço</dt><dd>{R.endereco}, {R.cidade}</dd></div>
            <div><dt>Pedidos</dt><dd>{R.modalidades.map(m => ({ mesa: 'Consumo no local', retirada: 'Retirada', delivery: 'Delivery' })[m]).join(', ') || 'Somente consulta'}</dd></div>
            <div><dt>WhatsApp</dt><dd>{R.whatsappExibicao}</dd></div>
          </dl>
        </details>

        <label className="mn-search"><span className="sr">Buscar no cardápio</span>
          <input type="search" placeholder="Buscar no cardápio" value={q} onChange={e => setQ(e.target.value)} />
        </label>

        {!termo && <AdSlot pecas={ANUNCIOS.topo} formato="pri" />}

        {!termo && destaques.length > 0 && (
          <section className="mn-dest" aria-labelledby="dest-t">
            <h2 id="dest-t">Destaques</h2>
            <div className="mn-dest-row">
              {destaques.map(i => (
                <button key={i.id} type="button" className="dcard" onClick={() => setAberto(i)}>
                  <img src={i.img} alt="" loading="lazy" />
                  <span className="dtag">{i.promo ? 'Promoção' : i.destaque}</span>
                  <b>{i.nome}</b>
                  <span>{i.promo ? <><s>{fmt(i.preco)}</s> {fmt(i.promo)}</> : fmt(i.preco)}</span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      <nav className="mn-tabs" aria-label="Categorias">
        {filtradas.map(c => (
          <a key={c.id} data-tab={c.id} href={'#cat-' + c.id} className={ativa === c.id ? 'on' : ''}
            onClick={e => { e.preventDefault(); document.getElementById('cat-' + c.id)?.scrollIntoView({ behavior: 'smooth' }) }}>{c.nome}</a>
        ))}
      </nav>

      <div className="mn-body">
        {filtradas.length === 0 && <p className="mn-empty">Nada encontrado para “{q}”. Tente outro nome.</p>}
        {filtradas.map((c, n) => (
          <div key={c.id}>
            <section className="cat" id={'cat-' + c.id} aria-labelledby={'h-' + c.id}>
              <div className="cat-head" style={{ backgroundImage: `url(${c.img})` }}><h2 id={'h-' + c.id}>{c.titulo}</h2>{c.sub && <p>{c.sub}</p>}</div>
              <ul className="itens">
                {c.itens.map(i => (
                  <li key={i.id}>
                    <button type="button" className={'it' + (i.disponivel ? '' : ' indisp')} disabled={!i.disponivel} onClick={() => setAberto(i)}>
                      <span className="it-t"><b>{i.nome}</b>{i.desc && <small>{i.desc}</small>}{!i.disponivel && <em>Indisponível no momento</em>}</span>
                      <span className="it-p">{i.promo ? <><s>{fmt(i.preco)}</s>{fmt(i.promo)}</> : fmt(precoAtual(i))}</span>
                      {i.disponivel && <span className="it-add" aria-hidden="true">+</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
            {!termo && n === 1 && <AdSlot pecas={ANUNCIOS.meio} formato="sec" />}
          </div>
        ))}
        {!termo && <AdSlot pecas={ANUNCIOS.final} formato="sec" />}
        <footer className="mn-foot">
          <p>{R.nome} · {R.endereco}, {R.cidade}</p>
          <p>Cardápio digital por <Link to="/">FOODPORN Menu</Link></p>
        </footer>
      </div>

      {qtd > 0 && R.aberto && (
        <button type="button" className="mn-cart" onClick={() => nav('/prototipo/cardapio/pedido')}>
          <span>Ver pedido ({qtd})</span><b>{fmt(total)}</b>
        </button>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
      {aberto && <FolhaProduto item={aberto} onClose={fecharFolha} fechado={!R.aberto} />}
    </div>
  )
}
