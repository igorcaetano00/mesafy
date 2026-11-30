import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { RESTAURANTE as RBASE } from './data'
import { useStore, set, get, linha, fmt, useRest } from './store'

const MOD = { mesa: 'Consumo no local', retirada: 'Retirada no balcão', delivery: 'Delivery' }
const soDig = (s) => (s || '').replace(/\D/g, '')
const fone = (s) => { const d = soDig(s).slice(0, 11); return d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d }

function Topo({ titulo, voltar }) {
  return (
    <header className="ck-top">
      <Link to={voltar} className="ck-back" aria-label="Voltar">‹</Link>
      <div><b>{titulo}</b><span>{RBASE.nome}</span></div>
    </header>
  )
}

// Mensagem no formato do §9 da especificação
export function mensagem(p) {
  const l = []
  l.push('NOVO PEDIDO, FOODPORN MENU', '', `Pedido: #${p.codigo}`, '', `Cliente: ${p.cliente.nome}`, `Modalidade: ${MOD[p.modalidade]}`)
  if (p.modalidade === 'mesa') l.push(`Mesa: ${p.mesa}`)
  if (p.modalidade === 'retirada') l.push(`Retirada: ${p.horario}`, `Telefone: ${p.cliente.whatsapp}`)
  if (p.modalidade === 'delivery') l.push(`Endereço: ${p.end.rua}, ${p.end.numero}${p.end.compl ? ' ' + p.end.compl : ''}, ${p.end.bairro}, ${p.end.cidade}`, p.end.ref ? `Referência: ${p.end.ref}` : null, `Telefone: ${p.cliente.whatsapp}`)
  l.push('')
  p.itens.forEach(i => {
    l.push(`${i.qtd}x ${i.nome}${i.variacao ? ` (${i.variacao})` : ''}: ${fmt(i.total)}`)
    if (i.adicionais.length) l.push(`   + ${i.adicionais.join(', ')}`)
    if (i.obs) l.push(`   Obs.: ${i.obs}`)
  })
  if (p.obs) l.push('', `Observação: ${p.obs}`)
  l.push('', `Subtotal: ${fmt(p.subtotal)}`)
  if (p.modalidade === 'delivery') l.push(p.taxa == null ? 'Taxa de entrega: a confirmar pelo restaurante' : `Taxa de entrega: ${fmt(p.taxa)}`)
  l.push(`Total: ${fmt(p.total)}${p.taxa == null && p.modalidade === 'delivery' ? ' + taxa de entrega' : ''}`, '', `Pagamento: ${p.pagamento}${p.troco ? ` (troco para ${fmt(p.troco)})` : ''}`, '', 'Pedido gerado pelo FOODPORN Menu.')
  return l.filter(x => x !== null).join('\n')
}

