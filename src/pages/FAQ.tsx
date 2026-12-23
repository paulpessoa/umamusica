import { formatBRL, priceAt } from "../types"
import React from "react"
import { ArrowLeft } from "lucide-react"
import { useNavigate } from "react-router-dom"
import MobileFrame from "../components/MobileFrame"

export default function FAQ() {
  const navigate = useNavigate()

  const faqData = [
    {
      q: "Tem cupom de desconto?",
      a: "Sim. Os cupons dão uma música grátis e cada um vale uma vez por conta. Alguns são só para quem já comprou uma música. Veja quais estão ativos e as regras em umamusica.vercel.app/cupons."
    },
    {
      q: "Como funciona o 1Música?",
      a: "Você responde algumas perguntas simples no chat sobre a pessoa homenageada e a ocasião, escolhe um estilo musical, e nossa inteligência artificial cria uma canção personalizada em minutos. Você paga " + formatBRL(priceAt()) + " via Pix, ou usa um cupom ou uma música grátis que já tenha ganho."
    },
    {
      q: "Como ganho músicas grátis?",
      a: "Um amigo, uma música! No menu, em \"amigos · músicas grátis\", você encontra seu link de convite. Quando um amigo cria a conta pelo seu link e a primeira música paga dele fica pronta, vocês dois ganham 1 música grátis (até 3 amigos por mês). Você também pode ganhar 3 músicas enviando um vídeo da reação de quem recebeu o presente, se o vídeo for aprovado. Se você já criou uma música e ela está aguardando pagamento, é só abrir o pedido e tocar em \"Usar minha música grátis\"."
    },
    {
      q: "Posso compartilhar as minhas músicas?",
      a: "Sim! Cada música vem com uma página exclusiva que você pode enviar por WhatsApp, e-mail ou redes sociais. A pessoa homenageada vê uma página dedicada, com um player para ouvir o presente em qualquer aparelho. O momento em que ela aperta o play é inesquecível!"
    },
    {
      q: "Vocês guardam as minhas informações de pagamento?",
      a: "Não. Todos os pagamentos são processados em total segurança diretamente pelo Mercado Pago. O 1Música nunca guarda dados de cartão nem informações de pagamento sensíveis nos nossos servidores. Todo o processo é criptografado pela plataforma oficial de pagamentos."
    },
    {
      q: "Por quanto tempo as minhas músicas ficam guardadas?",
      a: "As músicas que você comprou ficam guardadas na sua conta por tempo indeterminado. Você pode ouvir, baixar e compartilhar a qualquer momento pelo seu perfil."
    },
    {
      q: "E se a minha música não for gerada ou travar?",
      a: "Isso raramente acontece, mas se o processo falhar ou travar, recarregue a página do player ou tente de novo em alguns minutos. Se o problema continuar, fale com o nosso suporte pelo e-mail contato@qisites.com.br e resolveremos o mais rápido possível."
    },
    {
      q: "Como faço login?",
      a: "Não precisa de senha. Informe o seu e-mail e enviamos um código numérico de verificação para você entrar."
    },
    {
      q: "Onde encontro as músicas que comprei?",
      a: "Todas ficam em “Minhas Músicas”, no seu perfil, no topo do site. Lá você pode ouvir, compartilhar ou retomar o pagamento de pedidos pendentes."
    }
  ]

  return (
    <MobileFrame>
      <div className="flex flex-col h-full bg-white overflow-y-auto">
        {/* Header */}
        <div className="flex items-center p-4 border-b border-gray-100 bg-white sticky top-0 z-10">
          <button
            onClick={() => navigate(-1)}
            className="p-2 -ml-2 rounded-full hover:bg-gray-50 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-700" />
          </button>
          <h1 className="text-lg font-bold text-gray-900 ml-2">
            Perguntas Frequentes (FAQ)
          </h1>
        </div>

        <div className="p-6 space-y-6">
          <div className="space-y-3 pt-2">
            {faqData.map((item, idx) => (
              <details
                key={idx}
                className="group border border-gray-100 rounded-2xl bg-gray-50/50 hover:bg-gray-50 transition-all overflow-hidden [&_summary::-webkit-details-marker]:hidden"
              >
                <summary className="flex items-center justify-between p-4 cursor-pointer outline-none select-none">
                  <span className="text-xs font-bold text-gray-800 leading-snug pr-4">
                    {item.q}
                  </span>
                  <span className="transition-transform duration-200 text-gray-400 group-open:rotate-180 shrink-0">
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </span>
                </summary>
                <div className="px-4 pb-4 pt-1 border-t border-gray-100 bg-white">
                  <p className="text-[11px] text-gray-500 leading-relaxed whitespace-pre-line">
                    {item.a}
                  </p>
                </div>
              </details>
            ))}
          </div>

          <div className="bg-[#FFF0F0] border border-[#FF5A5F]/10 rounded-2xl p-4.5 text-center space-y-2 mt-4">
            <p className="text-xs font-bold text-gray-800">
              Ainda tem dúvidas?
            </p>
            <p className="text-[10px] text-gray-500 leading-relaxed">
              Fale com o nosso suporte a qualquer momento
              através do e-mail oficial:
            </p>
            <a
              href="mailto:contato@qisites.com.br"
              className="block font-mono text-xs text-[#FF5A5F] hover:underline"
            >
              contato@qisites.com.br
            </a>
          </div>
        </div>
      </div>
    </MobileFrame>
  )
}
