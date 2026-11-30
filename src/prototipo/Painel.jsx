import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Route, Routes } from 'react-router-dom'
import QRCode from 'qrcode'
import { RESTAURANTE as R, CAT_CHAMADO } from './data'
import { useStore, set, categoriasAtuais, fmt, useRest, registrar, DIAS } from './store'

const URL_CARDAPIO = 'https://foodporn.com.br/' + R.slug
// ===== Números de DEMONSTRAÇÃO (base diária), somados ao que acontece neste navegador =====
const DIA = { acessos: 58, pedidos: 8.2, enviados: 7.3, ticket: 6240 }
const FUNIL = [['Acessaram o cardápio', 1], ['Abriram um produto', 0.58], ['Montaram um pedido', 0.21], ['Geraram o pedido', 0.141], ['Enviaram no WhatsApp', 0.126]]
const PICO = [['17h', 4], ['18h', 9], ['19h', 16], ['20h', 22], ['21h', 24], ['22h', 17], ['23h', 8]]
const VISTOS = [['Ozzy', 0.31], ['Bife de Picanha', 0.22], ['Smash Duplo', 0.19], ['Porção de Alcatra', 0.14], ['Gin Paraíso', 0.11]]
const PEDIDOS = [['Ozzy', 0.105], ['Heineken 600ml', 0.093], ['Smash Duplo', 0.066], ['Bolinho de Costela com Queijo', 0.047], ['Porção de Alcatra', 0.033]]
const PERIODOS = [['hoje', 'Hoje'], ['d7', 'Últimos 7 dias'], ['d30', 'Últimos 30 dias'], ['mes', 'Mês atual'], ['pers', 'Personalizado']]
const iso = (d) => d.toISOString().slice(0, 10)

function useToast() {
  const [t, setT] = useState('')
  const timer = useRef()
  const show = (m) => { setT(m); clearTimeout(timer.current); timer.current = setTimeout(() => setT(''), 2200) }
  return [t && <div className="toast light" role="status">{t}</div>, show]
}

function StatusCard({ show }) {
  const r = useRest()
  const alternar = () => {
    set(s => ({ operacao: { ...s.operacao, fechado: !s.operacao.fechado } }))
    registrar(r.aberto ? 'Cardápio fechado manualmente' : 'Cardápio reaberto')
    show(r.aberto ? 'Fechado. O cardápio não recebe pedidos.' : 'Aberto. O cardápio volta a receber pedidos.')
  }
  return (
    <div className="pc status">
      <div className="st-row">
        <div><span className={'pill ' + (r.aberto ? 'ok' : 'closed')}>{r.aberto ? 'Aberto agora' : 'Fechado agora'}</span>
          <p className="muted small">{r.aberto ? (r.fechaAs ? `Recebendo pedidos até ${r.fechaAs}` : 'Recebendo pedidos') : 'Clientes veem o cardápio, mas não conseguem pedir'}</p></div>
        <button type="button" className={'sbtn big ' + (r.aberto ? '' : 'pri')} onClick={alternar}>{r.aberto ? 'Fechar agora' : 'Abrir agora'}</button>
      </div>
      <p className="muted small">Horário: {r.horario}. <Link to="/prototipo/painel/operacao">Alterar</Link></p>
    </div>
  )
}