// ===== Identificação sem senha: código de 6 dígitos (no protótipo, exibido na tela) =====
function Identificacao({ onOk }) {
  const [f, setF] = useState({ nome: '', whatsapp: '', email: '', aceite: false, marketing: false })
  const [etapa, setEtapa] = useState('dados')
  const [codigo, setCodigo] = useState('')
  const [erro, setErro] = useState('')
  const enviar = (e) => {
    e.preventDefault()
    if (f.nome.trim().length < 2) return setErro('Informe seu nome.')
    if (soDig(f.whatsapp).length < 10) return setErro('Informe um WhatsApp com DDD.')
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErro('Informe um e-mail válido.')
    if (!f.aceite) return setErro('Para continuar, aceite os termos e a política de privacidade.')
    setErro(''); setEtapa('codigo')
  }
  const confirmar = (e) => {
    e.preventDefault()
    if (codigo !== '123456') return setErro('Código incorreto. No protótipo, use 123456.')
    set(() => ({ sessao: { nome: f.nome.trim(), whatsapp: fone(f.whatsapp), email: f.email.trim(), marketing: f.marketing } }))
    onOk()
  }
  if (etapa === 'codigo') return (
    <form className="ck-card" onSubmit={confirmar}>
      <h2>Confirme seu e-mail</h2>
      <p className="muted">Enviamos um código de 6 dígitos para <b>{f.email}</b>. Ele vale por 10 minutos.</p>
      <p className="demo-hint">Protótipo: nenhum e-mail é enviado. Use o código <b>123456</b>.</p>
      <label className="fld"><span>Código</span><input inputMode="numeric" autoComplete="one-time-code" maxLength="6" value={codigo} onChange={e => setCodigo(soDig(e.target.value))} autoFocus /></label>
      {erro && <p className="err" role="alert">{erro}</p>}
      <button className="pbtn" type="submit">Confirmar e continuar</button>
      <button className="lnk" type="button" onClick={() => setEtapa('dados')}>Corrigir meus dados</button>
    </form>
  )
  return (
    <form className="ck-card" onSubmit={enviar}>
      <h2>Seus dados</h2>
      <p className="muted">Só no primeiro pedido. Depois, você pede em qualquer restaurante da rede sem preencher de novo.</p>
      <label className="fld"><span>Nome</span><input autoComplete="name" value={f.nome} onChange={e => setF({ ...f, nome: e.target.value })} /></label>
      <label className="fld"><span>WhatsApp</span><input inputMode="tel" autoComplete="tel" value={f.whatsapp} onChange={e => setF({ ...f, whatsapp: fone(e.target.value) })} placeholder="(27) 99999-9999" /></label>
      <label className="fld"><span>E-mail</span><input type="email" autoComplete="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /><small>Usado para entrar na sua conta, sem senha.</small></label>
      <label className="chk"><input type="checkbox" checked={f.aceite} onChange={e => setF({ ...f, aceite: e.target.checked })} /><span>Li e aceito os termos de uso e a política de privacidade.</span></label>
      <label className="chk"><input type="checkbox" checked={f.marketing} onChange={e => setF({ ...f, marketing: e.target.checked })} /><span>Quero receber novidades por e-mail (opcional).</span></label>
      {erro && <p className="err" role="alert">{erro}</p>}
      <button className="pbtn" type="submit">Receber código por e-mail</button>
    </form>
  )
}

