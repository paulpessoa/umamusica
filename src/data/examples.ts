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
]