function Inicio() {
  const [per, setPer] = useState('d7')
  const hoje = new Date()
  const [de, setDe] = useState(iso(new Date(Date.now() - 13 * 864e5)))
  const [ate, setAte] = useState(iso(hoje))
  const met = useStore(s => s.metricas)
  const pedidos = useStore(s => s.pedidos)
  const [toast, show] = useToast()
  const dias = per === 'hoje' ? 1 : per === 'd7' ? 7 : per === 'd30' ? 30 : per === 'mes' ? hoje.getDate() : Math.min(365, Math.max(1, Math.round((Date.parse(ate) - Date.parse(de)) / 864e5) + 1))
  const vivo = { acessos: met.acessos || 0, pedidos: pedidos.length, enviados: pedidos.filter(p => p.status === 'encaminhado').length }
  const k = { acessos: Math.round(DIA.acessos * dias) + vivo.acessos, pedidos: Math.round(DIA.pedidos * dias) + vivo.pedidos, enviados: Math.round(DIA.enviados * dias) + vivo.enviados }
  const copiar = async () => { try { await navigator.clipboard.writeText(URL_CARDAPIO); show('Link copiado') } catch { show('Não foi possível copiar') } }
  const lista = (base, total) => base.map(([n, f]) => [n, Math.max(1, Math.round(f * total))])
  const vistos = lista(VISTOS, k.acessos)
  const maisPedidos = useMemo(() => {
    const m = new Map(lista(PEDIDOS, k.acessos))
    pedidos.forEach(p => p.itens.forEach(i => m.set(i.nome, (m.get(i.nome) || 0) + i.qtd)))
    return [...m.entries()].sort((a, z) => z[1] - a[1]).slice(0, 5)
  }, [pedidos, k.acessos])
  const Barras = ({ dados, sufixo = '' }) => { const max = Math.max(...dados.map(d => d[1])); return <ol className="bars">{dados.map(([n, v]) => <li key={n}><span>{n}</span><i style={{ width: (v / max) * 100 + '%' }} /><b>{v.toLocaleString('pt-BR')}{sufixo}</b></li>)}</ol> }
  return (
    <>
      <div className="pn-head"><h1>Olá, {R.nome}</h1><p>Resumo do seu cardápio e dos pedidos.</p></div>
      <div className="pn-grid">
        <StatusCard show={show} />
        <div className="pc"><h2>Seu link e QR Code</h2>
          <div className="url"><code>{URL_CARDAPIO.replace('https://', '')}</code><button type="button" className="sbtn" onClick={copiar}>Copiar link</button></div>
          <div className="row-btns"><Link className="sbtn" to="/prototipo/cardapio">Ver cardápio</Link><Link className="sbtn" to="/prototipo/painel/qr">Baixar QR Code</Link></div>
        </div>
      </div>
      <div className="pc lembrete-pn" role="note"><h2>Lembrete sobre os anúncios</h2><p>Os anúncios do seu cardápio são vendidos e geridos pela FOODPORN. Você não é responsável por eles e não recebe pagamento por eles: em troca, usa o cardápio digital sem custo. Se aparecer um concorrente direto, peça o bloqueio em Solicitações.</p></div>
      <div className="pc notice"><h2>Aviso da plataforma</h2><p>Agora você define as taxas de entrega por bairro em Operação. Bairros sem taxa aparecem para o cliente como "a confirmar".</p></div>

      <div className="pc-row mt"><h2 className="sec">Desempenho</h2><span className="pill demo">Números de demonstração</span></div>
      <div className="pn-per" role="tablist" aria-label="Período">
        {PERIODOS.map(([id, n]) => <button type="button" role="tab" key={id} aria-selected={per === id} className={per === id ? 'on' : ''} onClick={() => setPer(id)}>{n}</button>)}
      </div>
      {per === 'pers' && (
        <div className="per-custom"><label className="fld"><span>De</span><input type="date" value={de} max={ate} onChange={e => setDe(e.target.value)} /></label><label className="fld"><span>Até</span><input type="date" value={ate} min={de} onChange={e => setAte(e.target.value)} /></label><span className="muted small">{dias} dias</span></div>
      )}
      <div className="kpis">
        <div className="kpi"><span>Acessos ao cardápio</span><b>{k.acessos.toLocaleString('pt-BR')}</b><small>{vivo.acessos ? `${vivo.acessos} deste navegador` : 'visitas ao link ou QR Code'}</small></div>
        <div className="kpi"><span>Pedidos gerados</span><b>{k.pedidos.toLocaleString('pt-BR')}</b><small>{vivo.pedidos ? `${vivo.pedidos} deste navegador` : 'montados no cardápio'}</small></div>
        <div className="kpi"><span>Enviados ao WhatsApp</span><b>{k.enviados.toLocaleString('pt-BR')}</b><small>{Math.round((k.enviados / Math.max(1, k.pedidos)) * 100)}% dos pedidos gerados</small></div>
        <div className="kpi"><span>Valor médio do pedido</span><b>{fmt(DIA.ticket)}</b><small>soma dos pedidos gerados</small></div>
      </div>
      <div className="pn-grid even">
        <div className="pc"><h2>Do acesso ao pedido</h2><Barras dados={FUNIL.map(([n, f]) => [n, Math.round(f * k.acessos)])} /><p className="muted small">De cada 100 visitas, cerca de 13 viram pedido enviado.</p></div>
        <div className="pc"><h2>Horário de pico</h2><Barras dados={PICO} sufixo="%" /><p className="muted small">Participação de cada hora nos acessos.</p></div>
        <div className="pc"><h2>Produtos mais vistos</h2><Barras dados={vistos} /></div>
        <div className="pc"><h2>Produtos mais pedidos</h2><Barras dados={maisPedidos} /></div>
      </div>
      {toast}
    </>
  )
}

