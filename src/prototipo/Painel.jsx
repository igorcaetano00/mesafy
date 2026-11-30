import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Route, Routes } from 'react-router-dom'
import QRCode from 'qrcode'
import { RESTAURANTE as R, CAT_CHAMADO } from './data'
import { useStore, set, categoriasAtuais, fmt } from './store'

const URL_CARDAPIO = 'https://foodporn.com.br/' + R.slug
const PERIODOS = {
  hoje: { nome: 'Hoje', acessos: 64, pedidos: 9, encaminhados: 8 },
  d7: { nome: 'Últimos 7 dias', acessos: 412, pedidos: 58, encaminhados: 51 },
  d30: { nome: 'Últimos 30 dias', acessos: 1630, pedidos: 231, encaminhados: 204 },
  mes: { nome: 'Mês atual', acessos: 1488, pedidos: 214, encaminhados: 190 },
}
const TOP_BASE = [['Ozzy', 61], ['Heineken 600ml', 54], ['Smash Duplo', 38], ['Bolinho de Costela com Queijo', 27], ['Porção de Alcatra', 19]]

function useToast() {
  const [t, setT] = useState('')
  const show = (m) => { setT(m); clearTimeout(show.k); show.k = setTimeout(() => setT(''), 2200) }
  return [t && <div className="toast light" role="status">{t}</div>, show]
}

function Inicio() {
  const [per, setPer] = useState('d7')
  const met = useStore(s => s.metricas)
  const pedidos = useStore(s => s.pedidos)
  const [toast, show] = useToast()
  const b = PERIODOS[per]
  const vivos = { acessos: met.acessos || 0, pedidos: pedidos.length, encaminhados: pedidos.filter(p => p.status === 'encaminhado').length }
  const top = useMemo(() => {
    const m = new Map(TOP_BASE)
    pedidos.forEach(p => p.itens.forEach(i => m.set(i.nome, (m.get(i.nome) || 0) + i.qtd)))
    return [...m.entries()].sort((a, z) => z[1] - a[1]).slice(0, 5)
  }, [pedidos])
  const maxTop = top[0]?.[1] || 1
  const copiar = async () => { try { await navigator.clipboard.writeText(URL_CARDAPIO); show('Link copiado') } catch { show('Não foi possível copiar') } }
  return (
    <>
      <div className="pn-head"><h1>Olá, {R.nome}</h1><p>Seu cardápio está no ar e recebendo pedidos.</p></div>
      <div className="pn-grid">
        <div className="pc status"><span className="pill ok">Ativo</span><h2>Cardápio publicado</h2>
          <div className="url"><code>{URL_CARDAPIO.replace('https://', '')}</code><button type="button" className="sbtn" onClick={copiar}>Copiar link</button></div>
          <div className="row-btns"><Link className="sbtn" to="/prototipo/cardapio">Ver cardápio</Link><Link className="sbtn" to="/prototipo/painel/qr">Baixar QR Code</Link></div>
        </div>
        <div className="pc notice"><h2>Aviso da plataforma</h2><p>A partir de dezembro, você pode configurar taxas de entrega por bairro direto no painel, em Operação.</p></div>
      </div>

      <div className="pn-per" role="tablist" aria-label="Período">
        {Object.entries(PERIODOS).map(([k, v]) => <button type="button" role="tab" key={k} aria-selected={per === k} className={per === k ? 'on' : ''} onClick={() => setPer(k)}>{v.nome}</button>)}
      </div>
      <div className="kpis">
        {[['Acessos ao cardápio', 'acessos'], ['Pedidos gerados', 'pedidos'], ['Encaminhados ao WhatsApp', 'encaminhados']].map(([n, k]) => (
          <div className="kpi" key={k}><span>{n}</span><b>{(b[k] + vivos[k]).toLocaleString('pt-BR')}</b>{vivos[k] > 0 && <small>{vivos[k]} deste navegador</small>}</div>
        ))}
        <div className="kpi"><span>Taxa de encaminhamento</span><b>{Math.round(((b.encaminhados + vivos.encaminhados) / Math.max(1, b.pedidos + vivos.pedidos)) * 100)}%</b><small>pedidos que abriram o WhatsApp</small></div>
      </div>
      <div className="pc">
        <h2>Mais pedidos</h2>
        <ol className="bars">{top.map(([n, v]) => <li key={n}><span>{n}</span><i style={{ width: (v / maxTop) * 100 + '%' }} /><b>{v}</b></li>)}</ol>
        <p className="muted small">Números de demonstração somados aos pedidos feitos neste navegador.</p>
      </div>
      {toast}
    </>
  )
}

