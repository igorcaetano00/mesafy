// Estado do protótipo: guardado só neste navegador (localStorage), para a demonstração
// funcionar de ponta a ponta sem backend. Nada sai daqui.
import { useSyncExternalStore } from 'react'
import { CATEGORIAS, RESTAURANTE } from './data'

const KEY = 'fp-prototipo-v1'

const inicial = () => ({
  produtos: {},            // overrides do painel: { [id]: { preco, promo, disponivel } }
  carrinho: [],            // { uid, id, qtd, variacao, adicionais: [ids], obs }
  sessao: null,            // { nome, whatsapp, email }
  enderecos: [],
  pedidos: [],             // pedidos gerados neste navegador
  seq: 125,
  chamados: [
    { protocolo: 'CH-2026-0041', assunto: 'Trocar foto do Ozzy', categoria: 'Alteração de imagem', status: 'Resolvido', data: '2026-11-21',
      mensagens: [{ autor: 'Restaurante', texto: 'Tenho uma foto nova do Ozzy, segue em anexo.' }, { autor: 'FOODPORN', texto: 'Foto trocada e publicada. Confere no cardápio!' }] },
  ],
  metricas: { acessos: 0, impressoes: {}, cliques: {} },
  operacao: operacaoInicial(),
})

// ===== Operação do restaurante (editável no painel, refletida no cardápio) =====
export const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
function operacaoInicial() {
  return {
    fechado: false,
    dias: DIAS.map((_, n) => ({ ativo: n !== 1, abre: n === 0 ? '17:00' : '18:00', fecha: '23:00' })),
    modalidades: [...RESTAURANTE.modalidades],
    mesas: 'numeradas',
    preparo: 25,
    pagamentos: [...RESTAURANTE.pagamentos],
    minimoDelivery: RESTAURANTE.minimoDelivery,
    bairros: RESTAURANTE.bairros.map(b => ({ ...b })),
    whatsapp: RESTAURANTE.whatsappExibicao,
    whatsappPendente: null,
    historico: [{ quando: '2026-11-28T19:12:00', oque: 'Preço do Smash Duplo: promoção de R$ 32,00' }],
  }
}
const hm = (t) => t.replace(':00', 'h').replace(':', 'h')
export function resumoHorario(dias) {
  const ativos = dias.map((d, n) => ({ ...d, n })).filter(d => d.ativo)
  if (!ativos.length) return 'Sem horário cadastrado'
  const grupos = new Map()
  ativos.forEach(d => { const k = d.abre + '-' + d.fecha; grupos.set(k, [...(grupos.get(k) || []), d.n]) })
  return [...grupos.entries()].map(([k, ns]) => { const [a, f] = k.split('-'); return `${ns.map(n => DIAS[n].slice(0, 3).toLowerCase()).join(', ')}: ${hm(a)} às ${hm(f)}` }).join(' · ')
}
// Restaurante com as configurações do painel aplicadas
export function useRest() {
  const op = useStore(s => s.operacao)
  const hoje = op.dias[new Date().getDay()]
  return { ...RESTAURANTE, ...op, whatsappExibicao: op.whatsapp, horario: resumoHorario(op.dias), fechaAs: hoje?.ativo ? hm(hoje.fecha) : null, aberto: !op.fechado }
}
export function registrar(oque) {
  set(s => ({ operacao: { ...s.operacao, historico: [{ quando: new Date().toISOString(), oque }, ...s.operacao.historico].slice(0, 30) } }))
}

let state
try { const salvo = JSON.parse(localStorage.getItem(KEY) || '{}'); const ini = inicial(); state = { ...ini, ...salvo, operacao: { ...ini.operacao, ...(salvo.operacao || {}) } } } catch { state = inicial() }
const subs = new Set()
const salvar = () => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* modo privado */ } }

export function set(fn) {
  state = { ...state, ...fn(state) }
  salvar()
  subs.forEach(s => s())
}
export const get = () => state
export function resetar() { state = inicial(); salvar(); subs.forEach(s => s()) }
export function useStore(sel) {
  return useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb) }, () => sel(state))
}

// ===== Cardápio com os ajustes feitos no painel =====
export function produto(item, overrides = state.produtos) {
  const o = overrides[item.id] || {}
  return { ...item, ...o }
}
export function categoriasAtuais(overrides) {
  return CATEGORIAS.map(c => ({ ...c, itens: c.itens.map(i => produto(i, overrides)) }))
}
export function acharItem(id, overrides) {
  for (const c of CATEGORIAS) { const i = c.itens.find(x => x.id === id); if (i) return produto(i, overrides) }
  return null
}
export const precoAtual = (i) => (i.promo && i.promo < i.preco ? i.promo : i.preco)

// Recalcula cada linha a partir do cardápio atual: o mesmo princípio do servidor na versão real.
export function linha(l, overrides) {
  const item = acharItem(l.id, overrides)
  if (!item) return null
  const v = item.variacao?.opcoes.find(o => o.id === l.variacao)
  const ads = (item.adicionais?.opcoes || []).filter(o => l.adicionais.includes(o.id))
  const unit = precoAtual(item) + (v?.preco || 0) + ads.reduce((s, a) => s + a.preco, 0)
  return { ...l, item, v, ads, unit, total: unit * l.qtd }
}

export const fmt = (c) => 'R$ ' + (c / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')
export const uid = () => Math.random().toString(36).slice(2, 10)
