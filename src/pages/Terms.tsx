import React from "react";
import { ArrowLeft, FileText } from "lucide-react";
import { useNavigate } from "react-router-dom";
import MobileFrame from "../components/MobileFrame";

export default function Terms() {
  const navigate = useNavigate();

  return (
    <MobileFrame>
      <div className="flex flex-col h-full bg-white overflow-y-auto">
        {/* Header */}
        <div className="flex items-center p-4 border-b border-gray-100 bg-white sticky top-0 z-10">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-full hover:bg-gray-50 transition-colors">
            <ArrowLeft className="w-5 h-5 text-gray-700" />
          </button>
          <h1 className="text-lg font-bold text-gray-900 ml-2">Termos de Uso</h1>
        </div>

        <div className="p-6 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto text-indigo-500">
              <FileText className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-extrabold text-gray-900">Termos de Uso</h2>
            <p className="text-xs text-gray-500 max-w-xs mx-auto leading-relaxed">
              Regras e condições para o uso do estúdio 1Música.
            </p>
          </div>

          <div className="text-gray-600 space-y-5 text-xs md:text-sm leading-relaxed">
            <section className="space-y-2">
              <h3 className="font-bold text-gray-800 text-sm">1. Aceitação dos Termos</h3>
              <p>
                O 1Música é operado pela QiSites. Ao utilizar a plataforma 1Música, você concorda em cumprir e estar vinculado a estes termos de uso. Se você não concordar com algum destes termos, não utilize o nosso serviço.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="font-bold text-gray-800 text-sm">2. O Serviço e as Músicas</h3>
              <p>
                O 1Música é um estúdio virtual autônomo baseado em inteligência artificial. Criamos composições líricas e melódicas personalizadas com base nos inputs inseridos no chat pelo usuário. A música gerada é sua para usar como quiser, inclusive em redes sociais, vídeos e fins comerciais.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="font-bold text-gray-800 text-sm">3. Responsabilidade pelo Conteúdo</h3>
              <p>
                Você é o único responsável pelos dados e descrições fornecidas no chat para a criação da canção. É expressamente proibido enviar dados ofensivos, discriminatórios, caluniosos ou que infrinjam direitos de terceiros. Reservamo-nos o direito de cancelar a geração e suspender a conta caso seja detectado abuso.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="font-bold text-gray-800 text-sm">4. Compras e Reembolsos</h3>
              <p>
                Cada criação personalizada custa R$ 1,00 até 25/12/2026 e R$ 9,90 a partir de 26/12/2026, e o pagamento é feito via Pix pelo Mercado Pago. Se a música não for gerada, você pode pedir o reembolso em até 7 dias após o pagamento, pelo e-mail contato@qisites.com.br. Depois de gerada, por ser um produto digital feito sob medida, não há reembolso, exceto em caso de falha técnica comprovada.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="font-bold text-gray-800 text-sm">5. Músicas grátis: indicação, cupons e vídeos</h3>
              <p>
                Indicação: quem convida e quem foi convidado ganham 1 música cada quando o convidado cria a conta pelo link e a primeira música paga com Pix dele fica pronta, até 3 convidados premiados por mês para quem convida. Cupons: cada um vale uma vez por conta (alguns só para a primeira música, outros só para quem já comprou), dentro da validade e do limite de usos mostrados na <a href="/cupons" className="text-purple-600 underline font-medium">página de cupons</a>. Vídeo de reação: um envio aprovado por conta vale 3 músicas; a aprovação é nossa e o vídeo pode ser recusado. Ao enviar, você autoriza o uso do vídeo, com imagem e voz, para divulgação em redes sociais, anúncios e no site, sem pagamento, e declara que todas as pessoas que aparecem são maiores de 18 anos e autorizaram. Vídeos com menores de idade não são aceitos. Você pode pedir a remoção pelo e-mail contato@qisites.com.br. Músicas grátis não têm valor em dinheiro, e contas criadas para burlar essas regras podem perder o saldo.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="font-bold text-gray-800 text-sm">6. Cookies e Privacidade</h3>
              <p>
                Utilizamos armazenamento local e cookies de terceiros para melhorar o serviço e autenticar seu perfil. A aceitação e recusa de cookies de análise podem ser gerenciadas diretamente pelo banner de cookies na tela inicial do site. Para mais detalhes consulte a nossa <a href="/privacidade" className="text-purple-600 underline font-medium">Política de Privacidade</a>.
              </p>
            </section>
          </div>

          <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4.5 text-center space-y-2">
            <p className="text-xs font-bold text-gray-800">Dúvidas sobre os termos?</p>
            <p className="text-[10px] text-gray-500 leading-relaxed">
              Entre em contato conosco:
            </p>
            <a href="mailto:contato@qisites.com.br" className="block font-mono text-xs text-[#FF5A5F] hover:underline">
              contato@qisites.com.br
            </a>
          </div>
        </div>
      </div>
    </MobileFrame>
  );
}