// Preço salva sozinho ao sair do campo (ou ao apertar Enter)
function LinhaPreco({ item, onSalvo }) {
  const paraTexto = (c) => (c ? (c / 100).toFixed(2).replace('.', ',') : '')
  const [preco, setPreco] = useState(paraTexto(item.preco))
  const [promo, setPromo] = useState(paraTexto(item.promo))
  const [estado, setEstado] = useState('')
  const [erro, setErro] = useState('')
  const cents = (v) => Math.round(Number(String(v).replace(/\./g, '').replace(',', '.')) * 100)
  const salvar = () => {
    const p = cents(preco), pr = promo.trim() ? cents(promo) : null
    if ((p === item.preco) && (pr === (item.promo || null))) return
    if (!p || p <= 0) { setErro('Preço inválido'); setEstado('erro'); return }
    if (pr !== null && (!pr || pr >= p)) { setErro('A promoção precisa ser menor que o preço'); setEstado('erro'); return }
    setErro('')
    set(s => ({ produtos: { ...s.produtos, [item.id]: { ...(s.produtos[item.id] || {}), preco: p, promo: pr } } }))
    registrar(`Preço de ${item.nome}: ${fmt(p)}${pr ? `, promoção ${fmt(pr)}` : ''}`)
    setPreco(paraTexto(p)); setPromo(paraTexto(pr))
    setEstado('salvo'); setTimeout(() => setEstado(e => e === 'salvo' ? '' : e), 2200)
  }
  const toggle = () => {
    set(s => ({ produtos: { ...s.produtos, [item.id]: { ...(s.produtos[item.id] || {}), disponivel: !item.disponivel } } }))
    registrar(`${item.nome}: ${item.disponivel ? 'indisponível' : 'disponível'}`)
    onSalvo(item.disponivel ? `${item.nome} saiu do cardápio` : `${item.nome} voltou ao cardápio`)
  }
  const enter = (e) => e.key === 'Enter' && e.currentTarget.blur()
  return (
    <li className={'pr-row' + (item.disponivel ? '' : ' off')}>
      <div className="pr-n"><b>{item.nome}</b>{erro ? <small className="err">{erro}</small> : estado === 'salvo' ? <small className="ok">Salvo</small> : null}</div>
      <label className="pr-f"><span>Preço (R$)</span><input inputMode="decimal" value={preco} onChange={e => setPreco(e.target.value)} onBlur={salvar} onKeyDown={enter} aria-label={'Preço de ' + item.nome} /></label>
      <label className="pr-f"><span>Promoção (R$)</span><input inputMode="decimal" value={promo} placeholder="Sem" onChange={e => setPromo(e.target.value)} onBlur={salvar} onKeyDown={enter} aria-label={'Preço promocional de ' + item.nome} /></label>
      <label className="sw"><input type="checkbox" checked={item.disponivel} onChange={toggle} /><span>{item.disponivel ? 'Disponível' : 'Indisponível'}</span></label>
    </li>
  )
}

