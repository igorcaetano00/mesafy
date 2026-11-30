// Dados de DEMONSTRAÇÃO do protótipo. Itens e preços vêm do cardápio do Jhonny's Garage,
// mas nada aqui fala com o banco: nenhum pedido chega ao restaurante.
const IMG = 'https://xdmfgvvsawlfyqldbvjx.supabase.co/storage/v1/object/public/fotos/jhonnys-garage/'

export const RESTAURANTE = {
  slug: 'jhonnys-garage',
  nome: "Jhonny's Garage",
  subtitulo: 'Lanchonete e Petiscaria',
  descricao: 'Hambúrguer artesanal, porção farta e cerveja gelada. Som alto, preço justo e cara de interior.',
  cidade: 'São Domingos do Norte', uf: 'ES',
  endereco: 'Rua Exemplo, 120, Centro',
  whatsappExibicao: '27 99999-0000',
  capa: IMG + 'hero.jpg',
  prefixo: 'JG',
  horario: 'Ter a dom, 18h às 23h',
  fechaAs: '23h',
  modalidades: ['mesa', 'retirada', 'delivery'],
  pagamentos: ['Pix', 'Cartão de crédito', 'Cartão de débito', 'Dinheiro'],
  minimoDelivery: 3000,
  bairros: [
    { nome: 'Centro', taxa: 500 },
    { nome: 'Vila Nova', taxa: 700 },
    { nome: 'Bela Vista', taxa: 800 },
    { nome: 'Santa Luzia', taxa: 1000 },
  ],
}

// Grupos de adicionais e variações reutilizáveis
const ADIC_LANCHE = {
  id: 'adic-lanche', nome: 'Turbine o lanche', min: 0, max: 5,
  opcoes: [
    { id: 'a-blend', nome: 'Blend bovino', preco: 1000 },
    { id: 'a-bacon', nome: 'Bacon', preco: 800 },
    { id: 'a-provolone', nome: 'Creme de provolone', preco: 600 },
    { id: 'a-cheddar', nome: 'Cheddar', preco: 500 },
    { id: 'a-catupiry', nome: 'Catupiry', preco: 500 },
    { id: 'a-ovo', nome: 'Ovo', preco: 300 },
    { id: 'a-cebola', nome: 'Cebola caramelizada', preco: 300 },
    { id: 'a-sem-salada', nome: 'Sem salada', preco: 0 },
  ],
}
const ACOMP_PORCAO = {
  id: 'acomp', nome: 'Acompanhamento', obrigatorio: true,
  opcoes: [{ id: 'v-batata', nome: 'Batata frita', preco: 0 }, { id: 'v-aipim', nome: 'Aipim frito', preco: 0 }],
}
const ADIC_PORCAO = {
  id: 'adic-porcao', nome: 'Adicionais da porção', min: 0, max: 4,
  opcoes: [
    { id: 'p-farofa', nome: 'Farofinha', preco: 500 },
    { id: 'p-banana', nome: 'Banana frita', preco: 500 },
    { id: 'p-vinagrete', nome: 'Vinagrete', preco: 600 },
    { id: 'p-queijo', nome: 'Queijo em cubos', preco: 700 },
  ],
}
const TAMANHO_SUCO = {
  id: 'tam', nome: 'Tamanho', obrigatorio: true,
  opcoes: [{ id: 't-300', nome: 'Copo 300 ml', preco: 0 }, { id: 't-500', nome: 'Copo 500 ml', preco: 500 }],
}

const p = (id, nome, preco, extra = {}) => ({ id, nome, preco, promo: null, disponivel: true, ...extra })

