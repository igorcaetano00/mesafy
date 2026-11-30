// Estado do protótipo: guardado só neste navegador (localStorage), para a demonstração
// funcionar de ponta a ponta sem backend. Nada sai daqui.
import { useSyncExternalStore } from 'react'
import { CATEGORIAS } from './data'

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
})

let state
try { state = { ...inicial(), ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { state = inicial() }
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
