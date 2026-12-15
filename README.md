SITE RECANTO PADRE FRANCISCO HABLE
==================================

Site estático: HTML, CSS e JavaScript puros. Não tem build, banco de dados nem PHP.

COMO PUBLICAR
1. Envie todo o conteúdo desta pasta para a raiz pública da hospedagem
   (public_html, www ou htdocs), mantendo a pasta "assets".
2. Pronto: index.html é a página inicial e ingressos.html é a página de ingressos.

ARQUIVOS
- index.html ........ página inicial
- ingressos.html .... compra de ingressos (calendário com datas e preços)
- styles.css ........ estilo geral (usado pelas duas páginas)
- ingressos.css ..... estilo só da página de ingressos
- app.js ............ galeria, menu e botões de WhatsApp da página inicial
- ingressos.js ...... calendário e carrinho de ingressos
- assets/ ........... imagens (.webp)
- .htaccess ......... opcional, para Apache/LiteSpeed: permite abrir /ingressos
                      sem o .html e ativa cache das imagens.
                      É um arquivo oculto: confira se ele subiu junto.

PONTOS DE ATENÇÃO
- Google Tag Manager (GTM-NFZ2PF7C) já instalado nas duas páginas.
- Botões e formulário de contato enviam para o WhatsApp 55 47 99977-7544.
  Não há envio por e-mail no servidor.
- Os ingressos vêm da API da NovaXS (ingressos.recantohable.com.br/proxy.php),
  chamada direto do navegador. O pagamento acontece na loja da NovaXS.
  A NovaXS bloqueia o IP se receber muitas consultas seguidas; por isso o
  calendário só consulta o dia em que a pessoa clica. Não mude isso para
  pré-carregar o mês inteiro.
- As tags canonical e og:image apontam para https://www.recantohable.com.br.
  Se o site for para outro domínio, troque nos dois HTMLs.
- Use HTTPS na hospedagem.
