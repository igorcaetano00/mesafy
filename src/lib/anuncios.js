// Espaços publicitários do cardápio (topo, entre categorias e final).
// Regra de navegação: enquanto um espaço não estiver vendido, o topo mostra um destaque
// do próprio restaurante, o meio fica vazio e só o final exibe a campanha institucional.
// Para vender um espaço: preencha a posição com { id, titulo, texto, cta, href }.
export const ANUNCIOS = {
  topo: [],
  meio: [],
  final: [
    { id: 'inst-final', titulo: 'Anuncie neste cardápio.', texto: 'Escolha o restaurante, o bairro ou a cidade e fale direto com quem consome.', cta: 'Anuncie conosco' },
  ],
}
// Link comercial com o restaurante de origem identificado
export const linkAnuncie = (slug) => `https://foodporn.com.br/?origem=${encodeURIComponent(slug)}#anunciantes`
// Tempo de cada marca no espaço rotativo (regra comercial: de 5 a 10 segundos)
export const ROTACAO_MS = 8000