export function Pedido() {
  const R = useRest()
  const overrides = useStore(s => s.produtos)
  const carrinho = useStore(s => s.carrinho)
  const sessao = useStore(s => s.sessao)
  const nav = useNavigate()
  const [mod, setMod] = useState(R.modalidades[0] || 'mesa')
  const [mesa, setMesa] = useState('')
  const [horario, setHorario] = useState('Assim que possível')
  const [end, setEnd] = useState({ cep: '', rua: '', numero: '', compl: '', bairro: '', cidade: R.cidade, ref: '' })
  const [pag, setPag] = useState('Pix')
  const [troco, setTroco] = useState('')
  const [obs, setObs] = useState('')
  const [erro, setErro] = useState('')
  const [buscando, setBuscando] = useState(false)

  useEffect(() => { document.title = 'Seu pedido | protótipo' }, [])
  const linhas = carrinho.map(l => linha(l, overrides)).filter(Boolean)
  const disponiveis = linhas.filter(l => l.item.disponivel)
  const subtotal = disponiveis.reduce((s, l) => s + l.total, 0)
  const bairro = R.bairros.find(b => b.nome.toLowerCase() === end.bairro.trim().toLowerCase())
  const taxa = mod === 'delivery' ? (bairro ? bairro.taxa : null) : 0
  const total = subtotal + (taxa || 0)

  const qtd = (u, d) => set(s => ({ carrinho: s.carrinho.map(l => l.uid === u ? { ...l, qtd: Math.max(1, Math.min(99, l.qtd + d)) } : l) }))
  const tirar = (u) => set(s => ({ carrinho: s.carrinho.filter(l => l.uid !== u) }))

  const buscarCep = async (cep) => {
    const d = soDig(cep)
    setEnd(e => ({ ...e, cep: d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5, 8) : d }))
    if (d.length !== 8) return
    setBuscando(true)
    try {
      const r = await fetch(`https://viacep.com.br/ws/${d}/json/`).then(x => x.json())
      if (!r.erro) setEnd(e => ({ ...e, rua: r.logradouro || e.rua, bairro: r.bairro || e.bairro, cidade: r.localidade || e.cidade }))
    } catch { /* segue com preenchimento manual */ }
    setBuscando(false)
  }

  const enviar = () => {
    // Validação "no servidor": tudo recalculado a partir do cardápio atual
    const atuais = carrinho.map(l => linha(l, get().produtos)).filter(Boolean)
    if (!atuais.length) return setErro('Seu pedido está vazio.')
    if (!R.aberto) return setErro('O restaurante fechou agora. Tente mais tarde.')
    if (!R.modalidades.includes(mod)) return setErro('Escolha uma forma de receber disponível.')
    if (atuais.some(l => !l.item.disponivel)) return setErro('Algum item ficou indisponível. Remova-o para continuar.')
    if (mod === 'mesa' && !mesa.trim()) return setErro('Informe o número da mesa.')
    if (mod === 'delivery') {
      if (!end.rua.trim() || !end.numero.trim() || !end.bairro.trim()) return setErro('Preencha rua, número e bairro.')
      if (subtotal < R.minimoDelivery) return setErro(`O pedido mínimo para delivery é ${fmt(R.minimoDelivery)}.`)
    }
    if (pag === 'Dinheiro' && troco && Number(troco.replace(',', '.')) * 100 < total) return setErro('O valor para troco precisa ser maior que o total.')
    const st = get()
    const seq = st.seq + 1
    const p = {
      codigo: `${R.prefixo}-${String(seq).padStart(4, '0')}`, criado: new Date().toISOString(), status: 'gerado',
      cliente: st.sessao, modalidade: mod, mesa: mesa.trim(), horario, end: mod === 'delivery' ? end : null,
      itens: atuais.map(l => ({ id: l.id, qtd: l.qtd, variacaoId: l.variacao, adicionaisIds: l.adicionais, nome: l.item.nome, variacao: l.v?.nome, adicionais: l.ads.map(a => a.nome), obs: l.obs, unit: l.unit, total: l.total })),
      obs: obs.trim(), subtotal, taxa: mod === 'delivery' ? taxa : 0, total, pagamento: pag,
      troco: pag === 'Dinheiro' && troco ? Math.round(Number(troco.replace(',', '.')) * 100) : null,
    }
    p.status = 'encaminhado'
    window.open('https://wa.me/?text=' + encodeURIComponent(mensagem(p)), '_blank', 'noopener')
    set(s => ({ seq, pedidos: [p, ...s.pedidos], carrinho: [] }))
    nav('/prototipo/cardapio/pedido/' + p.codigo)
  }

  if (!linhas.length) return (
    <div className="ck"><Topo titulo="Seu pedido" voltar="/prototipo/cardapio" />
      <div className="ck-empty"><p>Seu pedido está vazio.</p><Link className="pbtn" to="/prototipo/cardapio">Ver o cardápio</Link></div>
    </div>
  )

  return (
    <div className="ck">
      <Topo titulo="Seu pedido" voltar="/prototipo/cardapio" />
      <div className="ck-body">
        <section className="comanda-p" aria-label="Itens do pedido">
          <div className="cp-head"><b>Comanda</b><span>{RBASE.nome}</span></div>
          <ul>
            {linhas.map(l => (
              <li key={l.uid} className={l.item.disponivel ? '' : 'indisp'}>
                <div className="cp-row"><span>{l.qtd}x {l.item.nome}</span><i /><b>{fmt(l.total)}</b></div>
                {(l.v || l.ads.length > 0 || l.obs) && <small>{[l.v?.nome, ...l.ads.map(a => '+ ' + a.nome), l.obs && 'Obs.: ' + l.obs].filter(Boolean).join(' · ')}</small>}
                {!l.item.disponivel && <small className="err">Ficou indisponível. Remova para continuar.</small>}
                <div className="cp-ctl">
                  <button type="button" onClick={() => qtd(l.uid, -1)} aria-label="Diminuir">−</button>
                  <button type="button" onClick={() => qtd(l.uid, 1)} aria-label="Aumentar">+</button>
                  <button type="button" className="lnk" onClick={() => tirar(l.uid)}>Remover</button>
                </div>
              </li>
            ))}
          </ul>
          <div className="cp-tot"><span>Subtotal</span><b>{fmt(subtotal)}</b></div>
          <Link className="lnk" to="/prototipo/cardapio">Adicionar mais itens</Link>
        </section>

        <>
            <fieldset className="ck-card">
              <legend>Como você quer receber?</legend>
              <div className="seg">
                {R.modalidades.map(m => <button type="button" key={m} className={mod === m ? 'on' : ''} aria-pressed={mod === m} onClick={() => setMod(m)}>{MOD[m]}</button>)}
              </div>
              {R.modalidades.length === 0 && <p className="err">O restaurante não está recebendo pedidos pelo cardápio agora.</p>}
              {mod === 'mesa' && <label className="fld"><span>{R.mesas === 'numeradas' ? 'Número da mesa' : 'Mesa ou comanda'}</span><input inputMode="numeric" value={mesa} onChange={e => setMesa(e.target.value.slice(0, 6))} placeholder="Ex.: 08" /></label>}
              {mod === 'retirada' && (
                <label className="fld"><span>Horário de retirada</span>
                  <select value={horario} onChange={e => setHorario(e.target.value)}>{['Assim que possível', '19h00', '19h30', '20h00', '20h30', '21h00'].map(h => <option key={h}>{h}</option>)}</select>
                </label>
              )}
              {mod === 'delivery' && (
                <div className="grid2">
                  <label className="fld"><span>CEP {buscando && <small>buscando...</small>}</span><input inputMode="numeric" value={end.cep} onChange={e => buscarCep(e.target.value)} placeholder="00000-000" /></label>
                  <label className="fld"><span>Bairro</span><input list="bairros" value={end.bairro} onChange={e => setEnd({ ...end, bairro: e.target.value })} /><datalist id="bairros">{R.bairros.map(b => <option key={b.nome} value={b.nome} />)}</datalist></label>
                  <label className="fld span2"><span>Rua</span><input value={end.rua} onChange={e => setEnd({ ...end, rua: e.target.value })} /></label>
                  <label className="fld"><span>Número</span><input value={end.numero} onChange={e => setEnd({ ...end, numero: e.target.value })} /></label>
                  <label className="fld"><span>Complemento</span><input value={end.compl} onChange={e => setEnd({ ...end, compl: e.target.value })} /></label>
                  <label className="fld span2"><span>Ponto de referência</span><input value={end.ref} onChange={e => setEnd({ ...end, ref: e.target.value })} /></label>
                  <p className={'span2 taxa' + (taxa == null && end.bairro ? ' warn' : '')}>
                    {!end.bairro ? `Taxas cadastradas: ${R.bairros.map(b => `${b.nome} ${fmt(b.taxa)}`).join(', ')}.` : taxa == null ? 'Não há taxa cadastrada para este bairro. Ela será confirmada pelo restaurante antes de concluir a venda.' : `Taxa de entrega para ${bairro.nome}: ${fmt(taxa)}.`}
                  </p>
                </div>
              )}
            </fieldset>

            <fieldset className="ck-card">
              <legend>Pagamento na entrega ou no local</legend>
              <div className="seg wrap">{R.pagamentos.map(p => <button type="button" key={p} className={pag === p ? 'on' : ''} aria-pressed={pag === p} onClick={() => setPag(p)}>{p}</button>)}</div>
              {pag === 'Dinheiro' && <label className="fld"><span>Troco para quanto? (opcional)</span><input inputMode="decimal" value={troco} onChange={e => setTroco(e.target.value)} placeholder="Ex.: 100" /></label>}
              <label className="fld"><span>Observação do pedido</span><textarea rows="2" maxLength="200" value={obs} onChange={e => setObs(e.target.value)} /></label>
            </fieldset>

            <div className="ck-card ck-sum">
              <div><span>Subtotal</span><b>{fmt(subtotal)}</b></div>
              {mod === 'delivery' && <div><span>Entrega</span><b>{taxa == null ? 'a confirmar' : fmt(taxa)}</b></div>}
              <div className="tot"><span>Total</span><b>{fmt(total)}{mod === 'delivery' && taxa == null ? ' + entrega' : ''}</b></div>
            </div>

            {sessao ? <div className="ck-card">
              <div className="who-row"><div><b>{sessao.nome}</b><span>{sessao.whatsapp} · {sessao.email}</span></div><Link className="lnk" to="/prototipo/conta">Minha conta</Link></div>
            </div> : <Identificacao onOk={() => {}} />}

            {sessao && (
              <div className="ck-card ck-send">
                <div className="zap-aviso"><b>Último passo: toque em Enviar no WhatsApp</b><span>O WhatsApp abre com o pedido pronto. O restaurante só recebe depois que você tocar no botão de enviar da conversa.</span></div>
                {erro && <p className="err" role="alert">{erro}</p>}
                <button type="button" className="pbtn big zap" onClick={enviar}>Enviar pedido no WhatsApp</button>
                <p className="muted small">O pedido só vale depois que o restaurante confirmar na conversa.</p>
              </div>
            )}
        </>
      </div>
    </div>
  )
}

