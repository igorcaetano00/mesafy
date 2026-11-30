import { useEffect } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router-dom'
import Cardapio from './Cardapio'
import { Pedido, PedidoGerado, Conta } from './Comanda'
import Painel from './Painel'
import Anunciante from './Anunciante'
import { resetar } from './store'
import './prototipo.css'

function Faixa() {
  const { pathname } = useLocation()
  if (pathname === '/prototipo' || pathname === '/prototipo/') return null
  return (
    <div className="pt-faixa" role="note">
      <span>Protótipo FOODPORN Menu<span className="pt-long"> · dados de demonstração, nenhum pedido chega ao restaurante</span></span>
      <Link to="/prototipo">Voltar ao roteiro</Link>
    </div>
  )
}

function Hub() {
  useEffect(() => { document.title = 'Protótipo | FOODPORN Menu' }, [])
  return (
    <div className="hub">
      <header className="hub-top">
        <Link to="/" className="hub-logo"><img src="/fp/logo.webp" alt="" width="32" height="32" /><span>FOODPORN</span></Link>
        <span className="hub-tag">Protótipo navegável</span>
      </header>
      <main className="hub-main">
        <h1>Veja a plataforma pelos três lados da mesa.</h1>
        <p className="hub-lead">Cardápio, pedido, painel do restaurante e painel do anunciante funcionando de ponta a ponta. Tudo o que você fizer aqui fica só neste navegador.</p>

        <div className="hub-doors">
          <Link className="hdoor" to="/prototipo/cardapio">
            <span className="hd-k">Consumidor</span><b>Cardápio e pedido</b>
            <p>Navegue, monte o lanche com adicionais, escolha mesa, retirada ou delivery e gere a mensagem do WhatsApp.</p>
            <span className="hd-go">Abrir o cardápio</span>
          </Link>
          <Link className="hdoor" to="/prototipo/painel">
            <span className="hd-k">Restaurante</span><b>Painel do dono</b>
            <p>Mude preço e disponibilidade, baixe o QR Code e as artes, abra solicitações e acompanhe os números.</p>
            <span className="hd-go">Abrir o painel</span>
          </Link>
          <Link className="hdoor" to="/prototipo/anunciante">
            <span className="hd-k">Anunciante</span><b>Painel de campanhas</b>
            <p>Visualizações e cliques medidos de verdade neste navegador, peças, contrato e pedidos de alteração.</p>
            <span className="hd-go">Abrir o painel</span>
          </Link>
        </div>

        <section className="hub-tour" aria-labelledby="tour-t">
          <h2 id="tour-t">Roteiro sugerido, 3 minutos</h2>
          <ol>
            <li>No <Link to="/prototipo/painel/precos">painel de preços</Link>, coloque o Ozzy em promoção e marque um item como indisponível.</li>
            <li>Abra o <Link to="/prototipo/cardapio">cardápio</Link>: a promoção e o item indisponível já aparecem.</li>
            <li>Role até o banner entre categorias, adicione um lanche com adicionais e envie o pedido. Use o código 123456.</li>
            <li>Veja o número do pedido e a mensagem que foi para o WhatsApp.</li>
            <li>No <Link to="/prototipo/anunciante">painel do anunciante</Link>, a visualização do banner já foi contada.</li>
          </ol>
          <button type="button" className="hub-reset" onClick={() => { resetar(); try { sessionStorage.clear() } catch { /* ok */ } }}>Recomeçar a demonstração</button>
        </section>
      </main>
    </div>
  )
}

export default function Prototipo() {
  return (
    <div className="pt">
      <Faixa />
      <Routes>
        <Route index element={<Hub />} />
        <Route path="cardapio" element={<Cardapio />} />
        <Route path="cardapio/pedido" element={<Pedido />} />
        <Route path="cardapio/pedido/:codigo" element={<PedidoGerado />} />
        <Route path="conta" element={<Conta />} />
        <Route path="painel/*" element={<Painel />} />
        <Route path="anunciante" element={<Anunciante />} />
      </Routes>
    </div>
  )
}