function Precos() {
  const overrides = useStore(s => s.produtos)
  const cats = useMemo(() => categoriasAtuais(overrides), [overrides])
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('todas')
  const [toast, show] = useToast()
  const t = q.trim().toLowerCase()
  return (
    <>
      <div className="pn-head"><h1>Preços e disponibilidade</h1><p>Tudo é salvo sozinho quando você sai do campo, e aparece no cardápio na hora. Para incluir produtos, trocar fotos ou descrições, <Link to="/prototipo/painel/chamados">abra uma solicitação</Link>.</p></div>
      <div className="pr-tools">
        <label className="pn-search"><span className="sr">Buscar produto</span><input type="search" placeholder="Buscar produto" value={q} onChange={e => setQ(e.target.value)} /></label>
        <label className="fld inline"><span className="sr">Categoria</span><select value={cat} onChange={e => setCat(e.target.value)}><option value="todas">Todas as categorias</option>{cats.map(c => <option key={c.id} value={c.id}>{c.titulo}</option>)}</select></label>
      </div>
      {cats.filter(c => cat === 'todas' || c.id === cat).map(c => {
        const itens = c.itens.filter(i => !t || i.nome.toLowerCase().includes(t))
        if (!itens.length) return null
        return (
          <section className="pc" key={c.id}><h2>{c.titulo}</h2>
            <ul className="pr-list">{itens.map(i => <LinhaPreco key={i.id} item={i} onSalvo={show} />)}</ul>
          </section>
        )
      })}
      {toast}
    </>
  )
}

// ===== Operação: horários, atendimento, entrega, pagamento e WhatsApp =====
function Bloco({ titulo, desc, children, onSalvar, sujo }) {
  return (
    <section className="pc op-b">
      <div className="pc-row"><div><h2>{titulo}</h2>{desc && <p className="muted small">{desc}</p>}</div>
        {onSalvar && <button type="button" className="sbtn pri" disabled={!sujo} onClick={onSalvar}>Salvar</button>}</div>
      {children}
    </section>
  )
}