export const CATEGORIAS = [
  {
    id: 'lanches', nome: 'Lanches', titulo: 'Lanches Artesanais', sub: 'Todos no pão brioche, com blend bovino feito na casa.', img: IMG + 'burger.jpg',
    itens: [
      p('ozzy', 'Ozzy', 5000, { desc: 'Duplo blend bovino, bacon, banana, queijo coalho e mel. O cabeça do cardápio.', destaque: 'Da casa', adicionais: ADIC_LANCHE }),
      p('bruxa', 'Bruxa do Mar', 5000, { desc: 'Duplo blend, bacon, cheddar, mussarela, provolone, queijo prato e salada.', destaque: 'Da casa', adicionais: ADIC_LANCHE }),
      p('smash-duplo', 'Smash Duplo', 3600, { desc: 'Duplo blend bovino, duplo cheddar e bacon.', adicionais: ADIC_LANCHE, promo: 3200 }),
      p('smash-triplo', 'Smash Triplo', 4700, { desc: 'Triplo blend bovino, triplo cheddar e bacon.', adicionais: ADIC_LANCHE }),
      p('gugu', 'Gugu', 3400, { desc: 'Blend bovino, bacon, cheddar, pickles e molho especial.', adicionais: ADIC_LANCHE }),
      p('brutus', 'Brutus', 3900, { desc: 'Blend bovino, bacon, cheddar, ovo, banana e salada.', adicionais: ADIC_LANCHE }),
      p('kiss', 'Kiss Burguer', 4500, { desc: 'Blend, empanado de cheddar ou catupiry, bacon, anéis de cebola e barbecue.', adicionais: ADIC_LANCHE, disponivel: false }),
      p('popeye', 'Popeye', 4600, { desc: 'Duplo blend, duplo bacon, duplo cheddar, pickles, molho de picles e salada.', adicionais: ADIC_LANCHE }),
    ],
  },
  {
    id: 'petiscos', nome: 'Petiscos', titulo: 'Petiscos e Batatas', sub: 'Pra dividir na mesa enquanto a cerveja chega.', img: IMG + 'petiscos.jpg',
    itens: [
      p('bol-costela', 'Bolinho de Costela com Queijo', 5500, { desc: '8 unidades.' }),
      p('bol-carne-sol', 'Bolinho de Carne de Sol com Catupiry', 5500, { desc: '8 unidades.' }),
      p('coxinha', 'Coxinha de Frango com Catupiry', 4500, { desc: '8 unidades.' }),
      p('batata-cb', 'Batata com Cheddar e Bacon', 4500, { desc: 'Batata frita coberta de cheddar e bacon.' }),
      p('batata-rustica', 'Batata Rústica', 3000, { desc: 'Com casca, temperada.' }),
    ],
  },
  {
    id: 'carnes', nome: 'Carnes', titulo: 'Porções de Carne', sub: 'Escolha o acompanhamento: batata ou aipim.', img: IMG + 'carnes.jpg',
    itens: [
      p('alcatra', 'Porção de Alcatra', 7500, { desc: 'Acompanha farofa, molho e maionese.', variacao: ACOMP_PORCAO, adicionais: ADIC_PORCAO }),
      p('carne-sol', 'Porção de Carne de Sol', 7500, { desc: 'Acompanha farofa, molho e maionese.', variacao: ACOMP_PORCAO, adicionais: ADIC_PORCAO }),
      p('picanha', 'Bife de Picanha', 16000, { desc: 'Acompanha banana, queijo, vinagrete, farofa, molho e maionese.', destaque: 'Para dois', variacao: ACOMP_PORCAO, adicionais: ADIC_PORCAO }),
    ],
  },
  {
    id: 'peixes', nome: 'Peixes', titulo: 'Peixe e Camarão', sub: 'Fritura na hora, com limão e molho rosé.', img: IMG + 'peixe.jpg',
    itens: [
      p('tilapia', 'Filé de Tilápia Completo', 7500, { desc: 'Com batata, maionese e molho rosé.' }),
      p('camarao', 'Camarão Encorpado', 8000, { desc: '10 unidades, com molho rosé.' }),
      p('piaba', 'Piaba Empanada Frita', 5700, { desc: 'Porção de piabas empanadas e fritas.' }),
    ],
  },
  {
    id: 'drinks', nome: 'Drinks', titulo: 'Drinks', sub: 'Preparados no balcão, um por vez.', img: IMG + 'drinks.jpg',
    itens: [
      p('caipirinha', 'Caipirinha', 2000, { desc: 'Limão, cachaça e açúcar.' }),
      p('gin-paraiso', 'Gin Paraíso', 3500, { desc: 'Gin, frutas vermelhas, limão e citrus.' }),
      p('aperol', 'Aperol', 3500, { desc: 'Espumante, aperol, suco de laranja e citrus.' }),
      p('lagoa-azul', 'Lagoa Azul', 2500, { desc: 'Vodka, limão, açúcar e curaçau blue.' }),
    ],
  },
  {
    id: 'cervejas', nome: 'Cervejas', titulo: 'Cervejas', sub: 'Sempre trincando.', img: IMG + 'cervejas.jpg',
    itens: [
      p('heineken-600', 'Heineken 600ml', 1600),
      p('stella-600', 'Stella Artois 600ml', 1400),
      p('original-600', 'Original 600ml', 1300),
      p('corona-ln', 'Corona long neck', 1200, { desc: 'Também Corona Zero.' }),
      p('brahma-latao', 'Brahma latão', 1000),
    ],
  },
  {
    id: 'sucos', nome: 'Sucos e refri', titulo: 'Sucos, Água e Refri', sub: 'Sucos feitos na hora.', img: IMG + 'sucos.jpg',
    itens: [
      p('suco-maracuja', 'Suco de Maracujá', 1200, { variacao: TAMANHO_SUCO }),
      p('suco-laranja', 'Suco de Laranja natural', 1400, { variacao: TAMANHO_SUCO }),
      p('limonada', 'Limonada suíça', 1500, { variacao: TAMANHO_SUCO }),
      p('refri-lata', 'Refri lata', 700, { desc: 'Coca, Guaraná, Sprite ou Fanta.' }),
      p('agua', 'Água', 500),
    ],
  },
]

// Posições de anúncio. Na versão real, a escolha vem do servidor (prioridade e peso de rotação).
export const ANUNCIOS = {
  topo: [
    { id: 'inst-topo', campanha: 'institucional', titulo: 'Sua empresa poderia estar aqui.', texto: 'Anuncie para quem está à mesa nos bares e restaurantes da sua cidade.', cta: 'Anuncie conosco', estilo: 'inst' },
  ],
  meio: [
    { id: 'demo-1', campanha: 'demo', titulo: 'Sua marca, no momento certo', texto: 'Exemplo de banner entre categorias. Formato 1200 x 300.', cta: 'Saiba mais', estilo: 'demo-a' },
    { id: 'demo-2', campanha: 'demo', titulo: 'Academia, ótica, clínica, loja', texto: 'Qualquer negócio da região pode aparecer aqui, com aprovação prévia.', cta: 'Quero anunciar', estilo: 'demo-b' },
  ],
  final: [
    { id: 'inst-final', campanha: 'institucional', titulo: 'Anuncie no FOODPORN Menu', texto: 'Segmente por restaurante, bairro, cidade ou estado.', cta: 'Ver formatos', estilo: 'inst' },
  ],
}

export const CAT_CHAMADO = ['Inclusão de produtos', 'Exclusão de produtos', 'Alteração de descrição', 'Alteração de imagem', 'Criação de categoria', 'Alteração de identidade visual', 'Problemas técnicos', 'Outros assuntos']
