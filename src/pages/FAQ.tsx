import { formatBRL, priceAt } from "../types"
import React from "react"
import { ChevronDown } from "lucide-react"
import { useNavigate } from "react-router-dom"
import MobileFrame from "../components/MobileFrame"
import { SupportCard } from "../components/LegalPage"
import { focusRing } from "../components/landing/CtaLink"
import ScreenHeader from "../components/ScreenHeader"
import { tagUx, trackUx } from "../lib/analytics"

export default function FAQ() {
  const navigate = useNavigate()

  const faqData = [
    {
      slug: "cupom" as const,
      q: "Tem cupom de desconto?",
      a: "Sim. Os cupons dão uma música grátis e cada um vale uma vez por conta. Alguns são só para quem já comprou uma música. Veja quais estão ativos e as regras em umamusica.vercel.app/cupons."
    },
    {
      slug: "como_funciona" as const,
      q: "Como funciona o 1Música?",
      a: "Você responde algumas perguntas simples no chat sobre a pessoa homenageada e a ocasião, escolhe um estilo musical, e nossa inteligência artificial cria uma canção personalizada em minutos. Você paga " + formatBRL(priceAt()) + " via Pix, ou usa um cupom ou uma música grátis que já tenha ganho."
    },
    {
      slug: "musicas_gratis" as const,
      q: "Como ganho músicas grátis?",
      a: "Um amigo, uma música! No menu, toque em \"músicas grátis\" para ver seu link de convite. Quando um amigo cria a conta pelo seu link e a primeira música paga dele fica pronta, vocês dois ganham 1 música grátis (até 3 amigos por mês). Você também pode ganhar 3 músicas enviando um vídeo da reação de quem recebeu o presente, se o vídeo for aprovado. Se você já criou uma música e ela está aguardando pagamento, é só abrir o pedido e tocar em \"Usar minha música grátis\"."
    },
    {
      slug: "compartilhar" as const,
      q: "Posso compartilhar as minhas músicas?",
      a: "Sim! Cada música vem com uma página exclusiva que você pode enviar por WhatsApp, e-mail ou redes sociais. A pessoa homenageada vê uma página dedicada, com um player para ouvir o presente em qualquer aparelho. O momento em que ela aperta o play é inesquecível!"
    },
    {
      slug: "dados_pagamento" as const,
      q: "Vocês guardam as minhas informações de pagamento?",
      a: "Não. Todos os pagamentos são processados em total segurança diretamente pelo Mercado Pago. O 1Música nunca guarda dados de cartão nem informações de pagamento sensíveis nos nossos servidores. Todo o processo é criptografado pela plataforma oficial de pagamentos."
    },
    {
      slug: "guarda_musicas" as const,
      q: "Por quanto tempo as minhas músicas ficam guardadas?",
      a: "As músicas que você comprou ficam guardadas na sua conta por tempo indeterminado. Você pode ouvir, baixar e compartilhar a qualquer momento pelo seu perfil."
    },
    {
      slug: "musica_travou" as const,
      q: "E se a minha música não for gerada ou travar?",
      a: "Isso raramente acontece, mas se o processo falhar ou travar, recarregue a página do player ou tente de novo em alguns minutos. Se o problema continuar, fale com o nosso suporte pelo e-mail contato@qisites.com.br e resolveremos o mais rápido possível."
    },
    {
      slug: "login" as const,
      q: "Como faço login?",
      a: "Não precisa de senha. Informe o seu e-mail e enviamos um código numérico de verificação para você entrar."
    },
    {
      slug: "onde_estao" as const,
      q: "Onde encontro as músicas que comprei?",
      a: "Todas ficam em “Minhas Músicas”, no seu perfil, no topo do site. Lá você pode ouvir, compartilhar ou retomar o pagamento de pedidos pendentes."
    }
  ]

  return (
    <MobileFrame>
      <div className="flex h-full flex-col overflow-y-auto bg-[#FBF1EA]">
        <ScreenHeader title="Perguntas Frequentes (FAQ)" onBack={() => navigate(-1)} />

        <div className="space-y-4 px-5 pb-8 pt-2">
          <div className="divide-y divide-black/5 overflow-hidden rounded-[28px] bg-white ring-1 ring-black/5">
            {faqData.map((item) => (
              <details
                key={item.q}
                onToggle={(e) => {
                  if (!e.currentTarget.open) return
                  trackUx("duvida_aberta")
                  tagUx("duvida", item.slug)
                }}
                className="group [&_summary::-webkit-details-marker]:hidden"
              >
                <summary
                  className={`flex cursor-pointer select-none list-none items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-[#FFF4F2] ${focusRing} focus-visible:ring-inset focus-visible:ring-offset-0`}
                >
                  <span className="text-base font-semibold leading-snug text-[#111827]">{item.q}</span>
                  <ChevronDown
                    className="h-5 w-5 shrink-0 text-[#4B3B36] transition-transform duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="whitespace-pre-line px-5 pb-5 text-[15px] leading-relaxed text-[#4B3B36]">{item.a}</p>
              </details>
            ))}
          </div>

          <SupportCard
            title="Ainda tem dúvidas?"
            text="Fale com o nosso suporte a qualquer momento através do e-mail oficial:"
          />
        </div>
      </div>
    </MobileFrame>
  )
}
