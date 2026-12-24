import React from "react"
import LegalPage from "../components/LegalPage"
import { GA_ID, META_PIXEL_ID } from "../lib/analytics"

export default function Privacy() {
  return (
    <LegalPage
      title="Política de Privacidade"
      intro="Saiba como tratamos os seus dados e o que guardamos no seu navegador."
      contactTitle="Dúvidas sobre privacidade?"
      contactText="Fale conosco através do nosso e-mail de suporte:"
    >
            <section>
              <h2>1. Introdução</h2>
              <p>
                O responsável pelos seus dados no 1Música é a QiSites (contato@qisites.com.br). O 1Música se compromete a proteger a sua privacidade. Esta política explica como coletamos, usamos e protegemos as suas informações ao utilizar a nossa plataforma.
              </p>
            </section>

            <section>
              <h2>2. Armazenamento no Navegador</h2>
              <p>
                Para fornecer os nossos serviços básicos e compreender o uso do site, armazenamos algumas informações locais no seu navegador:
              </p>
              <div className="mt-3 space-y-3 rounded-2xl bg-[#FBF1EA] p-4">
                <p><strong>Cookies e Armazenamento Local Essenciais:</strong></p>
                <ul>
                  <li>
                    <strong>umamusica_user (Local Storage):</strong> Guarda os dados da sua sessão de login (e-mail, token de sessão, nome e saldo de músicas gratuitas) para mantê-lo conectado enquanto navega pela plataforma.
                  </li>
                  <li>
                    <strong>umamusica_cookie_consent (Local Storage):</strong> Guarda a sua preferência de cookies (se aceitou ou recusou o rastreamento do Microsoft Clarity).
                  </li>
                  <li>
                    <strong>umamusica_utm (Local Storage):</strong> Guarda de qual link ou campanha veio a sua primeira visita. Se você criar uma conta, essa origem é gravada nela para medirmos a nossa divulgação.
                  </li>
                </ul>

                <p><strong>Cookies de Análise e Desempenho (Opcionais):</strong></p>
                <p>
                  Caso você aceite a nossa barra de consentimento de cookies, habilitamos o <strong>Microsoft Clarity</strong>, que cria os seguintes cookies:
                </p>
                <ul>
                  <li>
                    <strong>_clck (Cookie):</strong> Guarda um identificador único de usuário para que possamos entender como visitantes interagem com o site de forma agregada ao longo de várias visitas.
                  </li>
                  <li>
                    <strong>_clsk (Cookie):</strong> Guarda o identificador da sessão atual para ligar múltiplos acessos a páginas na mesma visita.
                  </li>
                </ul>
              </div>
            </section>

            <section>
              <h2>3. Como utilizamos estes dados</h2>
              <p>
                Os dados de sessão do usuário servem unicamente para identificar a sua conta e as suas criações musicais personalizadas. Os dados analíticos do Microsoft Clarity são utilizados para gerar mapas de calor agregados (heatmaps) e reproduções de sessões de uso de forma anônima, ajudando-nos a identificar falhas de design, erros técnicos e otimizar o fluxo de checkout e criação de letras.
              </p>
              {(GA_ID || META_PIXEL_ID) && (
                <p>
                  Também apenas com o seu consentimento, usamos {[GA_ID && "Google Analytics", META_PIXEL_ID && "Meta Pixel (Facebook e Instagram)"].filter(Boolean).join(" e ")} para medir o resultado dos nossos anúncios (visitas, cadastros e compras). Essas empresas podem criar cookies próprios no seu navegador.
                </p>
              )}
            </section>

            <section>
              <h2>4. Segurança dos Seus Dados</h2>
              <p>
                Suas informações de login são validadas através de códigos únicos de verificação de uso único enviados ao seu e-mail. Não guardamos senhas. O processo de pagamento via Pix é gerido integralmente pelo Mercado Pago, assegurando que não guardamos nem temos acesso a dados financeiros sensíveis.
              </p>
            </section>

            <section>
              <h2>5. Gestão de Consentimento</h2>
              <p>
                Você pode revogar ou alterar o seu consentimento de cookies analíticos limpando os cookies do seu navegador ou limpando o armazenamento local da plataforma a qualquer momento.
              </p>
            </section>

            <section>
              <h2>6. Com quem compartilhamos</h2>
              <p>
                Para criar e entregar a sua música, usamos serviços de terceiros, que recebem apenas o necessário: Google (IA que conversa, transcreve a sua voz, escreve a letra e gera o áudio), Groq (IA usada como alternativa no chat e na transcrição), Supabase (banco de dados e arquivos), Brevo (envio de e-mails), Mercado Pago (pagamento), Vercel e Render (hospedagem). Parte desses serviços pode processar dados fora do Brasil.
              </p>
              <p>
                Você pode pedir acesso, correção ou exclusão dos seus dados pelo e-mail contato@qisites.com.br.
              </p>
            </section>

            <section>
              <h2>7. Vídeos de reação</h2>
              <p>
                Se você enviar um vídeo de reação, guardamos o arquivo em área privada, junto com o texto da autorização que você aceitou e a data. Usamos o vídeo para analisar o envio e, aprovado, para divulgar o 1Música. Para retirar a autorização e apagar o arquivo, escreva para contato@qisites.com.br. Publicações já feitas são removidas dos nossos canais, mas não conseguimos apagar cópias feitas por terceiros.
              </p>
            </section>
    </LegalPage>
  )
}