function LinhaPreco({ item, onSalvo }) {
  const [preco, setPreco] = useState((item.preco / 100).toFixed(2).replace('.', ','))
  const [promo, setPromo] = useState(item.promo ? (item.promo / 100).toFixed(2).replace('.', ',') : '')
  const [erro, setErro] = useState('')
  const cents = (v) => Math.round(Number(String(v).replace(/\./g, '').replace(',', '.')) * 100)
  const sujo = cents(preco) !== item.preco || (promo ? cents(promo) : null) !== (item.promo || null)
  const salvar = () => {
    const p = cents(preco), pr = promo ? cents(promo) : null
    if (!p || p <= 0) return setErro('Preço inválido')
    if (pr !== null && (!pr || pr >= p)) return setErro('A promoção precisa ser menor que o preço')
    setErro('')
    set(s => ({ produtos: { ...s.produtos, [item.id]: { ...(s.produtos[item.id] || {}), preco: p, promo: pr } } }))
    onSalvo('Preço atualizado')
  }
  const toggle = () => {
    set(s => ({ produtos: { ...s.produtos, [item.id]: { ...(s.produtos[item.id] || {}), disponivel: !item.disponivel } } }))
    onSalvo(item.disponivel ? 'Marcado como indisponível' : 'Disponível novamente')
  }
  return (
    <li className={'pr-row' + (item.disponivel ? '' : ' off')}>
      <div className="pr-n"><b>{item.nome}</b>{erro && <small className="err">{erro}</small>}</div>
      <label className="pr-f"><span>Preço</span><input inputMode="decimal" value={preco} onChange={e => setPreco(e.target.value)} aria-label={'Preço de ' + item.nome} /></label>
      <label className="pr-f"><span>Promoção</span><input inputMode="decimal" value={promo} placeholder="Sem" onChange={e => setPromo(e.target.value)} aria-label={'Preço promocional de ' + item.nome} /></label>
      <label className="sw"><input type="checkbox" checked={item.disponivel} onChange={toggle} /><span>{item.disponivel ? 'Disponível' : 'Indisponível'}</span></label>
      <button type="button" className="sbtn pri" disabled={!sujo} onClick={salvar}>Salvar</button>
    </li>
  )
}

function Precos() {
  const overrides = useStore(s => s.produtos)
  const cats = useMemo(() => categoriasAtuais(overrides), [overrides])
  const [q, setQ] = useState('')
  const [toast, show] = useToast()
  const t = q.trim().toLowerCase()
  return (
    <>
      <div className="pn-head"><h1>Preços e disponibilidade</h1><p>As mudanças aparecem no cardápio na hora. Para incluir produtos, trocar fotos ou descrições, <Link to="/prototipo/painel/chamados">abra uma solicitação</Link>.</p></div>
      <label className="pn-search"><span className="sr">Buscar produto</span><input type="search" placeholder="Buscar produto" value={q} onChange={e => setQ(e.target.value)} /></label>
      {cats.map(c => {
        const itens = c.itens.filter(i => !t || i.nome.toLowerCase().includes(t))
        if (!itens.length) return null
        return (
          <section className="pc" key={c.id}><h2>{c.titulo}</h2>
            <ul className="pr-list">{itens.map(i => <LinhaPreco key={i.id + (overrides[i.id] ? JSON.stringify(overrides[i.id]) : '')} item={i} onSalvo={show} />)}</ul>
          </section>
        )
      })}
      {toast}
    </>
  )
}

