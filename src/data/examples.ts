// Exemplos reais de áudio em public/assets/examples. Sempre rotulados como "Exemplo".
export interface ExampleSong {
  id: number
  title: string
  genre: string
  story: string
  audioUrl: string
}

export const exampleSongs: ExampleSong[] = [
  {
    id: 3,
    title: "O Sertanejo do Paizão",
    genre: "Sertanejo",
    story: "Música animada para o pai pelos 60 anos",
    audioUrl: "/assets/examples/sertanejo-do-paizao.mp3",
  },
  {
    id: 2,
    title: "Amor de Faculdade",
    genre: "Pop Rock",
    story: "Canção para o namorado, celebrando a formatura",
    audioUrl: "/assets/examples/amor_de_faculdade.mp3",
  },
  {
    id: 1,
    title: "Bodas de Diamante",
    genre: "Bossa Nova",
    story: "Homenagem aos avós pelos 60 anos de união",
    audioUrl: "/assets/examples/bodas_de_diamante.mp3",
  },
  // um exemplo por página temática (histórias fictícias)
  {
    id: 101,
    title: "Leva blusa",
    genre: "MPB acústica",
    story: "Para uma mãe",
    audioUrl: "/assets/examples/mae.mp3",
  },
  {
    id: 102,
    title: "Mede duas vezes",
    genre: "Sertanejo raiz com viola caipira",
    story: "Para um pai",
    audioUrl: "/assets/examples/pai.mp3",
  },
  {
    id: 103,
    title: "Põe o pé gelado aqui",
    genre: "Indie pop acústico de inverno",
    story: "Para quem se ama",
    audioUrl: "/assets/examples/namorados.mp3",
  },
  {
    id: 104,
    title: "Escute só, Tia Nilda",
    genre: "Samba de roda do Recôncavo",
    story: "Para quem faz 50",
    audioUrl: "/assets/examples/aniversario.mp3",
  },
  {
    id: 105,
    title: "Só depois da meia-noite",
    genre: "Folk gaúcho com vanerinha",
    story: "Para o Natal em família",
    audioUrl: "/assets/examples/natal.mp3",
  },
  {
    id: 106,
    title: "Barro que vira chão",
    genre: "Bossa nova mineira",
    story: "Para as noivas",
    audioUrl: "/assets/examples/casamento.mp3",
  },
  {
    id: 107,
    title: "Falta pouco, mãe",
    genre: "Pop rock com guitarrada paraense",
    story: "Para quem se formou",
    audioUrl: "/assets/examples/formatura.mp3",
  },
  {
    id: 108,
    title: "A promessa da Tati",
    genre: "Pagode de mesa carioca",
    story: "Para virar o ano",
    audioUrl: "/assets/examples/ano-novo.mp3",
  },
  {
    id: 109,
    title: "Olha o tamanho desse pezinho",
    genre: "Acalanto em guarânia",
    story: "Para quem chegou",
    audioUrl: "/assets/examples/bebe.mp3",
  },
  {
    id: 110,
    title: "Traz meu pote de volta",
    genre: "Seresta caipira",
    story: "Para os avós",
    audioUrl: "/assets/examples/avos.mp3",
  },
  {
    id: 111,
    title: "Bora resolver no espetinho",
    genre: "Forró pé de serra",
    story: "Para um amigo",
    audioUrl: "/assets/examples/amizade.mp3",
  },
  {
    id: 112,
    title: "Espera, tô numa missão",
    genre: "Marchinha infantil",
    story: "Para uma criança",
    audioUrl: "/assets/examples/criancas.mp3",
  },
]
