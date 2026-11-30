// Espaços publicitários do cardápio (topo, entre categorias e final).
// Enquanto não houver campanha vendida, cada espaço mostra a campanha institucional.
// Para vender um espaço: troque as peças da posição por { titulo, texto, cta, href, img? }.
export const ANUNCIOS = {
  topo: [
    { id: 'inst-topo', titulo: 'Sua empresa poderia estar aqui.', texto: 'Anuncie para quem está à mesa nos bares e restaurantes da região.', cta: 'Anuncie conosco' },
  ],
  meio: [
    { id: 'inst-meio-1', titulo: 'Seu anúncio, na hora em que o cliente escolhe.', texto: 'Banner entre as categorias do cardápio, no celular de quem está aqui agora.', cta: 'Quero anunciar' },
    { id: 'inst-meio-2', titulo: 'Academia, ótica, clínica, loja, imobiliária.', texto: 'Qualquer negócio da cidade pode aparecer aqui, com aprovação prévia.', cta: 'Ver formatos' },
  ],
  final: [
    { id: 'inst-final', titulo: 'Anuncie neste cardápio.', texto: 'Escolha o restaurante, o bairro ou a cidade e fale direto com quem consome.', cta: 'Anuncie conosco' },
  ],
}
// Link comercial com o restaurante de origem identificado
export const linkAnuncie = (slug) => `https://foodporn.com.br/?origem=${encodeURIComponent(slug)}#anunciantes`
