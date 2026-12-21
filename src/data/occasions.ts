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
    chat: ["Ela me chama de “minha flor” até hoje.", "Todo domingo tinha bolo de fubá na casa dela."],
    lyric: {
      title: "Minha flor",
      lines: [
        "Domingo tem cheiro de fubá",
        "e a casa inteira quer cantar",
        "você me chama de flor",
        "e eu floresço onde for",
      ],
    },
    exampleId: 1,
    exampleLabel: "Exemplo real, feito para outra ocasião",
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
    chat: ["Ele sempre diz “calma, que dá tempo”.", "Me ensinou a andar de bicicleta na rua de casa."],
    lyric: {
      title: "Calma, que dá tempo",
      lines: [
        "Calma, que dá tempo, você dizia",
        "correndo do meu lado na rua",
        "soltou o banco e eu nem via",
        "que a coragem era sua",
      ],
    },
    exampleId: 3,
    exampleLabel: "Exemplo real",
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
    chat: ["A gente se conheceu na fila do bandejão.", "Ela me chama de “meu pão de queijo”."],
    lyric: {
      title: "Fila do bandejão",
      lines: [
        "Na fila do bandejão",
        "começou nossa canção",
        "meu pão de queijo, meu lugar",
        "é com você que eu quero ficar",
      ],
    },
    exampleId: 2,
    exampleLabel: "Exemplo real",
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
    chat: ["Ela faz 30 anos e ainda dança na cozinha.", "Todo aniversário a gente come pastel na feira."],
    lyric: {
      title: "Trinta e dançando",
      lines: [
        "Trinta velas na cozinha",
        "e você dançando sozinha",
        "pastel de feira, riso aberto",
        "com você o ano dá certo",
      ],
    },
    exampleId: 3,
    exampleLabel: "Exemplo real",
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
    chat: ["Todo Natal o vô conta a mesma piada.", "A ceia é na casa da tia, com farofa de banana."],
    lyric: {
      title: "Na casa da tia",
      lines: [
        "Na casa da tia tem farofa",
        "e o vô conta a piada de novo",
        "a mesa cresce, a gente encosta",
        "Natal é a família de novo",
      ],
    },
    exampleId: 1,
    exampleLabel: "Exemplo real, feito para outra ocasião",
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
    chat: ["Eles se conheceram dividindo um guarda-chuva.", "Até hoje discutem quem disse 'eu te amo' primeiro."],
    lyric: {
      title: "Guarda-chuva",
      lines: [
        "Começou debaixo da chuva",
        "um guarda-chuva pra dois",
        "quem falou primeiro, amor",
        "a gente resolve depois",
      ],
    },
    exampleId: 1,
    exampleLabel: "Exemplo real, feito para outra ocasião",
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
    chat: ["Estudava no ônibus, voltando do trabalho.", "A mãe guardou o primeiro caderno até hoje."],
    lyric: {
      title: "No ônibus das onze",
      lines: [
        "No ônibus das onze e pouco",
        "o livro aberto no colo",
        "cada página, um passo",
        "hoje o diploma é nosso",
      ],
    },
    exampleId: 2,
    exampleLabel: "Exemplo real, feito para outra ocasião",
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
    chat: ["Foi o ano em que a gente mudou de cidade.", "A virada vai ser na laje, como sempre."],
    lyric: {
      title: "Na laje outra vez",
      lines: [
        "Teve caixa de mudança",
        "teve medo e teve abraço",
        "à meia-noite na laje",
        "a gente brinda o que passou",
      ],
    },
    exampleId: 1,
    exampleLabel: "Exemplo real, feito para outra ocasião",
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
    chat: ["A gente esperou três anos por ela.", "O irmão escolheu o nome."],
    lyric: {
      title: "Seu nome",
      lines: [
        "Três anos te esperando",
        "a casa guardando lugar",
        "seu irmão disse o nome",
        "e tudo aprendeu a chamar",
      ],
    },
    exampleId: 1,
    exampleLabel: "Exemplo real, feito para outra ocasião",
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
    chat: ["Vó guarda bala no bolso do avental.", "Vô conta a mesma história e a gente ri."],
    lyric: {
      title: "Bala no avental",
      lines: [
        "Tem bala no seu avental",
        "tem causo que o vô repete",
        "a gente ri de novo igual",
        "que é pra ele não parar",
      ],
    },
    exampleId: 1,
    exampleLabel: "Exemplo real de homenagem aos avós",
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
    chat: ["A gente se conheceu na fila do bandejão.", "Ela sempre chega atrasada, com pão de queijo."],
    lyric: {
      title: "Fila do bandejão",
      lines: [
        "Começou numa fila comprida",
        "e uma bandeja na mão",
        "você sempre atrasada",
        "com pão de queijo e perdão",
      ],
    },
    exampleId: 2,
    exampleLabel: "Exemplo real, feito para outra ocasião",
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
    chat: ["Ele só dorme com o dinossauro azul.", "Quer ser astronauta e mora de foguete."],
    lyric: {
      title: "Dinossauro azul",
      lines: [
        "Meu dinossauro é azul",
        "e voa no meu foguete",
        "quando a noite apaga a luz",
        "ele vigia o meu sono",
      ],
    },
    exampleId: 3,
    exampleLabel: "Exemplo real, feito para outra ocasião",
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
