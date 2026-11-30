import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import QRCode from 'qrcode'
import '../styles/landing.css'

// ===== Configuração comercial (um lugar só) =====
// Modelo: cardápio gratuito para o restaurante, sustentado por publicidade discreta.
const WHATSAPP = '5527998816621' // Igor Caetano, criador da FOODPORN
const DEMO = '/jhonnys-garage'
const HM = 'https://hotmart.com/pt-br/marketplace/produtos/'

const MSG_RESTAURANTE = 'Olá Igor! Tenho um restaurante e quero o cardápio digital gratuito da FOODPORN.\n\nNome do estabelecimento:\nCidade:\nTipo (bar, restaurante, hamburgueria...):'
const MSG_ANUNCIANTE = 'Olá Igor! Quero anunciar nos cardápios da FOODPORN.\n\nEmpresa:\nSegmento:\nCidades ou bairros de interesse:'

// ===== Planos de anúncio: preço por cardápio (restaurante), espaço rotativo =====
const AD_MENSAL = 149.99
const AD_PLANOS = [
  { id: 'mensal', nome: 'Mensal', meses: 1, desc: 0 },
  { id: 'trimestral', nome: 'Trimestral', meses: 3, desc: 0.10 },
  { id: 'semestral', nome: 'Semestral', meses: 6, desc: 0.25 },
  { id: 'anual', nome: 'Anual', meses: 12, desc: 0.40, destaque: true },
].map(p => {
  const mes = Math.floor(AD_MENSAL * (1 - p.desc) * 100) / 100
  return { ...p, mes, total: Math.round(mes * p.meses * 100) / 100 }
})
// Relatório de EXEMPLO (ilustrativo, não é audiência real)
const EXEMPLO_RELATORIO = { visualizacoes: 3416, cliques: 46, dias: 14 }

// ===== E-books FOODPORN (Hotmart) =====
const MANUAL = {
  code: 'K105427792U', titulo: 'Manual Completo FOODPORN', sub: 'O guia definitivo do negócio de comida que fatura',
  preco: 97, de: 197, slug: 'manual-completo-foodporn-o-guia-definitivo-do-negocio-de-comida-que-fatura',
}
const EBOOKS = [
  { code: 'K105427005E', tema: 'Foto', titulo: 'A Foto que Vende', sub: 'Fotografar comida para vender mais, só com o celular', slug: 'a-foto-que-vende-como-fotografar-comida-para-vender-mais-mesmo-usando-so-o-celular' },
  { code: 'W105427281C', tema: 'Foto', titulo: 'A Foto Perfeita', sub: 'Guia completo de fotografia de alimentos com celular', slug: 'a-foto-perfeita-o-guia-completo-de-fotografia-de-alimentos-com-celular' },
  { code: 'U105427617Y', tema: 'Cardápio', titulo: 'Cardápio que Dá Água na Boca', sub: 'Como escrever um cardápio que vende sozinho', slug: 'cardapio-que-da-agua-na-boca-como-escrever-um-cardapio-que-vende-sozinho' },
  { code: 'N105427649X', tema: 'Vendas', titulo: 'Marketing para Delivery', sub: 'Lotar o delivery sem depender só do iFood', slug: 'marketing-para-delivery-como-lotar-seu-delivery-sem-depender-so-do-ifood' },
  { code: 'P105427668Q', tema: 'Marca', titulo: 'Posicionamento de Marca', sub: 'Como sair da guerra de preço', slug: 'posicionamento-de-marca-para-restaurantes-como-sair-da-guerra-de-preco' },
  { code: 'O105427688B', tema: 'Vendas', titulo: 'Atendimento que Vende', sub: 'Sua equipe vendendo como time de alta performance', slug: 'atendimento-que-vende-como-transformar-sua-equipe-em-vendedores-de-alta-performance' },
  { code: 'X105427715W', tema: 'Conteúdo', titulo: 'Instagram para Restaurantes', sub: 'Transformar seguidor em cliente', slug: 'instagram-para-restaurantes-o-guia-completo-para-transformar-seguidor-em-cliente' },
  { code: 'I105427732X', tema: 'Marca', titulo: 'Valorize e Cobre Melhor', sub: 'Aumentar preços sem perder clientes', slug: 'valorize-e-cobre-melhor-como-aumentar-seus-precos-sem-perder-clientes' },
  { code: 'W105427748V', tema: 'Conteúdo', titulo: 'Conteúdo que Dá Fome', sub: 'Posts que geram pedido imediato', slug: 'conteudo-que-da-fome-como-criar-posts-que-geram-pedido-imediato' },
  { code: 'G105427766G', tema: 'Marca', titulo: 'Comida Simples em Produto Desejado', sub: 'Transformar o comum em premium', slug: 'comida-simples-em-produto-desejado-como-transformar-o-comum-em-premium' },
]
const TEMAS = ['Todos', 'Foto', 'Cardápio', 'Vendas', 'Marca', 'Conteúdo']
const hm = (e) => `${HM}${e.slug}/${e.code}`

