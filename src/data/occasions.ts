// Conteúdo das páginas por ocasião (/musica-para-<slug>). Para criar outra
// (bodas, aniversário...), adicione um item aqui, uma rota em App.tsx e a URL em public/sitemap.xml.
// Texto na tela é curto de propósito: o produto aparece desenhado, não explicado.
export interface Occasion {
  slug: string
  path: string
  /** <title> e meta description: podem ser longos, não aparecem na tela */
  title: string
  description: string
  /** até 7 palavras */
  h1: string
  /** uma linha de apoio */
  tagline: string
  /** etiqueta do presente no cartão, ex.: "Para você, mãe" */
  giftTag: string
  hero: { src: string; fallback: string; alt: string }
  /** o que a pessoa conta no chat (2 balões) */
  chat: [string, string]
  /** letra ilustrativa que nasce desses balões; sempre rotulada como exemplo ilustrativo */
  lyric: { title: string; lines: string[] }
  /** id em data/examples.ts; só quando há áudio real */
  exampleId?: number
  /** rótulo do áudio de exemplo, deixa claro quando é de outra ocasião */
  exampleLabel?: string
  faq: { q: string; a: string }[]
}

const faqLetra = {
  q: "Posso mudar a letra?",
  a: "Pode. Você lê a letra pronta e ajusta o que quiser antes de pagar.",
}
const faqIA = {
  q: "A música é feita por IA?",
  a: "Sim. Letra e áudio são gerados por inteligência artificial a partir do que você conta no chat.",
}

