// Conteúdo das páginas por ocasião (/musica-para-<slug>). Para criar outra
// (bodas, aniversário...), adicione um item aqui, uma rota em App.tsx e a URL em public/sitemap.xml.
// Texto na tela é curto de propósito: o produto aparece desenhado, não explicado.
export interface Occasion {
  maskTagline?: boolean // a frase traz dado pessoal: não vai para as gravações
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
  a: "Pode. Você lê a letra pronta e ajusta o que quiser antes de a música ser criada.",
}
const faqIA = {
  q: "A música é feita por IA?",
  a: "Sim. Letra e áudio são gerados por inteligência artificial a partir do que você conta no chat.",
}

export const occasions: Record<string, Occasion> = {
  mae: {
    slug: "mae",
    path: "/musica-para-mae",
    title: "Música personalizada para o Dia das Mães | 1Música",
    description:
      "Presenteie sua mãe com uma música feita a partir da história de vocês. Conte no chat, revise a letra e receba por e-mail. Pague com Pix e ganhe música grátis quando um amigo indicado também comprar a dele.",
    h1: "Uma música feita para a sua mãe",
    tagline: "Conte a história de vocês no chat. Ela vira canção.",
    giftTag: "Para você, mãe",
    hero: {
      src: "/assets/occasions/hero-mae.webp",
      fallback: "/assets/occasions/mae.svg",
      alt: "Flores, xícara de café, cartões e fones vermelhos sobre a mesa",
    },
    chat: ["Faço plantão de noite e ela me espera com cuscuz e café.", "Mesmo no calor de Recife ela diz: 'leva blusa que o vento vira'."],
    lyric: {
      title: "Leva blusa",
      lines: [
        "Leva blusa, que o vento vira,",
        "e virou, mãe, você tinha razão.",
        "Dona Cida, a sua voz me tira",
        "o frio da noite de plantão.",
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
    title: "Música personalizada para o Dia dos Pais | 1Música",
    description:
      "Presenteie seu pai com uma música feita a partir da história de vocês. Conte no chat, revise a letra e receba por e-mail. Pague com Pix e ganhe música grátis quando um amigo indicado também comprar a dele.",
    h1: "Uma música feita para o seu pai",
    tagline: "Conte a história de vocês no chat. Ela vira canção.",
    giftTag: "Para você, pai",
    hero: {
      src: "/assets/occasions/hero-pai.webp",
      fallback: "/assets/occasions/pai.svg",
      alt: "Toca-discos, violão, caneca, boné e fones vermelhos sobre uma mesa de madeira",
    },
    chat: ["Não é de falar, mas quando eu chego a cadeira bamba tá colada.", "Sempre repete na oficina: 'mede duas vezes antes de cortar'."],
    lyric: {
      title: "Mede duas vezes",
      lines: [
        "Mede duas vezes antes de cortar",
        "que a madeira não volta atrás.",
        "Seu Toninho, eu demorei a escutar,",
        "mas hoje eu meço e corto em paz.",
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
    title: "Música personalizada para o Dia dos Namorados | 1Música",
    description:
      "Presenteie quem você namora com uma música feita a partir da história de vocês. Conte no chat, revise a letra e receba por e-mail. Pague com Pix e ganhe música grátis quando um amigo indicado também comprar a dele.",
    h1: "Uma música feita para vocês dois",
    tagline: "Conte a história do casal no chat. Ela vira canção.",
    giftTag: "Para você, amor",
    hero: {
      src: "/assets/occasions/hero-namorados.webp",
      fallback: "/assets/occasions/namorados.svg",
      alt: "Duas canecas de café, fones vermelhos e um bilhete sobre a mesa",
    },
    chat: ["No frio eu sempre roubo a meia grossa dele", "No sofá ele fala: 'põe o pé gelado aqui, vai'"],
    lyric: {
      title: "Põe o pé gelado aqui",
      lines: [
        "Põe o pé gelado aqui, vai,",
        "que o frio aqui não tem vez.",
        "Um ano nesse apê pequeno",
        "e cabe tudo em nós três.",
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
    title: "Música personalizada de aniversário | 1Música",
    description:
      "Dê de aniversário uma música feita a partir da história de quem você ama. Conte no chat, revise a letra e receba por e-mail. Pague com Pix e ganhe música grátis quando um amigo indicado também comprar a dele.",
    h1: "Um parabéns que vira música",
    tagline: "Conte a história de quem faz aniversário. Ela vira canção.",
    giftTag: "Feliz aniversário",
    hero: {
      src: "/assets/occasions/hero-aniversario.webp",
      fallback: "/assets/occasions/aniversario.svg",
      alt: "Bolo com três velas, presente e fones vermelhos sobre a mesa",
    },
    chat: ["Ela manda áudio de 4 minutos começando sempre com 'escute só'", "Com 49 anos tirou carteira e tá toda orgulhosa dirigindo"],
    lyric: {
      title: "Escute só, Tia Nilda",
      lines: [
        "Escute só, Tia Nilda,",
        "hoje o recado é da gente:",
        "chegou nos cinquenta sambando",
        "e de carteira pra ir em frente.",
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
    title: "Música personalizada de Natal para a família | 1Música",
    description:
      "Dê de Natal uma música feita com as histórias da sua família. Conte no chat, revise a letra e receba por e-mail. Pague com Pix e ganhe música grátis quando um amigo indicado também comprar a dele.",
    h1: "Uma música de Natal da sua família",
    tagline: "Conte as histórias da família no chat. Elas viram canção.",
    giftTag: "Para a família",
    hero: {
      src: "/assets/occasions/hero-natal.webp",
      fallback: "/assets/occasions/natal.svg",
      alt: "Caneca, presente, ramos de pinheiro, luzinhas e fones vermelhos sobre a mesa",
    },
    chat: ["A Vó Lurdes esconde a travessa de rabanada atrás da geladeira", "Ela grita: 'só depois da meia-noite, guri!'"],
    lyric: {
      title: "Só depois da meia-noite",
      lines: [
        "Só depois da meia-noite, guri!",
        "É a vó guardando a rabanada.",
        "E a gente espera junto aqui,",
        "que o Natal é essa casa lotada.",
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
    title: "Música personalizada para casamento e bodas | 1Música",
    description:
      "Uma música com a história do casal para casamento, noivado ou bodas. Conte no chat, revise a letra e receba por e-mail. Pague com Pix e ganhe música grátis quando um amigo indicado também comprar a dele.",
    h1: "A história do casal, em música",
    tagline: "Conte como tudo começou. Vira canção.",
    giftTag: "Para os noivos",
    hero: {
      src: "/assets/occasions/hero-casamento.webp",
      fallback: "/assets/occasions/casamento.svg",
      alt: "Duas alianças, um pequeno buquê, um convite em branco e fones vermelhos",
    },
    chat: ["A Camila derrubou argila no tênis branco novo da Duda", "A Camila guarda uma cópia da chave no vaso de samambaia"],
    lyric: {
      title: "Barro que vira chão",
      lines: [
        "Foi argila no tênis branco,",
        "mancha que não sai mais, não.",
        "Camila e Duda, ainda bem,",
        "tem barro que vira chão.",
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
    title: "Música personalizada de formatura | 1Música",
    description:
      "Celebre a formatura com uma música feita a partir da história de quem se forma. Conte no chat, revise a letra e receba por e-mail. Pague com Pix e ganhe música grátis quando um amigo indicado também comprar a dele.",
    h1: "O diploma virou música",
    tagline: "Conte o caminho até aqui. Vira canção.",
    giftTag: "Parabéns, formado!",
    hero: {
      src: "/assets/occasions/hero-formatura.webp",
      fallback: "/assets/occasions/formatura.svg",
      alt: "Capelo, canudo de diploma, caderno e fones vermelhos",
    },
    chat: ["Ele me ajudava na feira de madrugada carregando caixa de fruta", "Quando eu via ele exausto, ele falava: 'falta pouco, mãe'"],
    lyric: {
      title: "Falta pouco, mãe",
      lines: [
        "Falta pouco, mãe, você dizia,",
        "de madrugada, sem reclamar.",
        "Hoje o pouco virou diploma",
        "e eu vim te ver se formar.",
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
    title: "Música personalizada de Ano Novo | 1Música",
    description:
      "Uma música personalizada de Ano Novo, feita a partir da sua história. Conte no chat, revise a letra e receba por e-mail. Pague com Pix e ganhe música grátis quando um amigo indicado também comprar a dele.",
    h1: "O seu ano, em uma música",
    tagline: "Conte o que vocês viveram. Vira canção.",
    giftTag: "Feliz ano novo",
    hero: {
      src: "/assets/occasions/hero-ano-novo.webp",
      fallback: "/assets/occasions/ano-novo.svg",
      alt: "Duas taças, luzes quentes, confetes dourados e fones vermelhos",
    },
    chat: ["Todo dezembro a Tati promete: 'esse ano a gente descansa'.", "Meses com pó de obra na sala e balde aparando goteira."],
    lyric: {
      title: "A promessa da Tati",
      lines: [
        "Esse ano a gente descansa,",
        "diz a Tati, rindo, toda vez;",
        "doze uvas, a mesa na varanda,",
        "brinde ao tanto que a gente fez.",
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
    title: "Música personalizada para nascimento de bebê | 1Música",
    description:
      "Uma música personalizada para nascimento de bebê, feita a partir da sua história. Conte no chat, revise a letra e receba por e-mail. Pague com Pix e ganhe música grátis quando um amigo indicado também comprar a dele.",
    h1: "A primeira música de quem chegou",
    tagline: "Conte a espera. Vira canção.",
    giftTag: "Bem-vindo, bebê",
    hero: {
      src: "/assets/occasions/hero-bebe.webp",
      fallback: "/assets/occasions/bebe.svg",
      alt: "Manta clara, sapatinhos de tricô, chocalho de madeira e fones vermelhos",
    },
    chat: ["O Pedro montou o berço ao contrário duas vezes antes dele nascer!", "Pedro faz uma valsa torta: 'olha o tamanho desse pezinho'."],
    lyric: {
      title: "Olha o tamanho desse pezinho",
      lines: [
        "Olha o tamanho desse pezinho,",
        "cabe na palma da minha mão.",
        "Dorme, Heitor, devagarinho,",
        "que a chuva lá fora faz a canção.",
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
    title: "Música personalizada para os avós | 1Música",
    description:
      "Uma música personalizada para os avós, feita a partir da sua história. Conte no chat, revise a letra e receba por e-mail. Pague com Pix e ganhe música grátis quando um amigo indicado também comprar a dele.",
    h1: "A história dos avós, em música",
    tagline: "Conte as lembranças. Vira canção.",
    giftTag: "Para os avós",
    hero: {
      src: "/assets/occasions/hero-avos.webp",
      fallback: "/assets/occasions/avos.svg",
      alt: "Livro, óculos, xícara de chá, novelo de lã e fones vermelhos sobre a mesa",
    },
    chat: ["Na saída a vó sempre manda marmita: 'traz meu pote de volta!'.", "Os dois dão bronca na novela como se a TV ouvisse."],
    lyric: {
      title: "Traz meu pote de volta",
      lines: [
        "Traz meu pote de volta, diz a vó,",
        "e eu entendo o que ela quer dizer:",
        "o pote é desculpa pra eu voltar,",
        "e eu sempre volto pra devolver.",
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
    title: "Música personalizada para amigos | 1Música",
    description:
      "Uma música personalizada para amigos, feita a partir da sua história. Conte no chat, revise a letra e receba por e-mail. Pague com Pix e ganhe música grátis quando um amigo indicado também comprar a dele.",
    h1: "Uma música para a amizade de vocês",
    tagline: "Conte os rolês. Vira canção.",
    giftTag: "Para a amizade",
    hero: {
      src: "/assets/occasions/hero-amizade.webp",
      fallback: "/assets/occasions/amizade.svg",
      alt: "Três canecas, fichas de jogo, pulseiras de fio e fones vermelhos",
    },
    chat: ["Todo sábado ele diz: 'bora resolver isso no espetinho'.", "Ele sempre leva meu carregador de celular e nunca devolve."],
    lyric: {
      title: "Bora resolver no espetinho",
      lines: [
        "Bora resolver isso no espetinho,",
        "no meio-fio até o dono fechar.",
        "Não tem aperto que resista, Guga,",
        "a um sábado inteiro de conversar.",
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
    title: "Música personalizada para o Dia das Crianças | 1Música",
    description:
      "Uma música personalizada para o Dia das Crianças, feita a partir da sua história. Conte no chat, revise a letra e receba por e-mail. Pague com Pix e ganhe música grátis quando um amigo indicado também comprar a dele.",
    h1: "Uma música com o nome da criança",
    tagline: "Conte do que ela gosta. Vira canção.",
    giftTag: "Para a criança",
    hero: {
      src: "/assets/occasions/hero-criancas.webp",
      fallback: "/assets/occasions/criancas.svg",
      alt: "Blocos de madeira, lápis de cor, avião de papel e fones vermelhos",
    },
    chat: ["Na hora do banho ela responde séria: 'espera, mamãe, tô numa missão!'", "Usa capa de toalha e bota de chuva mesmo no sol quente."],
    lyric: {
      title: "Espera, tô numa missão",
      lines: [
        "Espera, mamãe, tô numa missão!",
        "Tem formiguinha perdida no chão.",
        "Capa no vento, sapo do lado,",
        "a Nina bombeira tá de plantão!",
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
