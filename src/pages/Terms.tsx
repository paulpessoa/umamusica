import React from "react"
import LegalPage from "../components/LegalPage"

export default function Terms() {
  return (
    <LegalPage
      title="Termos de Uso"
      intro="Regras e condições para o uso do estúdio 1Música."
      contactTitle="Dúvidas sobre os termos?"
      contactText="Entre em contato conosco:"
    >
            <section>
              <h2>1. Aceitação dos Termos</h2>
              <p>
                O 1Música é operado pela QiSites. Ao utilizar a plataforma 1Música, você concorda em cumprir e estar vinculado a estes termos de uso. Se você não concordar com algum destes termos, não utilize o nosso serviço.
              </p>
            </section>

            <section>
              <h2>2. O Serviço e as Músicas</h2>
              <p>
                O 1Música é um estúdio virtual autônomo baseado em inteligência artificial. Criamos composições líricas e melódicas personalizadas com base nos inputs inseridos no chat pelo usuário. A música gerada é sua para usar como quiser, inclusive em redes sociais, vídeos e fins comerciais.
              </p>
            </section>

            <section>
              <h2>3. Responsabilidade pelo Conteúdo</h2>
              <p>
                Você é o único responsável pelos dados e descrições fornecidas no chat para a criação da canção. É expressamente proibido enviar dados ofensivos, discriminatórios, caluniosos ou que infrinjam direitos de terceiros. Reservamo-nos o direito de cancelar a geração e suspender a conta caso seja detectado abuso.
              </p>
            </section>

            <section>
              <h2>4. Compras e Reembolsos</h2>
              <p>
                Cada criação personalizada custa R$ 1,00 até 31/12/2026, às 23:59:59 (horário de Brasília), e R$ 9,90 a partir de 01/01/2027, e o pagamento é feito via Pix pelo Mercado Pago. Se a música não for gerada, você pode pedir o reembolso em até 7 dias após o pagamento, pelo e-mail contato@qisites.com.br. Depois de gerada, por ser um produto digital feito sob medida, não há reembolso, exceto em caso de falha técnica comprovada.
              </p>
            </section>

            <section>
              <h2>5. Músicas grátis: indicação, cupons e vídeos</h2>
              <p>
                Indicação: quem convida e quem foi convidado ganham 1 música cada quando o convidado cria a conta pelo link e a primeira música paga com Pix dele fica pronta, até 3 convidados premiados por mês para quem convida. Cupons: cada um vale uma vez por conta (alguns só para a primeira música, outros só para quem já comprou), dentro da validade e do limite de usos mostrados na <a href="/cupons">página de cupons</a>. Vídeo de reação: um envio aprovado por conta vale 3 músicas; a aprovação é nossa e o vídeo pode ser recusado. Ao enviar, você autoriza o uso do vídeo, com imagem e voz, para divulgação em redes sociais, anúncios e no site, sem pagamento, e declara que todas as pessoas que aparecem são maiores de 18 anos e autorizaram. Vídeos com menores de idade não são aceitos. Você pode pedir a remoção pelo e-mail contato@qisites.com.br. Músicas grátis não têm valor em dinheiro, e contas criadas para burlar essas regras podem perder o saldo.
              </p>
            </section>

            <section>
              <h2>6. Cookies e Privacidade</h2>
              <p>
                Utilizamos armazenamento local e cookies de terceiros para melhorar o serviço e autenticar seu perfil. A aceitação e recusa de cookies de análise podem ser gerenciadas diretamente pelo banner de cookies na tela inicial do site. Para mais detalhes consulte a nossa <a href="/privacidade">Política de Privacidade</a>.
              </p>
            </section>
    </LegalPage>
  )
}