export function PedidoGerado() {
  const { codigo } = useParams()
  const p = useStore(s => s.pedidos.find(x => x.codigo === codigo))
  useEffect(() => { window.scrollTo(0, 0) }, [])
  if (!p) return <div className="ck"><Topo titulo="Pedido" voltar="/prototipo/cardapio" /><div className="ck-empty"><p>Pedido não encontrado neste navegador.</p></div></div>
  const msg = mensagem(p)
  const abrir = () => set(s => ({ pedidos: s.pedidos.map(x => x.codigo === codigo ? { ...x, status: 'encaminhado' } : x) }))
  return (
    <div className="ck">
      <Topo titulo={'Pedido #' + p.codigo} voltar="/prototipo/cardapio" />
      <div className="ck-body">
        <div className="ck-card ok">
          <h2>Pedido #{p.codigo} aberto no WhatsApp</h2>
          <p className="muted">Confira se você tocou em Enviar na conversa. O restaurante confirma o pedido por lá.</p>
          <a className="pbtn big zap" href={'https://wa.me/?text=' + encodeURIComponent(msg)} target="_blank" rel="noopener" onClick={abrir}>Abrir o WhatsApp de novo</a>
          <p className="demo-hint">Protótipo: o WhatsApp abre para você escolher um contato. Na versão real, abre direto na conversa do restaurante.</p>
          <p className="muted small">Status: {p.status === 'encaminhado' ? 'encaminhamento iniciado' : 'pedido gerado'}</p>
        </div>
        <figure className="zapmsg"><figcaption>Prévia da mensagem</figcaption><pre>{msg}</pre></figure>
        <Link className="lnk" to="/prototipo/cardapio">Voltar ao cardápio</Link>
      </div>
    </div>
  )
}

