import { useEffect, useState } from "react"
import { apiFetch } from "./api"

export const FIRST_SONG_COUPON = "PRIMEIRAMUSICA"

let request: Promise<boolean> | null = null

function couponIsActive() {
  request ??= apiFetch("/api/coupons")
    .then(async (res) => {
      if (!res.ok) throw new Error(String(res.status))
      const { coupons } = await res.json()
      return !!coupons?.some((c: { code: string; status: string }) => c.code === FIRST_SONG_COUPON && c.status === "ativo")
    })
    .catch(() => {
      request = null // tenta de novo na próxima tela
      return false
    })
  return request
}

/** A oferta só aparece enquanto o cupom está ativo e com usos. Sem resposta da API, não promete nada. */
export function useFirstSongFree() {
  const [active, setActive] = useState(false)
  useEffect(() => {
    let alive = true
    couponIsActive().then((value) => alive && setActive(value))
    return () => {
      alive = false
    }
  }, [])
  return active
}