function Operacao() {
  const op = useStore(s => s.operacao)
  const [toast, show] = useToast()
  const [dias, setDias] = useState(op.dias)
  const [atend, setAtend] = useState({ modalidades: op.modalidades, mesas: op.mesas, preparo: op.preparo })
  const [ent, setEnt] = useState({ minimo: (op.minimoDelivery / 100).toFixed(2).replace('.', ','), bairros: op.bairros.map(b => ({ nome: b.nome, taxa: (b.taxa / 100).toFixed(2).replace('.', ',') })) })
  const [pags, setPags] = useState(op.pagamentos)
  const [zap, setZap] = useState('')
  const [erro, setErro] = useState('')
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  const cents = (v) => Math.round(Number(String(v).replace(/\./g, '').replace(',', '.')) * 100)
  const salvarOp = (patch, oque, msg) => { set(s => ({ operacao: { ...s.operacao, ...patch } })); registrar(oque); show(msg || 'Alterações salvas') }
  const tog = (arr, v) => arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v]

  const salvarDias = () => {
    if (dias.some(d => d.ativo && (!d.abre || !d.fecha))) return setErro('Preencha abertura e fechamento dos dias marcados.')
    setErro(''); salvarOp({ dias }, 'Horários de funcionamento atualizados')
  }
  const entOk = ent.bairros.every(b => b.nome.trim() && cents(b.taxa) >= 0) && cents(ent.minimo) >= 0
  const entAtual = { minimo: (op.minimoDelivery / 100).toFixed(2).replace('.', ','), bairros: op.bairros.map(b => ({ nome: b.nome, taxa: (b.taxa / 100).toFixed(2).replace('.', ',') })) }
  const salvarEnt = () => {
    if (!entOk) return setErro('Confira os bairros e as taxas.')
    setErro(''); salvarOp({ minimoDelivery: cents(ent.minimo), bairros: ent.bairros.map(b => ({ nome: b.nome.trim(), taxa: cents(b.taxa) })) }, 'Entrega: pedido mínimo e taxas por bairro')
  }
  const pedirTroca = () => {
    const d = zap.replace(/\D/g, '')
    if (d.length < 10) return setErro('Informe o novo WhatsApp com DDD.')
    setErro('')
    const f = d.slice(0, 11); const fmtz = `${f.slice(0, 2)} ${f.slice(2, 7)}-${f.slice(7)}`
    set(s => ({ operacao: { ...s.operacao, whatsappPendente: fmtz } }))
    registrar(`Troca de WhatsApp solicitada para ${fmtz}, aguardando confirmação por e-mail`)
    setZap('')
  }
  const confirmarTroca = () => salvarOp({ whatsapp: op.whatsappPendente, whatsappPendente: null }, `WhatsApp de pedidos alterado para ${op.whatsappPendente}`, 'WhatsApp de pedidos atualizado')
  const cancelarTroca = () => { set(s => ({ operacao: { ...s.operacao, whatsappPendente: null } })); registrar('Troca de WhatsApp cancelada') }

  return (
    <>
      <div className="pn-head"><h1>Operação</h1><p>Horários, formas de atendimento, entrega, pagamento e o WhatsApp que recebe os pedidos.</p></div>
      <StatusCard show={show} />
      {erro && <p className="err banner" role="alert">{erro}</p>}

      <Bloco titulo="Horários de funcionamento" desc="O cardápio mostra o horário e o aviso de aberto ou fechado." onSalvar={salvarDias} sujo={!eq(dias, op.dias)}>
        <ul className="dias">{dias.map((d, n) => (
          <li key={n} className={d.ativo ? '' : 'off'}>
            <label className="sw"><input type="checkbox" checked={d.ativo} onChange={() => setDias(dias.map((x, k) => k === n ? { ...x, ativo: !x.ativo } : x))} /><span>{DIAS[n]}</span></label>
            {d.ativo ? <><label className="pr-f"><span>Abre</span><input type="time" value={d.abre} onChange={e => setDias(dias.map((x, k) => k === n ? { ...x, abre: e.target.value } : x))} /></label>
              <label className="pr-f"><span>Fecha</span><input type="time" value={d.fecha} onChange={e => setDias(dias.map((x, k) => k === n ? { ...x, fecha: e.target.value } : x))} /></label></> : <span className="muted small">Fechado</span>}
          </li>))}</ul>
      </Bloco>

      <Bloco titulo="Como você atende" onSalvar={() => salvarOp(atend, 'Formas de atendimento atualizadas')} sujo={!eq(atend, { modalidades: op.modalidades, mesas: op.mesas, preparo: op.preparo })}>
        <div className="checks">
          {[['mesa', 'Consumo no local'], ['retirada', 'Retirada no balcão'], ['delivery', 'Delivery']].map(([v, n]) => (
            <label key={v} className="chk-l"><input type="checkbox" checked={atend.modalidades.includes(v)} onChange={() => setAtend({ ...atend, modalidades: tog(atend.modalidades, v) })} /><span>{n}</span></label>
          ))}
        </div>
        <div className="grid-op">
          <label className="fld"><span>Identificação no local</span><select value={atend.mesas} onChange={e => setAtend({ ...atend, mesas: e.target.value })}><option value="numeradas">Mesas numeradas</option><option value="livre">Mesa ou comanda (texto livre)</option></select></label>
          <label className="fld"><span>Tempo médio de preparo (min)</span><input type="number" min="5" max="180" value={atend.preparo} onChange={e => setAtend({ ...atend, preparo: Number(e.target.value) })} /></label>
        </div>
        {atend.modalidades.length === 0 && <p className="err">Sem nenhuma forma marcada, o cardápio fica só para consulta.</p>}
      </Bloco>

      <Bloco titulo="Entrega" desc="Bairros sem taxa cadastrada aparecem para o cliente como taxa a confirmar." onSalvar={salvarEnt} sujo={!eq(ent, entAtual)}>
        <label className="fld narrow"><span>Pedido mínimo para delivery (R$)</span><input inputMode="decimal" value={ent.minimo} onChange={e => setEnt({ ...ent, minimo: e.target.value })} /></label>
        <ul className="bairros">{ent.bairros.map((b, n) => (
          <li key={n}>
            <label className="pr-f grow"><span>Bairro</span><input value={b.nome} onChange={e => setEnt({ ...ent, bairros: ent.bairros.map((x, k) => k === n ? { ...x, nome: e.target.value } : x) })} /></label>
            <label className="pr-f"><span>Taxa (R$)</span><input inputMode="decimal" value={b.taxa} onChange={e => setEnt({ ...ent, bairros: ent.bairros.map((x, k) => k === n ? { ...x, taxa: e.target.value } : x) })} /></label>
            <button type="button" className="sbtn" onClick={() => setEnt({ ...ent, bairros: ent.bairros.filter((_, k) => k !== n) })} aria-label={'Remover ' + b.nome}>Remover</button>
          </li>))}</ul>
        <button type="button" className="sbtn" onClick={() => setEnt({ ...ent, bairros: [...ent.bairros, { nome: '', taxa: '' }] })}>Adicionar bairro</button>
      </Bloco>

      <Bloco titulo="Formas de pagamento" desc="Pagas direto ao restaurante, na entrega ou no local." onSalvar={() => salvarOp({ pagamentos: pags }, 'Formas de pagamento atualizadas')} sujo={!eq(pags, op.pagamentos)}>
        <div className="checks">{['Pix', 'Cartão de crédito', 'Cartão de débito', 'Dinheiro', 'Vale-refeição'].map(p => (
          <label key={p} className="chk-l"><input type="checkbox" checked={pags.includes(p)} onChange={() => setPags(tog(pags, p))} /><span>{p}</span></label>))}</div>
      </Bloco>

      <Bloco titulo="WhatsApp que recebe os pedidos" desc="Por segurança, a troca só vale depois da confirmação no e-mail do responsável.">
        <p>Número atual: <b>{op.whatsapp}</b></p>
        {op.whatsappPendente ? (
          <div className="pend">
            <p><b>Troca pendente para {op.whatsappPendente}.</b> Enviamos um link de confirmação para j•••@jhonnysgarage.com.br.</p>
            <div className="row-btns"><button type="button" className="sbtn pri" onClick={confirmarTroca}>Simular confirmação do e-mail</button><button type="button" className="sbtn" onClick={cancelarTroca}>Cancelar troca</button></div>
          </div>
        ) : (
          <div className="row-btns"><input className="zap-in" inputMode="tel" placeholder="Novo número com DDD" value={zap} onChange={e => setZap(e.target.value)} aria-label="Novo WhatsApp" /><button type="button" className="sbtn" onClick={pedirTroca}>Solicitar troca</button></div>
        )}
      </Bloco>

      <section className="pc"><h2>Histórico de alterações</h2>
        <ul className="hist-l">{op.historico.slice(0, 10).map((h, n) => <li key={n}><span>{new Date(h.quando).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</span>{h.oque}</li>)}</ul>
      </section>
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
  const nav = [['', 'Início'], ['precos', 'Preços'], ['operacao', 'Operação'], ['qr', 'QR Code'], ['chamados', 'Solicitações']]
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
          <Route path="operacao" element={<Operacao />} />
          <Route path="qr" element={<Qr />} />
          <Route path="chamados" element={<Chamados />} />
        </Routes>
      </main>
    </div>
  )
}