export const occasions: Record<string, Occasion> = {
  mae: {
    slug: "mae",
    path: "/musica-para-mae",
    title: "Música personalizada para o Dia das Mães, por R$ 1,00 | 1Música",
    description:
      "Presenteie sua mãe com uma música feita a partir da história de vocês. Conte no chat, revise a letra e receba por e-mail. R$ 1,00 via Pix ou grátis ao indicar um amigo.",
    h1: "Uma música feita para a sua mãe",
    tagline: "Conte a história de vocês no chat. Ela vira canção.",
    giftTag: "Para você, mãe",
    hero: {
      src: "/assets/occasions/hero-mae.webp",
      fallback: "/assets/occasions/mae.svg",
      alt: "Flores, xícara de café, fotos antigas e fones vermelhos sobre a mesa",
    },
    chat: ["Acorda às 5h30 pra passar café no coador ouvindo rádio de pilha.", "Mesmo no calor de Recife ela diz: 'leva blusa que o vento vira'."],
    lyric: {
      title: "Café de Dona Cida",
      lines: [
        "Cinco e meia o coador pingou",
        "Cuscuz quente pra quem chegou",
        "Leva blusa que o vento virou",
        "Dona Cida, em mim você ficou",
      ],
    },
    exampleId: 101,
    exampleLabel: "Exemplo feito no 1Música, história fictícia",
    faq: [
      faqLetra,
      {
        q: "Como ela recebe a música?",
        a: "A música chega no seu e-mail com um link para ouvir, baixar e compartilhar pelo WhatsApp.",
      },
      faqIA,
    ],
  },
  pai: {
    slug: "pai",
    path: "/musica-para-pai",
    title: "Música personalizada para o Dia dos Pais, por R$ 1,00 | 1Música",
    description:
      "Presenteie seu pai com uma música feita a partir da história de vocês. Conte no chat, revise a letra e receba por e-mail. R$ 1,00 via Pix ou grátis ao indicar um amigo.",
    h1: "Uma música feita para o seu pai",
    tagline: "Conte a história de vocês no chat. Ela vira canção.",
    giftTag: "Para você, pai",
    hero: {
      src: "/assets/occasions/hero-pai.webp",
      fallback: "/assets/occasions/pai.svg",
      alt: "Toca-discos, violão, caneca, boné e fones vermelhos sobre uma mesa de madeira",
    },
    chat: ["Lápis atrás da orelha e goiaba do quintal no bolso da camisa.", "Sempre repete na oficina: 'mede duas vezes antes de cortar'."],
    lyric: {
      title: "Lápis atrás da orelha",
      lines: [
        "Mede duas vezes antes de cortar",
        "Goiaba no bolso e camisa xadrez",
        "Seu Toninho chega pra consertar",
        "O que eu quebrei pela décima vez",
      ],
    },
    exampleId: 102,
    exampleLabel: "Exemplo feito no 1Música, história fictícia",
    faq: [
      faqLetra,
      {
        q: "Como ele recebe a música?",
        a: "A música chega no seu e-mail com um link para ouvir, baixar e compartilhar pelo WhatsApp.",
      },
      faqIA,
    ],
  },
  namorados: {
    slug: "namorados",
    path: "/musica-para-namorados",
    title: "Música personalizada para o Dia dos Namorados, por R$ 1,00 | 1Música",
    description:
      "Presenteie quem você namora com uma música feita a partir da história de vocês. Conte no chat, revise a letra e receba por e-mail. R$ 1,00 via Pix ou grátis ao indicar um amigo.",
    h1: "Uma música feita para vocês dois",
    tagline: "Conte a história do casal no chat. Ela vira canção.",
    giftTag: "Para você, amor",
    hero: {
      src: "/assets/occasions/hero-namorados.webp",
      fallback: "/assets/occasions/namorados.svg",
      alt: "Duas canecas de café, fones vermelhos e um bilhete sobre a mesa",
    },
    chat: ["Roubo a meia grossa dele e ele faz arroz jurando que é risoto.", "À noite no sofá ele sempre fala: 'põe o pé gelado aqui, vem cá'."],
    lyric: {
      title: "Meia grossa e bilhete torto",
      lines: [
        "Põe o pé gelado aqui, vem cá",
        "Roubou minha meia de novo, né",
        "Com a Fumaça no nosso sofá",
        "E sonho de creme pro nosso café",
      ],
    },
    exampleId: 103,
    exampleLabel: "Exemplo feito no 1Música, história fictícia",
    faq: [
      faqLetra,
      {
        q: "Como a pessoa recebe a música?",
        a: "A música chega no seu e-mail com um link para ouvir, baixar e compartilhar pelo WhatsApp.",
      },
      faqIA,
    ],
  },
  aniversario: {
    slug: "aniversario",
    path: "/musica-para-aniversario",
    title: "Música personalizada de aniversário, por R$ 1,00 | 1Música",
    description:
      "Dê de aniversário uma música feita a partir da história de quem você ama. Conte no chat, revise a letra e receba por e-mail. R$ 1,00 via Pix ou grátis ao indicar um amigo.",
    h1: "Um parabéns que vira música",
    tagline: "Conte a história de quem faz aniversário. Ela vira canção.",
    giftTag: "Feliz aniversário",
    hero: {
      src: "/assets/occasions/hero-aniversario.webp",
      fallback: "/assets/occasions/aniversario.svg",
      alt: "Bolo com três velas, presente e fones vermelhos sobre a mesa",
    },
    chat: ["Manda áudio de 4 minutos começando sempre com 'escute só'.", "Faz 50 anos, dança de chinelo e acabou de tirar carteira de carro."],
    lyric: {
      title: "Escute só, Tia Nilda",
      lines: [
        "Escute só, cinquenta chegou",
        "Puxa a cadeira, traz o gelo aí",
        "De chinelo na varanda ela sambou",
        "Com a carteira na mão ela sorriu",
      ],
    },
    exampleId: 104,
    exampleLabel: "Exemplo feito no 1Música, história fictícia",
    faq: [
      faqLetra,
      {
        q: "Como a pessoa recebe a música?",
        a: "A música chega no seu e-mail com um link para ouvir, baixar e compartilhar pelo WhatsApp.",
      },
      faqIA,
    ],
  },
  natal: {
    slug: "natal",
    path: "/musica-para-natal",
    title: "Música personalizada de Natal para a família, por R$ 1,00 | 1Música",
    description:
      "Dê de Natal uma música feita com as histórias da sua família. Conte no chat, revise a letra e receba por e-mail. R$ 1,00 via Pix ou grátis ao indicar um amigo.",
    h1: "Uma música de Natal da sua família",
    tagline: "Conte as histórias da família no chat. Elas viram canção.",
    giftTag: "Para a família",
    hero: {
      src: "/assets/occasions/hero-natal.webp",
      fallback: "/assets/occasions/natal.svg",
      alt: "Caneca, presente, ramos de pinheiro, luzinhas e fones vermelhos sobre a mesa",
    },
    chat: ["A vó esconde a rabanada e diz: 'só depois da meia-noite, guri'.", "Tio Mauro acende o carvão cedo demais e enche o quintal de fumaça."],
    lyric: {
      title: "Só depois da meia-noite",
      lines: [
        "Só depois da meia-noite, guri",
        "A rabanada a vó esconde ali",
        "Tio Mauro faz fumaça no quintal",
        "E a mesa cheia vira o Natal",
      ],
    },
    exampleId: 105,
    exampleLabel: "Exemplo feito no 1Música, história fictícia",
    faq: [
      faqLetra,
      {
        q: "Como a família recebe a música?",
        a: "A música chega no seu e-mail com um link para ouvir, baixar e compartilhar no grupo da família pelo WhatsApp.",
      },
      faqIA,
    ],
  },
  casamento: {
    slug: "casamento",
    path: "/musica-para-casamento",
    title: "Música personalizada para casamento e bodas, por R$ 1,00 | 1Música",
    description:
      "Uma música com a história do casal para casamento, noivado ou bodas. Conte no chat, revise a letra e receba por e-mail. R$ 1,00 via Pix ou grátis ao indicar um amigo.",
    h1: "A história do casal, em música",
    tagline: "Conte como tudo começou. Vira canção.",
    giftTag: "Para os noivos",
    hero: {
      src: "/assets/occasions/hero-casamento.webp",
      fallback: "/assets/occasions/casamento.svg",
      alt: "Duas alianças, um pequeno buquê, um convite em branco e fones vermelhos",
    },
    chat: ["Se conheceram quando a Camila derrubou argila no tênis da Duda.", "Duda esquece a chave e a Camila guarda cópia no vaso de samambaia."],
    lyric: {
      title: "Argila no tênis branco",
      lines: [
        "Da argila no tênis até o altar",
        "Chave no vaso, vinil pra girar",
        "Debaixo do pé de jabuticaba",
        "Um sim que começa e nunca acaba",
      ],
    },
    exampleId: 106,
    exampleLabel: "Exemplo feito no 1Música, história fictícia",
    faq: [
      faqLetra,
      {
        q: "Como o casal recebe a música?",
        a: "A música chega no seu e-mail com um link para ouvir, baixar e compartilhar pelo WhatsApp.",
      },
      faqIA,
    ],
  },
  formatura: {
    slug: "formatura",
    path: "/musica-para-formatura",
    title: "Música personalizada de formatura, por R$ 1,00 | 1Música",
    description:
      "Celebre a formatura com uma música feita a partir da história de quem se forma. Conte no chat, revise a letra e receba por e-mail. R$ 1,00 via Pix ou grátis ao indicar um amigo.",
    h1: "O diploma virou música",
    tagline: "Conte o caminho até aqui. Vira canção.",
    giftTag: "Parabéns, formado!",
    hero: {
      src: "/assets/occasions/hero-formatura.webp",
      fallback: "/assets/occasions/formatura.svg",
      alt: "Capelo, canudo de diploma, caderno e fones vermelhos",
    },
    chat: ["Me ajudava na feira de madrugada e ia pra aula de mochila azul.", "Estudava anatomia com açaí na mesa e dizia: 'falta pouco, mãe'."],
    lyric: {
      title: "Falta pouco, mãe",
      lines: [
        "Falta pouco, mãe, você dizia",
        "Mochila azul, tigela de açaí",
        "Caderno aberto até raiar o dia",
        "Lucas formado, enfim chegou aqui",
      ],
    },
    exampleId: 107,
    exampleLabel: "Exemplo feito no 1Música, história fictícia",
    faq: [
      faqLetra,
      {
        q: "Como a pessoa recebe a música?",
        a: "A música chega no seu e-mail com um link para ouvir, baixar e compartilhar pelo WhatsApp.",
      },
      faqIA,
    ],
  },
  "ano-novo": {
    slug: "ano-novo",
    path: "/musica-para-ano-novo",
    title: "Música personalizada de Ano Novo, por R$ 1,00 | 1Música",
    description:
      "Uma música personalizada de Ano Novo, feita a partir da sua história. Conte no chat, revise a letra e receba por e-mail. R$ 1,00 via Pix ou grátis ao indicar um amigo.",
    h1: "O seu ano, em uma música",
    tagline: "Conte o que vocês viveram. Vira canção.",
    giftTag: "Feliz ano novo",
    hero: {
      src: "/assets/occasions/hero-ano-novo.webp",
      fallback: "/assets/occasions/ano-novo.svg",
      alt: "Duas taças, luzes quentes, confetes dourados e fones vermelhos",
    },
    chat: ["Meses com pó de obra na sala e marmita de feijoada na sexta.", "Todo dezembro a Tati promete: 'ano que vem a gente descansa'."],
    lyric: {
      title: "Uva verde e varanda pronta",
      lines: [
        "Teve pó de obra e panela cheia",
        "Marmita pronta toda sexta-feira",
        "Agora o pé encontra a areia",
        "E o ano novo entra de primeira",
      ],
    },
    exampleId: 108,
    exampleLabel: "Exemplo feito no 1Música, história fictícia",
    faq: [
      faqLetra,
      {
        q: "Como a música chega?",
        a: "A música chega no seu e-mail com um link para ouvir, baixar e compartilhar pelo WhatsApp.",
      },
      faqIA,
    ],
  },
  bebe: {
    slug: "bebe",
    path: "/musica-para-bebe",
    title: "Música personalizada para nascimento de bebê, por R$ 1,00 | 1Música",
    description:
      "Uma música personalizada para nascimento de bebê, feita a partir da sua história. Conte no chat, revise a letra e receba por e-mail. R$ 1,00 via Pix ou grátis ao indicar um amigo.",
    h1: "A primeira música de quem chegou",
    tagline: "Conte a espera. Vira canção.",
    giftTag: "Bem-vindo, bebê",
    hero: {
      src: "/assets/occasions/hero-bebe.webp",
      fallback: "/assets/occasions/bebe.svg",
      alt: "Manta clara, sapatinhos de tricô, chocalho de madeira e fones vermelhos",
    },
    chat: ["O Pedro montou o berço ao contrário duas vezes antes dele nascer.", "Ele anda pela sala numa valsa torta dizendo: 'olha o tamanho desse pezinho'."],
    lyric: {
      title: "O tamanho desse pezinho",
      lines: [
        "Olha o tamanho desse pezinho",
        "Cheiro de banho e camomila no ar",
        "O pai ensaia o passo de mansinho",
        "Pro seu Heitor poder descansar",
      ],
    },
    exampleId: 109,
    exampleLabel: "Exemplo feito no 1Música, história fictícia",
    faq: [
      faqLetra,
      {
        q: "Como os pais recebem a música?",
        a: "A música chega no seu e-mail com um link para ouvir, baixar e compartilhar pelo WhatsApp.",
      },
      faqIA,
    ],
  },
  avos: {
    slug: "avos",
    path: "/musica-para-avos",
    title: "Música personalizada para os avós, por R$ 1,00 | 1Música",
    description:
      "Uma música personalizada para os avós, feita a partir da sua história. Conte no chat, revise a letra e receba por e-mail. R$ 1,00 via Pix ou grátis ao indicar um amigo.",
    h1: "A história dos avós, em música",
    tagline: "Conte as lembranças. Vira canção.",
    giftTag: "Para os avós",
    hero: {
      src: "/assets/occasions/hero-avos.webp",
      fallback: "/assets/occasions/avos.svg",
      alt: "Álbum antigo, óculos de leitura, xícara de chá, novelo de lã e fones vermelhos",
    },
    chat: ["Vô faz palavras cruzadas de caneta azul e assovia nas orquídeas.", "Vó Zélia manda bolo na marmita e avisa: 'traz meu pote de volta!'."],
    lyric: {
      title: "Traz meu pote de volta",
      lines: [
        "Portão de ferro range na entrada",
        "Cheiro de laranja e leite quente",
        "Oswaldo risca a palavra cruzada",
        "E Zélia cobra o pote da gente",
      ],
    },
    exampleId: 110,
    exampleLabel: "Exemplo feito no 1Música, história fictícia",
    faq: [
      faqLetra,
      {
        q: "Como eles recebem a música?",
        a: "A música chega no seu e-mail com um link para ouvir, baixar e compartilhar pelo WhatsApp.",
      },
      faqIA,
    ],
  },
  amizade: {
    slug: "amizade",
    path: "/musica-para-amizade",
    title: "Música personalizada para amigos, por R$ 1,00 | 1Música",
    description:
      "Uma música personalizada para amigos, feita a partir da sua história. Conte no chat, revise a letra e receba por e-mail. R$ 1,00 via Pix ou grátis ao indicar um amigo.",
    h1: "Uma música para a amizade de vocês",
    tagline: "Conte os rolês. Vira canção.",
    giftTag: "Para a amizade",
    hero: {
      src: "/assets/occasions/hero-amizade.webp",
      fallback: "/assets/occasions/amizade.svg",
      alt: "Três canecas, fichas de jogo, pulseiras de fio e fones vermelhos",
    },
    chat: ["Todo sábado ele diz: 'bora resolver isso no espetinho'.", "Sempre leva meu carregador de celular embora e nunca devolve."],
    lyric: {
      title: "Bora resolver no espetinho",
      lines: [
        "Bora resolver isso no espetinho",
        "No meio-fio até o dono fechar",
        "Fica o carregador, meu vizinho",
        "Que a cadeira aqui vai te esperar",
      ],
    },
    exampleId: 111,
    exampleLabel: "Exemplo feito no 1Música, história fictícia",
    faq: [
      faqLetra,
      {
        q: "Como a pessoa recebe a música?",
        a: "A música chega no seu e-mail com um link para ouvir, baixar e compartilhar pelo WhatsApp.",
      },
      faqIA,
    ],
  },
  criancas: {
    slug: "criancas",
    path: "/musica-para-criancas",
    title: "Música personalizada para o Dia das Crianças, por R$ 1,00 | 1Música",
    description:
      "Uma música personalizada para o Dia das Crianças, feita a partir da sua história. Conte no chat, revise a letra e receba por e-mail. R$ 1,00 via Pix ou grátis ao indicar um amigo.",
    h1: "Uma música com o nome da criança",
    tagline: "Conte do que ela gosta. Vira canção.",
    giftTag: "Para a criança",
    hero: {
      src: "/assets/occasions/hero-criancas.webp",
      fallback: "/assets/occasions/criancas.svg",
      alt: "Blocos de madeira, lápis de cor, avião de papel e fones vermelhos",
    },
    chat: ["Usa capa de toalha e bota de chuva mesmo no sol quente.", "Na hora do banho responde séria: 'espera, mamãe, tô numa missão!'."],
    lyric: {
      title: "Espera, tô numa missão",
      lines: [
        "Espera, mamãe, tô numa missão",
        "Com o sapo Joca na minha mão",
        "Capa de toalha no corredor",
        "Bota de chuva mesmo no calor",
      ],
    },
    exampleId: 112,
    exampleLabel: "Exemplo feito no 1Música, história fictícia",
    faq: [
      faqLetra,
      {
        q: "Como a família recebe a música?",
        a: "A música chega no seu e-mail com um link para ouvir, baixar e compartilhar pelo WhatsApp.",
      },
      faqIA,
    ],
  },
}
