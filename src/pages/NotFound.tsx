import React from "react"
import DeadEnd from "../components/DeadEnd"

export default function NotFound() {
  return (
    <DeadEnd
      title="Página não encontrada"
      text="Erro 404. A página que procura não existe ou foi removida do 1Música."
      action="Voltar ao Início"
    />
  )
}
