// Conteúdo das páginas por ocasião (/musica-para-<slug>). Para criar outra
// (pai, namorados, bodas...), adicione um item aqui, uma rota em App.tsx e a URL em public/sitemap.xml.
export interface Occasion {
  slug: string
  path: string
  title: string
  description: string
  h1: string
  intro: string
  questionsTitle: string
  questions: string[]
  faq: { q: string; a: string }[]
  image: { src: string; alt: string }
  /** id em data/examples.ts; só quando há exemplo real da ocasião */
  exampleId?: number
  exampleHeading?: string
}

export const occasions: Record<string, Occasion> = {
  mae: {
    slug: "mae",
    exampleId: 1,
    exampleHeading: "Ouça um exemplo de homenagem aos avós",
    image: { src: "/assets/occasions/mae.svg", alt: "Xícara, flores e notas musicais" },
    path: "/musica-para-mae",
    title: "Música personalizada para o Dia das Mães, por R$ 1,00 | 1Música",
    description:
      "Presenteie sua mãe com uma música feita a partir da história de vocês. Conte no chat, revise a letra e receba por e-mail. R$ 1,00 via Pix ou grátis ao indicar um amigo.",
    h1: "Uma música para a sua mãe, feita com a história de vocês",
    intro:
      "Conte no chat como ela é, o que vocês viveram e o que você nunca soube dizer. A letra nasce dessas respostas, você revisa antes de pagar e recebe a música por e-mail. Custa R$ 1,00 via Pix, ou sai de graça quando você indica um amigo.",
    questionsTitle: "O chat pergunta coisas como",
    questions: [
      "Como você chama a sua mãe, e como ela chama você?",
      "Qual frase ou mania dela todo mundo da família conhece?",
      "Que comida, cheiro ou lugar lembram a casa dela?",
      "Teve um momento em que ela fez toda a diferença para você?",
      "O que você gostaria de agradecer e ainda não agradeceu?",
    ],
    faq: [
      {
        q: "Preciso saber escrever letra ou ser músico?",
        a: "Não. O chat faz perguntas simples sobre a sua mãe e a história de vocês. Você só responde, por texto ou por voz.",
      },
      {
        q: "Posso mudar a letra?",
        a: "Pode. A letra aparece para revisão antes de você pagar, e você ajusta o que quiser.",
      },
      {
        q: "Quanto custa?",
        a: "R$ 1,00 via Pix por música. Quando você indica um amigo e ele cria a conta pelo seu link, vocês dois ganham uma música grátis.",
      },
      {
        q: "Como ela recebe a música?",
        a: "A música chega no seu e-mail, com um link para ouvir, baixar e compartilhar pelo WhatsApp. Você pode mandar o link para ela ou abrir juntos.",
      },
      {
        q: "A música é feita por inteligência artificial?",
        a: "Sim. A letra e o áudio são gerados por IA a partir do que você conta. Não é uma gravação de estúdio com voz de cantor profissional.",
      },
    ],
  },
  pai: {
    slug: "pai",
    image: { src: "/assets/occasions/pai.svg", alt: "Violão, vitrola e notas musicais" },
    exampleId: 3,
    path: "/musica-para-pai",
    title: "Música personalizada para o Dia dos Pais, por R$ 1,00 | 1Música",
    description:
      "Presenteie seu pai com uma música feita a partir da história de vocês. Conte no chat, revise a letra e receba por e-mail. R$ 1,00 via Pix ou grátis ao indicar um amigo.",
    h1: "Uma música para o seu pai, feita com a história de vocês",
    intro:
      "Conte no chat como ele é, o que vocês viveram e o que ficou difícil de dizer. A letra nasce dessas respostas, você revisa antes de pagar e recebe a música por e-mail. Custa R$ 1,00 via Pix, ou sai de graça quando você indica um amigo.",
    questionsTitle: "O chat pergunta coisas como",
    questions: [
      "Como você chama o seu pai, e como ele chama você?",
      "Qual frase ou piada dele todo mundo da família conhece?",
      "Que hobby, time ou lugar fazem a cara dele?",
      "Teve um momento em que ele estava ao seu lado e fez diferença?",
      "O que você gostaria de dizer a ele e ainda não disse?",
    ],
    faq: [
      {
        q: "Preciso saber escrever letra ou ser músico?",
        a: "Não. O chat faz perguntas simples sobre o seu pai e a história de vocês. Você só responde, por texto ou por voz.",
      },
      {
        q: "Posso escolher o estilo da música?",
        a: "Sim. Você escolhe um estilo musical durante a conversa, por exemplo sertanejo, pop rock ou bossa nova, como nos exemplos da página inicial.",
      },
      {
        q: "Posso mudar a letra?",
        a: "Pode. A letra aparece para revisão antes de você pagar, e você ajusta o que quiser.",
      },
      {
        q: "Quanto custa?",
        a: "R$ 1,00 via Pix por música. Quando você indica um amigo e ele cria a conta pelo seu link, vocês dois ganham uma música grátis.",
      },
      {
        q: "Como ele recebe a música?",
        a: "A música chega no seu e-mail, com um link para ouvir, baixar e compartilhar pelo WhatsApp. Você pode mandar o link para ele ou abrir juntos.",
      },
      {
        q: "A música é feita por inteligência artificial?",
        a: "Sim. A letra e o áudio são gerados por IA a partir do que você conta. Não é uma gravação de estúdio com voz de cantor profissional.",
      },
    ],
  },
  namorados: {
    slug: "namorados",
    image: { src: "/assets/occasions/namorados.svg", alt: "Duas canecas, fones e notas musicais" },
    exampleId: 2,
    path: "/musica-para-namorados",
    title: "Música personalizada para o Dia dos Namorados, por R$ 1,00 | 1Música",
    description:
      "Presenteie quem você namora com uma música feita a partir da história de vocês. Conte no chat, revise a letra e receba por e-mail. R$ 1,00 via Pix ou grátis ao indicar um amigo.",
    h1: "Uma música para quem você ama, com a história do casal",
    intro:
      "Conte no chat como vocês se conheceram, o que só vocês dois entendem e o que você quer dizer agora. A letra nasce dessas respostas, você revisa antes de pagar e recebe a música por e-mail. Custa R$ 1,00 via Pix, ou sai de graça quando você indica um amigo.",
    questionsTitle: "O chat pergunta coisas como",
    questions: [
      "Como vocês se conheceram, e quem puxou conversa primeiro?",
      "Que apelido ou piada só vocês dois entendem?",
      "Qual lugar, comida ou música lembra vocês?",
      "Qual foi o momento em que você percebeu que era para valer?",
      "O que você quer prometer ou agradecer a essa pessoa?",
    ],
    faq: [
      {
        q: "Preciso saber escrever letra ou ser músico?",
        a: "Não. O chat faz perguntas simples sobre a pessoa e a história de vocês. Você só responde, por texto ou por voz.",
      },
      {
        q: "Serve para noivado, casamento ou bodas?",
        a: "Sim. Conte no chat qual é a ocasião e a data que importa para vocês, e a letra parte disso.",
      },
      {
        q: "Posso mudar a letra?",
        a: "Pode. A letra aparece para revisão antes de você pagar, e você ajusta o que quiser.",
      },
      {
        q: "Quanto custa?",
        a: "R$ 1,00 via Pix por música. Quando você indica um amigo e ele cria a conta pelo seu link, vocês dois ganham uma música grátis.",
      },
      {
        q: "Como a pessoa recebe a música?",
        a: "A música chega no seu e-mail, com um link para ouvir, baixar e compartilhar pelo WhatsApp. Você pode mandar o link ou ouvir juntos.",
      },
      {
        q: "A música é feita por inteligência artificial?",
        a: "Sim. A letra e o áudio são gerados por IA a partir do que você conta. Não é uma gravação de estúdio com voz de cantor profissional.",
      },
    ],
  },
}