function Qr() {
  const canvas = useRef()
  const [png, setPng] = useState('')
  const [imprimir, setImprimir] = useState(null)
  useEffect(() => {
    QRCode.toCanvas(canvas.current, URL_CARDAPIO, { width: 220, margin: 1, color: { dark: '#1E1916', light: '#ffffff' } })
    QRCode.toDataURL(URL_CARDAPIO, { width: 1024, margin: 2, color: { dark: '#1E1916', light: '#ffffff' } }).then(setPng)
  }, [])
  useEffect(() => {
    if (!imprimir) return
    const fim = () => setImprimir(null)
    window.addEventListener('afterprint', fim)
    const t = setTimeout(() => window.print(), 50)
    return () => { clearTimeout(t); window.removeEventListener('afterprint', fim) }
  }, [imprimir])
  const baixar = (href, nome) => { const a = document.createElement('a'); a.href = href; a.download = nome; a.click() }
  const svg = async () => { const s = await QRCode.toString(URL_CARDAPIO, { type: 'svg', margin: 2 }); baixar(URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' })), 'qrcode-' + R.slug + '.svg') }
  const modelos = [['placa', 'Placa de parede', 'A5 vertical'], ['display', 'Display de mesa', '10 x 15 cm'], ['adesivo', 'Adesivo', '8 x 8 cm']]
  return (
    <>
      <div className="pn-head"><h1>QR Code</h1><p>Um QR Code oficial que nunca muda, mesmo quando o cardápio muda.</p></div>
      <div className="pn-grid">
        <div className="pc qrbox"><canvas ref={canvas} aria-label="QR Code do cardápio" />
          <code>{URL_CARDAPIO.replace('https://', '')}</code>
          <div className="row-btns"><button type="button" className="sbtn pri" disabled={!png} onClick={() => baixar(png, 'qrcode-' + R.slug + '.png')}>Baixar PNG</button><button type="button" className="sbtn" onClick={svg}>Baixar SVG</button></div>
        </div>
        <div className="pc"><h2>Artes prontas para imprimir</h2><p className="muted">Com o seu logo, o QR Code e a chamada para o cardápio.</p>
          <div className="modelos">
            {modelos.map(([id, n, tam]) => (
              <div key={id} className={'modelo m-' + id + (imprimir === id ? ' print-target' : '')}>
                <div className="arte">
                  <div className="a-logo">JG</div>
                  <b>{R.nome}</b>
                  {png && <img src={png} alt="" />}
                  <span>Aponte a câmera e veja o cardápio</span>
                  <small>FOODPORN Menu</small>
                </div>
                <div className="m-info"><b>{n}</b><span>{tam}</span><button type="button" className="sbtn" onClick={() => setImprimir(id)}>Imprimir</button></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

function Chamados() {
  const chamados = useStore(s => s.chamados)
  const [novo, setNovo] = useState(false)
  const [aberto, setAberto] = useState(null)
  const [f, setF] = useState({ assunto: '', categoria: CAT_CHAMADO[0], mensagem: '', anexos: [] })
  const [resp, setResp] = useState('')
  const [erro, setErro] = useState('')
  const [toast, show] = useToast()
  const criar = (e) => {
    e.preventDefault()
    if (f.assunto.trim().length < 4 || f.mensagem.trim().length < 10) return setErro('Preencha o assunto e descreva o que precisa.')
    const protocolo = 'CH-2026-' + String(42 + chamados.length - 1).padStart(4, '0')
    const c = { protocolo, assunto: f.assunto.trim(), categoria: f.categoria, status: 'Aberto', data: new Date().toISOString().slice(0, 10),
      mensagens: [{ autor: 'Restaurante', texto: f.mensagem.trim(), anexos: f.anexos }, { autor: 'FOODPORN', texto: 'Recebemos sua solicitação. Nossa equipe responde em até 1 dia útil.' }] }
    set(s => ({ chamados: [c, ...s.chamados] }))
    setF({ assunto: '', categoria: CAT_CHAMADO[0], mensagem: '', anexos: [] }); setErro(''); setNovo(false); setAberto(protocolo)
    show('Solicitação enviada. Protocolo ' + protocolo)
  }
  const responder = (p) => {
    if (!resp.trim()) return
    set(s => ({ chamados: s.chamados.map(c => c.protocolo === p ? { ...c, mensagens: [...c.mensagens, { autor: 'Restaurante', texto: resp.trim() }] } : c) }))
    setResp('')
  }
  return (
    <>
      <div className="pn-head row"><div><h1>Solicitações</h1><p>Peça inclusão de produtos, troca de fotos, novas categorias ou ajuda técnica.</p></div>
        {!novo && <button type="button" className="sbtn pri" onClick={() => setNovo(true)}>Nova solicitação</button>}</div>
      {novo && (
        <form className="pc form" onSubmit={criar}>
          <h2>Nova solicitação</h2>
          <label className="fld"><span>Assunto</span><input value={f.assunto} onChange={e => setF({ ...f, assunto: e.target.value })} placeholder="Ex.: Incluir o novo lanche Metallica" /></label>
          <label className="fld"><span>Categoria</span><select value={f.categoria} onChange={e => setF({ ...f, categoria: e.target.value })}>{CAT_CHAMADO.map(c => <option key={c}>{c}</option>)}</select></label>
          <label className="fld"><span>Mensagem</span><textarea rows="4" value={f.mensagem} onChange={e => setF({ ...f, mensagem: e.target.value })} /></label>
          <label className="fld"><span>Imagens e arquivos</span><input type="file" multiple accept="image/*,.pdf" onChange={e => setF({ ...f, anexos: [...e.target.files].map(x => x.name) })} /><small>Protótipo: os arquivos não são enviados, só o nome aparece no chamado.</small></label>
          {erro && <p className="err" role="alert">{erro}</p>}
          <div className="row-btns"><button className="sbtn pri" type="submit">Enviar solicitação</button><button type="button" className="sbtn" onClick={() => setNovo(false)}>Cancelar</button></div>
        </form>
      )}
      <ul className="tickets">
        {chamados.map(c => (
          <li key={c.protocolo} className="pc">
            <button type="button" className="tk-h" aria-expanded={aberto === c.protocolo} onClick={() => setAberto(aberto === c.protocolo ? null : c.protocolo)}>
              <div><b>{c.assunto}</b><span>{c.protocolo} · {c.categoria} · {new Date(c.data + 'T12:00').toLocaleDateString('pt-BR')}</span></div>
              <span className={'pill ' + (c.status === 'Resolvido' ? 'ok' : 'wait')}>{c.status}</span>
            </button>
            {aberto === c.protocolo && (
              <div className="tk-b">
                {c.mensagens.map((m, n) => <div key={n} className={'msg ' + (m.autor === 'FOODPORN' ? 'them' : 'me')}><b>{m.autor}</b><p>{m.texto}</p>{m.anexos?.length > 0 && <small>Anexos: {m.anexos.join(', ')}</small>}</div>)}
                {c.status !== 'Resolvido' && (
                  <div className="reply"><input value={resp} onChange={e => setResp(e.target.value)} placeholder="Escreva uma resposta" aria-label="Resposta" /><button type="button" className="sbtn" onClick={() => responder(c.protocolo)}>Enviar</button></div>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      {toast}
    </>
  )
}

export default function Painel() {
  const nav = [['', 'Início'], ['precos', 'Preços'], ['qr', 'QR Code'], ['chamados', 'Solicitações']]
  return (
    <div className="pn">
      <aside className="pn-side">
        <div className="pn-brand"><span className="mk">JG</span><div><b>{R.nome}</b><small>Painel do restaurante</small></div></div>
        <nav aria-label="Painel">
          {nav.map(([to, n]) => <NavLink key={n} end to={'/prototipo/painel' + (to ? '/' + to : '')}>{n}</NavLink>)}
        </nav>
        <Link className="pn-out" to="/prototipo">Sair do painel</Link>
      </aside>
      <main className="pn-main">
        <Routes>
          <Route index element={<Inicio />} />
          <Route path="precos" element={<Precos />} />
          <Route path="qr" element={<Qr />} />
          <Route path="chamados" element={<Chamados />} />
        </Routes>
      </main>
    </div>
  )
}