const brl = (v, dec = 2) => 'R$ ' + v.toFixed(dec).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')
const zap = (msg) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`

const ZapIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 12 12 0 0 0 4.6 4c1.7.7 2.1.6 2.8.5a2.4 2.4 0 0 0 1.6-1.1 2 2 0 0 0 .1-1.1c0-.1-.2-.2-.5-.3z" /></svg>
const BookIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v16H6.5a2.5 2.5 0 0 0 0 5H20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>

// Celular com o cardápio e um espaço publicitário entre categorias: a ideia inteira em uma tela.
function Phone() {
  return (
    <div className="phone" aria-hidden="true"><div className="scr">
      <div className="ph-hero"><div className="t">Jhonny's<span>Garage</span></div><span className="ph-open">Aberto até 23h</span></div>
      <div className="ph-tabs"><i className="on">Lanches</i><i>Petiscos</i><i>Carnes</i><i>Drinks</i><i>Cervejas</i></div>
      <div className="ph-item in"><div><b>Ozzy</b><small>Duplo blend, bacon, banana, coalho e mel</small></div><span className="pr">R$ 50</span><span className="q">2</span></div>
      <div className="ph-item"><div><b>Smash Duplo</b><small>Duplo blend, duplo cheddar, bacon</small></div><span className="pr">R$ 36</span><span className="q">+</span></div>
      <div className="ph-ad"><small>Publicidade</small><div className="ban"><b>Sua marca aqui</b><span>Para quem está à mesa, agora</span></div></div>
      <div className="ph-item"><div><b>Heineken 600ml</b><small>Sempre trincando</small></div><span className="pr">R$ 16</span><span className="q">+</span></div>
      <div className="ph-cart"><span>Ver pedido (2)</span><b>R$ 100,00</b></div>
    </div></div>
  )
}

// A comanda: o pedido exatamente como chega no WhatsApp do restaurante.
function Comanda() {
  return (
    <figure className="comanda" aria-label="Exemplo de pedido recebido no WhatsApp">
      <div className="cm-head"><b>Novo pedido</b><span>#JG-0125</span></div>
      <dl className="cm-meta">
        <div><dt>Cliente</dt><dd>João Silva</dd></div>
        <div><dt>Modalidade</dt><dd>Mesa 08</dd></div>
      </dl>
      <ul className="cm-items">
        <li><span>2x Ozzy</span><i /><b>R$ 100,00</b></li>
        <li><span>1x Heineken 600ml</span><i /><b>R$ 16,00</b></li>
      </ul>
      <p className="cm-obs">Obs.: um dos burgers sem banana.</p>
      <div className="cm-total"><span>Total</span><b>R$ 116,00</b></div>
      <figcaption>Pagamento: Pix · Pedido gerado pelo FOODPORN Menu</figcaption>
    </figure>
  )
}

export default function Home() {
  const [tema, setTema] = useState('Todos')
  const [menu, setMenu] = useState(false)
  const { hash } = useLocation()
  const qr = useRef()
  // Links com #secao (ex.: vindos do banner do cardápio) rolam até a seção depois da renderização
  useEffect(() => {
    if (!hash) return
    const t = setTimeout(() => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView(), 60)
    return () => clearTimeout(t)
  }, [hash])
  useEffect(() => {
    document.title = 'FOODPORN Menu | Cardápio digital gratuito com pedido no WhatsApp'
    if (qr.current) QRCode.toCanvas(qr.current, window.location.origin + DEMO, { width: 150, margin: 1, color: { dark: '#141111', light: '#ffffff' } })
  }, [])
  const lista = tema === 'Todos' ? EBOOKS : EBOOKS.filter(e => e.tema === tema)

  return (
    <div className="lp lp2">
      <header className="lp-nav"><div className="wrap">
        <a className="lp-logo" href="#topo" aria-label="FOODPORN"><img src="/fp/logo.webp" alt="" width="34" height="34" /><span>FOODPORN</span></a>
        <nav aria-label="Principal">
          <a href="#restaurantes" className="hide">Restaurantes</a>
          <a href="#anunciantes" className="hide">Anunciantes</a>
          <Link to="/prototipo" className="hide">Demonstração</Link>
          <a href="#ebooks" className="nav-ebooks hide"><BookIcon />E-books</a>
          <Link to="/login" className="hide">Entrar</Link>
          <a className="btn" href={zap(MSG_RESTAURANTE)} target="_blank" rel="noopener">Cadastrar restaurante</a>
          <button type="button" className="lp-burger" aria-expanded={menu} aria-controls="lp-menu" aria-label="Abrir menu" onClick={() => setMenu(m => !m)}><span /><span /><span /></button>
        </nav>
        {menu && (
          <div className="lp-menu" id="lp-menu" onClick={() => setMenu(false)}>
            <a href="#restaurantes">Para restaurantes</a>
            <a href="#anunciantes">Para anunciantes</a>
            <Link to="/prototipo">Ver demonstração</Link>
            <a href="#ebooks">E-books</a>
            <Link to="/login">Entrar no painel</Link>
          </div>
        )}
      </div></header>

      <section className="lp-hero" id="topo"><div className="bg" /><div className="wrap">
        <div>
          <div className="eyebrow">FOODPORN Menu · cardápio digital gratuito</div>
          <h1>Cardápio digital com pedido no WhatsApp. De graça, de verdade.</h1>
          <p className="lead">Seu cardápio no QR Code, os pedidos organizados no seu WhatsApp e os preços que você muda na hora. Sem mensalidade, sem comissão por pedido e sem fidelidade.</p>
          <div className="ctas">
            <a className="btn big glow" href={zap(MSG_RESTAURANTE)} target="_blank" rel="noopener">Cadastrar meu restaurante</a>
            <Link className="btn big ghost" to="/prototipo">Ver demonstração</Link>
          </div>
          <p className="hero-adv">É anunciante? <a href="#anunciantes">Veja os espaços no cardápio</a></p>
          <div className="stats">
            <div className="stat"><b>R$ 0</b><span>de mensalidade</span></div>
            <div className="stat"><b>0%</b><span>de comissão</span></div>
            <div className="stat"><b>1 dia</b><span>para estar no ar</span></div>
          </div>
        </div>
        <Phone />
      </div></section>

      <div className="lp-proof"><div className="wrap">
        <span>Em operação em <b>São Domingos do Norte, ES</b></span>
        <span>Funciona com o <b>WhatsApp que você já usa</b></span>
        <span>Cliente <b>não instala nada</b></span>
        <span>Montagem do cardápio <b>inclusa</b></span>
      </div></div>

      <section className="lp-doors"><div className="wrap">
        <div className="lp-center">
          <div className="eyebrow">Uma marca, duas frentes</div>
          <h2>Tudo o que faz <em>comida vender</em>.</h2>
          <p className="lead">A FOODPORN nasceu da fotografia e do marketing de comida. Hoje entrega a ferramenta e o conhecimento.</p>
        </div>
        <div className="doors">
          <a className="door" href="#restaurantes">
            <span className="tag">Ferramenta</span>
            <h3>FOODPORN Menu</h3>
            <p>Cardápio digital no QR Code com pedido pelo WhatsApp, painel de preços e montagem inclusa. Grátis para o restaurante.</p>
            <span className="go">R$ 0 por mês, sem comissão</span>
          </a>
          <a className="door alt" href="#ebooks">
            <span className="tag">Conhecimento</span>
            <h3>E-books FOODPORN</h3>
            <p>Foto, cardápio, delivery, Instagram, preço e posicionamento. Guias práticos para quem vive de comida.</p>
            <span className="go">A partir de R$ 37</span>
            <div className="covers" aria-hidden="true">
              {['K105427005E', 'U105427617Y', 'I105427732X'].map(c => <img key={c} src={`/fp/${c}.webp`} alt="" loading="lazy" />)}
            </div>
          </a>
        </div>
      </div></section>

      <section className="alt"><div className="wrap">
        <div className="eyebrow">A conta que ninguém faz</div>
        <h2>Cada pedido pelo aplicativo deixa <em>uma parte no caminho</em>.</h2>
        <div className="pain">
          <div className="card"><div className="v">Comissão</div><h3>Em cada pedido</h3><p>No marketplace, uma parte de toda venda sai do seu caixa direto para o aplicativo. Aqui, 100% do valor fica com você.</p></div>
          <div className="card"><div className="v">0</div><h3>Contatos que ficam com você</h3><p>No aplicativo, a conversa é dele. Com o FOODPORN Menu, o pedido chega no seu WhatsApp.</p></div>
          <div className="card"><div className="v">Refação</div><h3>Pedido anotado errado</h3><p>Garçom anota, cozinha interpreta, cliente reclama. Prato refeito é custo que não aparece no caixa, mas sai do lucro.</p></div>
        </div>
      </div></section>

      <section className="lp-model"><div className="wrap">
        <div className="lp-center">
          <h2>Como pode ser grátis? <em>A conta é simples.</em></h2>
          <p className="lead">Quem paga é a marca que quer aparecer no celular de quem está à mesa. O restaurante usa sem custo, e o cliente pede sem baixar nada.</p>
        </div>
        <ol className="flow">
          <li><span className="who">Restaurante</span><b>Recebe o cardápio digital sem pagar nada</b><p>QR Code, pedido no WhatsApp e painel para preços e disponibilidade.</p></li>
          <li><span className="who">Cliente</span><b>Abre o cardápio no celular e faz o pedido</b><p>Sem app, sem cadastro para olhar. Os dados dele não são vendidos para ninguém.</p></li>
          <li><span className="who">Anunciante</span><b>Paga para aparecer, com discrição</b><p>Banners identificados como publicidade, entre as categorias. Nada de pop-up ou som.</p></li>
        </ol>
      </div></section>

      <section className="alt" id="restaurantes"><div className="wrap">
        <div className="split">
          <div>
            <div className="eyebrow">Para restaurantes</div>
            <h2>O pedido chega <em>pronto</em>, como uma comanda.</h2>
            <p className="lead">Nada de pedido anotado errado. O cliente escolhe, informa mesa ou endereço, e o seu WhatsApp recebe tudo organizado, com número, itens, observações e total.</p>
            <ul className="promessas">
              <li>Sem cartão de crédito</li>
              <li>Sem fidelidade</li>
              <li>Sem taxa por pedido</li>
              <li>Bloqueio de anúncios de concorrentes</li>
            </ul>
            <div className="lembrete" role="note">
              <b>Importante sobre os anúncios</b>
              <span>A publicidade exibida no cardápio é vendida e gerida pela FOODPORN. O restaurante não é responsável pelos anúncios e não recebe pagamento por eles: em troca, usa o cardápio digital sem custo.</span>
            </div>
            <ul>
              <li><span className="dot">1</span><div><b>Chame no WhatsApp</b><span>Mande o cardápio atual em PDF ou foto. A gente monta tudo, com a sua identidade.</span></div></li>
              <li><span className="dot">2</span><div><b>Receba o QR Code</b><span>Com arte pronta para placa, display de mesa e adesivo. Imprima e cole.</span></div></li>
              <li><span className="dot">3</span><div><b>Receba pedidos</b><span>Consumo no local e retirada. Delivery com taxa por bairro em liberação gradual.</span></div></li>
            </ul>
          </div>
          <Comanda />
        </div>
      </div></section>

      <section><div className="wrap">
        <h2>Feito para quem não tem tempo para <em>sistema</em>.</h2>
        <div className="feats">
          <div className="card"><h3>Preço e disponibilidade na hora</h3><p>Acabou o item? Um toque no painel pelo celular e ele sai do cardápio.</p></div>
          <div className="card"><h3>A sua cara, não a de um aplicativo</h3><p>Logo, capa, cores e fotos do seu estabelecimento. Endereço próprio, como foodporn.com.br/seu-bar.</p></div>
          <div className="card"><h3>Mudanças maiores, a gente faz</h3><p>Prato novo, foto nova, categoria nova: abra uma solicitação no painel e nossa equipe atualiza.</p></div>
          <div className="card"><h3>Números do seu cardápio</h3><p>Acessos, pedidos gerados e os itens mais pedidos, por período.</p></div>
          <div className="card"><h3>Cliente com cadastro rápido</h3><p>Ele informa os dados no primeiro pedido e não precisa repetir nos próximos, em nenhum restaurante da rede.</p></div>
          <div className="card"><h3>Você não paga, e ponto</h3><p>Sem mensalidade, sem taxa por pedido, sem fidelidade. A receita de publicidade é da plataforma.</p></div>
        </div>
      </div></section>

      <section className="alt"><div className="wrap">
        <h2>Papel, aplicativo ou <em>FOODPORN Menu</em>?</h2>
        <div className="tbl-wrap"><table>
          <thead><tr><th></th><th>Papel e anotação</th><th>Marketplace</th><th className="me">FOODPORN Menu</th></tr></thead>
          <tbody>
            <tr><td>Mensalidade</td><td>Reimpressão a cada mudança</td><td>Plano mensal</td><td className="me">R$ 0</td></tr>
            <tr><td>Comissão por pedido</td><td>Não</td><td>Sim, sobre cada pedido</td><td className="me">Não</td></tr>
            <tr><td>Cliente precisa baixar app</td><td>Não</td><td>Sim</td><td className="me">Não</td></tr>
            <tr><td>Conversa com o cliente</td><td>No balcão</td><td>Pelo app deles</td><td className="me">No seu WhatsApp</td></tr>
            <tr><td>Mudar preço ou item</td><td>Reimprimir</td><td>Pelo app deles</td><td className="me">Na hora, no seu painel</td></tr>
            <tr><td>Identidade visual</td><td>A sua</td><td>A deles</td><td className="me">A sua</td></tr>
          </tbody>
        </table></div>
      </div></section>

      <section><div className="wrap">
        <div className="case">
          <div>
            <div className="eyebrow">Cliente piloto</div>
            <h2>Jhonny's Garage, <em>em operação</em>.</h2>
            <p className="case-txt">Hamburgueria e petiscaria em São Domingos do Norte (ES). Os 110 itens do cardápio entraram no ar em um dia, com pedido pelo QR Code da mesa direto no WhatsApp da casa.</p>
            <p className="case-note">Cardápio real: navegue à vontade. Pedidos enviados chegam de verdade na cozinha do Jhonny's.</p>
            <div style={{ marginTop: 20 }}><a className="btn big" href={DEMO} target="_blank" rel="noopener">Ver o cardápio do Jhonny's</a></div>
          </div>
          <div className="qr"><canvas ref={qr} /><small>Aponte a câmera e veja como o cliente vê</small></div>
        </div>
      </div></section>

      <section className="lp-ads alt" id="anunciantes"><div className="wrap">
        <div className="ads-grid">
          <div>
            <div className="eyebrow">Para anunciantes</div>
            <h2>Sua marca no celular de quem <em>está à mesa</em>.</h2>
            <p className="lead">Bares e restaurantes concentram gente com tempo, atenção e disposição para consumir. Apareça no cardápio dos lugares que o seu cliente frequenta, no bairro, na cidade ou na região.</p>
            <div className="ctas">
              <a className="btn big glow" href={zap(MSG_ANUNCIANTE)} target="_blank" rel="noopener">Quero anunciar</a>
            </div>
            <p className="fine-left">Primeiras praças no Espírito Santo. Cada espaço comporta um número limitado de marcas em rotação, e as reservas seguem a ordem de contato: quem chega primeiro escolhe os restaurantes.</p>
          </div>
          <div className="slots" aria-label="Posições de anúncio no cardápio">
            <div className="slot-phone" aria-hidden="true">
              <div className="sp-cover" />
              <div className="sp-ad on"><span>Topo do cardápio</span></div>
              <div className="sp-line" /><div className="sp-line short" />
              <div className="sp-ad on"><span>Entre categorias</span></div>
              <div className="sp-line" /><div className="sp-line short" /><div className="sp-line" />
              <div className="sp-ad on"><span>Final do cardápio</span></div>
            </div>
            <ul className="slot-list">
              <li><b>Banner principal</b><span>1200 x 400, no início do cardápio</span></li>
              <li><b>Banner entre categorias</b><span>1200 x 300, no meio da navegação</span></li>
              <li><b>Rotação</b><span>Várias marcas no mesmo espaço, cada uma de 5 a 10 segundos na tela</span></li>
              <li><b>Banner quadrado</b><span>600 x 600, no final do cardápio</span></li>
            </ul>
          </div>
        </div>

        <div className="feats ads-feats">
          <div className="card"><h3>Segmentação por lugar</h3><p>Um restaurante, vários, um bairro, uma cidade, um estado ou toda a rede. Dá para combinar.</p></div>
          <div className="card"><h3>Visualização que conta de verdade</h3><p>Só registramos quando pelo menos metade do banner fica na tela por um segundo. Cliques repetidos e robôs ficam de fora.</p></div>
          <div className="card"><h3>Relatório da sua campanha</h3><p>Visualizações e cliques por período, no seu painel. Sem números estimados vendidos como audiência.</p></div>
          <div className="card"><h3>Destino do seu jeito</h3><p>WhatsApp, Instagram, site, loja virtual ou landing page.</p></div>
        </div>

        <div className="ad-planos" id="planos-anuncio">
          <div className="ap-head">
            <h3 className="big">Planos de anúncio</h3>
            <p>Preço por cardápio (restaurante), por mês. O espaço é rotativo: sua marca divide a posição com outros anunciantes e aparece de 5 a 10 segundos por vez, em todas as visitas ao cardápio.</p>
          </div>
          <div className="ap-grid">
            {AD_PLANOS.map(p => (
              <div key={p.id} className={'ap' + (p.destaque ? ' on' : '')}>
                {p.destaque && <span className="ap-tag">Maior desconto</span>}
                <b className="ap-n">{p.nome}</b>
                <div className="ap-v">{brl(p.mes)}<small> /mês</small></div>
                <span className="ap-d">{p.desc ? `${Math.round(p.desc * 100)}% off · ${brl(p.total)} no período` : 'Sem fidelidade'}</span>
                {p.desc > 0 && <span className="ap-eco">Economia de {brl(AD_MENSAL * p.meses - p.total)}</span>}
                <a className={'btn' + (p.destaque ? ' glow' : ' ghost')} href={zap(`Olá Igor! Quero anunciar no plano ${p.nome} (${brl(p.mes)}/mês por cardápio).\n\nEmpresa:\nSegmento:\nRestaurantes ou cidades de interesse:`)} target="_blank" rel="noopener">Quero o {p.nome.toLowerCase()}</a>
              </div>
            ))}
          </div>
          <div className="lembrete slate" role="note">
            <b>Como sua marca é exibida</b>
            <ul>
              <li>O espaço é rotativo: sua peça divide a posição com outros anunciantes e fica de 5 a 10 segundos na tela antes de trocar.</li>
              <li>O anúncio aparece somente nos cardápios dos restaurantes contratados, para quem acessa aquele restaurante. O alcance é o público do restaurante e da cidade dele.</li>
              <li>A contratação é feita com a FOODPORN, não com o restaurante. O restaurante não responde pelo anúncio nem recebe por ele.</li>
            </ul>
          </div>
          <p className="ap-fine">Valores por cardápio. Mais restaurantes, mais exposição: a proposta soma os cardápios escolhidos. Pagamento combinado direto com a FOODPORN; a campanha entra no ar depois da aprovação da peça.</p>
        </div>

        <div className="ad-exemplo">
          <div>
            <h3 className="big">Como é o relatório da sua campanha</h3>
            <p>Você acompanha visualizações e cliques no seu painel, por dia e por restaurante. Veja um exemplo:</p>
            <a className="btn ghost" href="/prototipo/anunciante">Abrir o painel de exemplo</a>
          </div>
          <div className="ae-card" aria-label="Exemplo ilustrativo de relatório">
            <span className="ae-tag">Exemplo ilustrativo, não é audiência real</span>
            <div className="ae-kpis">
              <div><span>Visualizações</span><b>{EXEMPLO_RELATORIO.visualizacoes.toLocaleString('pt-BR')}</b></div>
              <div><span>Cliques</span><b>{EXEMPLO_RELATORIO.cliques}</b></div>
              <div><span>Taxa de clique</span><b>{((EXEMPLO_RELATORIO.cliques / EXEMPLO_RELATORIO.visualizacoes) * 100).toFixed(1).replace('.', ',')}%</b></div>
            </div>
            <small>Período de {EXEMPLO_RELATORIO.dias} dias em 1 restaurante. Uma visualização conta quando metade do banner fica 1 segundo na tela.</small>
          </div>
        </div>
      </div></section>

      <section className="lp-ebooks" id="ebooks"><div className="wrap">
        <div className="lp-center">
          <div className="eyebrow">Biblioteca FOODPORN</div>
          <h2>Sua comida é boa. Mas pela foto, <em>ninguém diria isso</em>.</h2>
          <p className="lead">E-books diretos ao ponto para quem vive de comida: foto com celular, cardápio que vende, delivery, Instagram, preço e marca. Compra segura pela Hotmart, acesso na hora.</p>
        </div>

        <a className="manual" href={hm(MANUAL)} target="_blank" rel="noopener">
          <img src={`/fp/${MANUAL.code}.webp`} alt={`Capa do ${MANUAL.titulo}`} loading="lazy" />
          <div>
            <span className="tag">O mais completo</span>
            <h3>{MANUAL.titulo}</h3>
            <p>{MANUAL.sub}. Foto, cardápio, marketing, atendimento e precificação reunidos em um único guia.</p>
            <div className="price"><s>{brl(MANUAL.de, 0)}</s><b>{brl(MANUAL.preco, 0)}</b></div>
            <span className="btn big glow">Quero o Manual Completo</span>
          </div>
        </a>

        <div className="chips" role="tablist" aria-label="Filtrar e-books por tema">
          {TEMAS.map(t => <button key={t} type="button" role="tab" aria-selected={tema === t} className={tema === t ? 'on' : ''} onClick={() => setTema(t)}>{t}</button>)}
        </div>
        <div className="books">
          {lista.map(e => (
            <a key={e.code} className="book" href={hm(e)} target="_blank" rel="noopener">
              <div className="cv"><img src={`/fp/${e.code}.webp`} alt={`Capa do e-book ${e.titulo}`} loading="lazy" width="600" height="600" /></div>
              <span className="tema">{e.tema}</span>
              <h3>{e.titulo}</h3>
              <p>{e.sub}</p>
              <div className="price"><s>R$ 67</s><b>R$ 37</b><span className="go">Comprar</span></div>
            </a>
          ))}
        </div>
        <p className="fine lp-center">Pagamento e entrega pela Hotmart, com garantia de 7 dias.</p>
      </div></section>

      <section className="alt"><div className="wrap">
        <h2>Perguntas <em>frequentes</em>.</h2>
        <div style={{ marginTop: 20 }}>
          <details><summary>É grátis mesmo? Qual é a pegadinha?</summary><p>É grátis. O restaurante não paga mensalidade nem comissão. A plataforma se sustenta com anúncios discretos dentro do cardápio, sempre identificados como publicidade.</p></details>
          <details><summary>O restaurante recebe parte da publicidade?</summary><p>Não. Em troca, o restaurante recebe a tecnologia sem custo. Toda a receita de anúncios fica com a plataforma, que banca servidores, montagem de cardápios e suporte.</p></details>
          <details><summary>O restaurante é responsável pelos anúncios?</summary><p>Não. Os anúncios são vendidos, aprovados e geridos pela FOODPORN. O restaurante não escolhe, não responde e não recebe pelos anunciantes, e o cardápio identifica cada anúncio como publicidade da plataforma.</p></details>
          <details><summary>Um concorrente pode anunciar no meu cardápio?</summary><p>Todo anúncio passa por aprovação. Conflitos de interesse são avaliados caso a caso, e você pode pedir o bloqueio de concorrentes diretos.</p></details>
          <details><summary>Os anúncios atrapalham o pedido?</summary><p>Não. Nada de pop-up, tela cheia ou som. Os banners ficam entre as categorias e nunca entre o produto e o botão de pedir.</p></details>
          <details><summary>Meus clientes vão receber propaganda no WhatsApp ou no e-mail?</summary><p>Não. Os dados dos clientes não são vendidos nem repassados para anunciantes. O anunciante vê apenas números agregados de visualizações e cliques.</p></details>
          <details><summary>Preciso de WhatsApp Business ou número novo?</summary><p>Não. Funciona com o WhatsApp que você já usa. O pedido chega como uma mensagem organizada.</p></details>
          <details><summary>Quem monta o cardápio?</summary><p>A gente. Você manda o cardápio atual em PDF ou foto e recebe o link e o QR Code prontos. Preços e disponibilidade você muda sozinho no painel.</p></details>
          <details><summary>Como anunciante, quanto custa?</summary><p>R$ 149,99 por mês, por cardápio. Nos planos de 3, 6 e 12 meses o desconto é de 10%, 25% e 40%: o anual sai por R$ 89,99 por mês. O espaço é rotativo, com cada marca de 5 a 10 segundos na tela.</p></details>
          <details><summary>Onde meu anúncio aparece?</summary><p>Somente nos cardápios dos restaurantes que você contratar, para quem acessa aquele restaurante: o público é o do restaurante e da cidade dele. No mesmo espaço, sua peça é exibida em rotação com outros anunciantes.</p></details>
          <details><summary>Quem está por trás da FOODPORN?</summary><p>Igor Caetano, profissional de marketing e negócios do Espírito Santo, especializado em comida. O atendimento é feito por ele, no WhatsApp.</p></details>
        </div>
        <div className="maker">
          <img className="av" src="/fp/logo.webp" alt="" width="72" height="72" />
          <div>
            <div className="nm">Igor Caetano, criador da FOODPORN · feito no Espírito Santo</div>
            <p>Criei a FOODPORN para ajudar negócios de comida a vender pelo que têm de melhor: o produto. Tecnologia boa não deveria ser privilégio de quem pode pagar mensalidade. Qualquer dúvida, me chama direto.</p>
            <div style={{ marginTop: 10 }}><a className="btn ghost" href={zap('Olá Igor! Vi o site da FOODPORN e quero saber mais sobre o FOODPORN Menu.')} target="_blank" rel="noopener">Falar com o Igor no WhatsApp</a></div>
          </div>
        </div>
      </div></section>

      <section className="lp-final"><div className="bg" /><div className="wrap">
        <h2>Seu cardápio no ar em 1 dia, <em>sem pagar nada</em>.</h2>
        <p className="lead" style={{ marginInline: 'auto' }}>Mande o cardápio atual pelo WhatsApp. A gente monta, você confere e recebe o link e o QR Code prontos para imprimir.</p>
        <div className="ctas">
          <a className="btn big glow" href={zap(MSG_RESTAURANTE)} target="_blank" rel="noopener">Cadastrar meu restaurante</a>
          <Link className="btn big ghost" to="/prototipo">Ver demonstração</Link>
          <a className="btn big ghost" href={zap(MSG_ANUNCIANTE)} target="_blank" rel="noopener">Quero anunciar</a>
        </div>
      </div></section>

      <footer className="lp-foot"><div className="wrap">
        <span><b>FOODPORN</b> foodporn.com.br</span>
        <span><a href="#restaurantes">Restaurantes</a> <a href="#anunciantes">Anunciantes</a> <a href="#ebooks">E-books</a> <Link to="/login">Área do cliente</Link></span>
        <span>Espírito Santo, Brasil</span>
      </div></footer>

      <a className="lp-zap" href={zap('Olá Igor! Vi o site da FOODPORN e quero saber mais.')} target="_blank" rel="noopener" aria-label="Falar no WhatsApp"><ZapIcon />WhatsApp</a>
    </div>
  )
}