export function Conta() {
  const sessao = useStore(s => s.sessao)
  const pedidos = useStore(s => s.pedidos)
  const overrides = useStore(s => s.produtos)
  const nav = useNavigate()
  const [aviso, setAviso] = useState('')
  const repetir = (p) => {
    const disp = p.itens.filter(i => { const l = linha({ id: i.id, qtd: 1, variacao: null, adicionais: [] }, overrides); return l && l.item.disponivel })
    set(s => ({ carrinho: [...s.carrinho, ...disp.map(i => ({ uid: Math.random().toString(36).slice(2), id: i.id, qtd: i.qtd, variacao: i.variacaoId || null, adicionais: i.adicionaisIds || [], obs: i.obs || '' }))] }))
    if (disp.length < p.itens.length) setAviso('Alguns itens estão indisponíveis e ficaram de fora.')
    nav('/prototipo/cardapio/pedido')
  }
  return (
    <div className="ck">
      <Topo titulo="Minha conta" voltar="/prototipo/cardapio" />
      <div className="ck-body">
        {!sessao ? <div className="ck-card"><p>Você ainda não entrou. Faça um pedido para criar sua conta com código por e-mail.</p><Link className="pbtn" to="/prototipo/cardapio">Ver o cardápio</Link></div> : (
          <>
            <div className="ck-card"><h2>{sessao.nome}</h2><p className="muted">{sessao.whatsapp} · {sessao.email}</p>
              <p className="muted small">Novidades por e-mail: {sessao.marketing ? 'sim' : 'não'}. Você pode pedir acesso, correção ou exclusão dos seus dados a qualquer momento.</p>
              <div className="row-btns"><button type="button" className="lnk" onClick={() => set(() => ({ sessao: null }))}>Sair desta conta</button></div>
            </div>
            <div className="ck-card"><h2>Pedidos anteriores</h2>
              {aviso && <p className="err">{aviso}</p>}
              {!pedidos.length && <p className="muted">Nenhum pedido ainda.</p>}
              <ul className="hist">{pedidos.map(p => (
                <li key={p.codigo}><div><b>#{p.codigo}</b><span>{new Date(p.criado).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })} · {MOD[p.modalidade]} · {fmt(p.total)}</span></div>
                  <div className="row-btns"><Link className="lnk" to={'/prototipo/cardapio/pedido/' + p.codigo}>Ver</Link><button type="button" className="lnk" onClick={() => repetir(p)}>Repetir</button></div></li>
              ))}</ul>
              <p className="muted small">Repetir usa os preços e a disponibilidade de agora.</p>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
