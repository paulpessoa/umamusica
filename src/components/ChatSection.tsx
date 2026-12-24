import React, { useState, useEffect, useRef } from "react"
import { Send, Mic, MicOff, Loader2 } from "lucide-react"
import { motion } from "motion/react"
import { ChatMessage } from "../types"
import { useAuth } from "../contexts/AuthContext"
import { apiFetch } from "../lib/api"
import { focusRing } from "./landing/CtaLink"
import { tagUx, trackUx, type Ocasiao } from "../lib/analytics"

// Mesma ordem das opções fixas iniciais: o Clarity recebe só o slug.
const OCASIOES_INICIAIS: Ocasiao[] = [
  "namoro", "mae", "aniversario", "amizade", "pai", "formatura",
  "outra", "outra", "outra", "outra", "outra"
]

interface ChatSectionProps {
  // email é mantido para compatibilidade; o backend agora usa o e-mail do token.
  email?: string
  name?: string
  onFinishChat: (transcript: ChatMessage[], sessionId: string | null) => Promise<void>
  initialMessages?: ChatMessage[]
}

export default function ChatSection({
  name,
  onFinishChat,
  initialMessages
}: ChatSectionProps) {
  const { updateUser } = useAuth()

  const [messages, setMessages] = useState<ChatMessage[]>(
    initialMessages && initialMessages.length > 0
      ? initialMessages
      : [
          {
            sender: "ai",
            text: `Oi! Vou te ajudar a transformar essa história em uma música inesquecível!\n\nEscolha abaixo ou descreva com suas palavras:`,
            timestamp: new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit"
            }),
            options: [
              "💑 Homenagem romântica",
              "👩‍👦 Presente para a mãe",
              "🎂 Aniversário especial",
              "🤝 Agradecimento a amigo",
              "👨 Música para o pai",
              "🎓 Formatura / conquista",
              "👶 Nascimento de bebê / Boas-vindas",
              "💼 Colega de trabalho / Despedida",
              "⚽ Paixão pelo time de futebol",
              "🏍️ Clube de moto / Irmandade",
              "⛪ Amigos da igreja / Fé"
            ]
          }
        ]
  )
  const [inputValue, setInputValue] = useState("")
  const [isTyping, setIsTyping] = useState(false)
  // Quando o usuário atinge o teto diário de IA, bloqueamos os inputs.
  const [rateLimited, setRateLimited] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)

  // Audio recording states
  const [isRecording, setIsRecording] = useState(false)
  const [isProcessingAudio, setIsProcessingAudio] = useState(false)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const storyStartedRef = useRef(
    initialMessages?.some((m) => m.sender === "user") ?? false
  )

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, isTyping])

  // ─── Parse quick options from AI text ─────────────────
  // The AI may emit the marker with or without accents/quotes, e.g.
  //   [OPCOES: "Opção A" | "Opção B"]
  //   [OPÇÕES: Descontraído | Polido | Outro]
  const OPTIONS_MARKER = /\[\s*OP[ÇC][OÕ]ES\s*:\s*(.+?)\s*\]\.?\s*/is

  const parseAiResponse = (
    text: string
  ): { cleanText: string; options?: string[] } => {
    const markerMatch = text.match(OPTIONS_MARKER)
    if (!markerMatch) return { cleanText: text }

    const raw = markerMatch[1].trim()
    // Split on "|", respecting optional quotes so inner " | " is preserved.
    const options: string[] = []
    const segmentRegex = /"([^"]*)"|'([^']*)'|([^|]+)/g
    let m: RegExpExecArray | null
    while ((m = segmentRegex.exec(raw)) !== null) {
      const opt = (m[1] ?? m[2] ?? m[3] ?? "")
        .trim()
        .replace(/^["']|["']$/g, "")
      if (opt) options.push(opt)
    }

    const cleanText = text
      .replace(OPTIONS_MARKER, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
    return { cleanText, options: options.length ? options : undefined }
  }

  // ─── Send Text Message ──────────────────────────────────
  const handleSendMessage = async (
    textToSend: string,
    ocasiao: Ocasiao = "outra"
  ) => {
    if (!textToSend.trim()) return

    const userMsg: ChatMessage = {
      sender: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
      })
    }

    const updatedMessages = [...messages, userMsg]
    setMessages(updatedMessages)
    setInputValue("")
    setIsTyping(true)

    try {
      const response = await apiFetch(`/api/chat`, {
        method: "POST",
        body: JSON.stringify({ messages: updatedMessages, name, sessionId })
      })

      const data = await response.json().catch(() => ({}))

      if (response.ok) {
        if (data.sessionId) setSessionId(data.sessionId)
        const { cleanText, options } = parseAiResponse(data.text)
        if (!storyStartedRef.current) {
          storyStartedRef.current = true
          trackUx("historia_iniciada")
          tagUx("ocasiao", ocasiao)
        }
        if (data.nameSaved && data.name) {
          updateUser({ name: data.name })
        }
        setMessages((prev: ChatMessage[]) => [
          ...prev,
          {
            sender: "ai",
            text: cleanText,
            options,
            timestamp: new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit"
            })
          }
        ])
      } else {
        // Limite diário atingido: bloqueia os inputs e mostra aviso amigável.
        if (data.errorType === "RATE_LIMIT_DAILY") {
          setRateLimited(true)
          trackUx("chat_limite")
        } else {
          trackUx("chat_falhou")
        }
        // Show specific rate limit or server error message directly in chat
        setMessages((prev: ChatMessage[]) => [
          ...prev,
          {
            sender: "ai",
            text:
              data.error ||
              "Opa, tive um pequeno problema para responder agora. Pode tentar novamente em alguns instantes?",
            timestamp: new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit"
            })
          }
        ])
      }
    } catch {
      trackUx("chat_falhou")
      setMessages((prev: ChatMessage[]) => [
        ...prev,
        {
          sender: "ai",
          text: "Não consegui contato com o compositor virtual. Verifique se o servidor está online ou sua internet ativa.",
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
          })
        }
      ])
    } finally {
      setIsTyping(false)
    }
  }

  // ─── Voice Recording (WhatsApp-style) ───────────────────
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      audioChunksRef.current = []
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: "audio/webm",
        // Voz não precisa de 128 kbps: assim minutos de fala cabem no 1 MB da API
        audioBitsPerSecond: 32000
      })

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data)
      }

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, {
          type: "audio/webm"
        })
        stream.getTracks().forEach((track) => track.stop())
        await sendVoiceMessage(audioBlob)
      }

      mediaRecorderRef.current = mediaRecorder
      mediaRecorder.start()
      setIsRecording(true)
    } catch {
      trackUx("audio_falhou")
      alert("Não foi possível acessar seu microfone. Verifique as permissões.")
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
    }
  }

  const toggleRecord = () => {
    if (isRecording) {
      stopRecording()
    } else {
      startRecording()
    }
  }

  const sendVoiceMessage = async (audioBlob: Blob) => {
    setIsProcessingAudio(true)
    setIsTyping(true)

    try {
      const reader = new FileReader()
      reader.readAsDataURL(audioBlob)
      reader.onloadend = async () => {
        if (!reader.result) {
          trackUx("audio_falhou")
          return
        }
        const base64data = (reader.result as string).split(",")[1]

        try {
          const response = await apiFetch(`/api/speech-to-text`, {
            method: "POST",
            body: JSON.stringify({
              audio: base64data,
              mimeType: "audio/webm"
            })
          })

          const data = await response.json().catch(() => ({}))
          const transcript = data.transcript || ""

          if (!response.ok && data.errorType === "RATE_LIMIT_DAILY") {
            setRateLimited(true)
            trackUx("chat_limite")
            setMessages((prev) => [
              ...prev,
              {
                sender: "ai",
                text: data.error,
                timestamp: new Date().toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit"
                })
              }
            ])
          } else if (transcript) {
            trackUx("audio_enviado")
            await handleSendMessage(transcript)
          } else {
            trackUx("audio_falhou")
            setMessages((prev) => [
              ...prev,
              {
                sender: "ai",
                text: "Não consegui entender o áudio. Pode digitar ou tentar gravar novamente?",
                timestamp: new Date().toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit"
                })
              }
            ])
          }
        } catch {
          trackUx("audio_falhou")
          setMessages((prev) => [
            ...prev,
            {
              sender: "ai",
              text: "Não consegui contato com o servidor para enviar o áudio. Verifique sua conexão de rede.",
              timestamp: new Date().toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit"
              })
            }
          ])
        } finally {
          setIsProcessingAudio(false)
          setIsTyping(false)
        }
      }
    } catch {
      trackUx("audio_falhou")
      setIsProcessingAudio(false)
      setIsTyping(false)
    }
  }

  // ─── Compose Trigger ────────────────────────────────────
  const [composing, setComposing] = useState(false)
  // o ref trava na hora; o estado só desabilita o botão no próximo render
  const composingRef = useRef(false)
  const triggerCompose = async () => {
    if (composingRef.current) return
    composingRef.current = true
    setComposing(true)
    if (!sessionId) {
       console.warn("Aviso: Tentando finalizar compor sem sessionId salvo.")
    }
    try {
      await onFinishChat(messages, sessionId)
    } finally {
      composingRef.current = false
      setComposing(false)
    }
  }

  const lastMsg = messages[messages.length - 1]?.text || ""
  const isReadyToCompose =
    lastMsg.toLowerCase().includes("finalizar") ||
    lastMsg.toLowerCase().includes("compor") ||
    messages.filter((m) => m.sender === "user").length >= 3

  // Conta uma vez, e só quando o botão aparece durante a conversa.
  const composeUnlockedRef = useRef(isReadyToCompose)
  useEffect(() => {
    if (isReadyToCompose && !composeUnlockedRef.current) {
      composeUnlockedRef.current = true
      trackUx("compor_liberado")
    }
  }, [isReadyToCompose])

  return (
    <div
      id="chat-container"
      className="flex-1 flex flex-col min-h-0 relative bg-[#FBF1EA]"
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex-1 flex flex-col min-h-0"
      >
            {/* Chat Messages */}
            {/* data-clarity-mask: a conversa é pessoal e não vai para as gravações */}
            <div data-clarity-mask="true" className="flex-1 overflow-y-auto px-4 py-3 space-y-3 scrollbar-thin scrollbar-thumb-gray-200">
              {messages.map((msg: ChatMessage, index: number) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-[22px] px-4 py-3 text-[15px] leading-snug ${
                      msg.sender === "user"
                        ? "bg-[#111827] text-white rounded-br-md"
                        : "bg-white text-[#111827] rounded-bl-md ring-1 ring-black/5"
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.text}</p>
                    <span className={`mt-1 block text-right text-[13px] leading-none tabular-nums ${msg.sender === "user" ? "text-white/70" : "text-[#4B3B36]/70"}`}>
                      {msg.timestamp}
                    </span>
                  </div>
                  {/* Quick-reply option buttons (only on latest AI message) */}
                  {msg.sender === "ai" &&
                    msg.options &&
                    msg.options.length > 0 &&
                    index === messages.length - 1 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {msg.options.map((opt, oi) => (
                          <button
                            key={oi}
                            onClick={() =>
                              handleSendMessage(
                                opt,
                                index === 0 && !initialMessages?.length
                                  ? OCASIOES_INICIAIS[oi]
                                  : "outra"
                              )
                            }
                            disabled={isTyping || isRecording}
                            className={`rounded-full bg-white px-3 py-1.5 text-left text-[13px] font-semibold text-[#111827] ring-1 ring-black/10 transition-[box-shadow,transform] hover:ring-[#FF5A5F] active:scale-95 cursor-pointer disabled:opacity-50 ${focusRing}`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    )}
                </motion.div>
              ))}

              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-white rounded-[22px] rounded-bl-md px-4 py-3 flex items-center gap-1.5 ring-1 ring-black/5">
                    <span
                      className="w-2 h-2 bg-[#FF5A5F] rounded-full animate-bounce"
                      style={{ animationDelay: "0ms" }}
                    ></span>
                    <span
                      className="w-2 h-2 bg-[#FF5A5F] rounded-full animate-bounce"
                      style={{ animationDelay: "150ms" }}
                    ></span>
                    <span
                      className="w-2 h-2 bg-[#FF5A5F] rounded-full animate-bounce"
                      style={{ animationDelay: "300ms" }}
                    ></span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Bottom Controls */}
            <div className="p-3 bg-white border-t border-black/5 space-y-2.5">
              {isReadyToCompose && (
                <motion.button
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  onClick={triggerCompose}
                  disabled={composing}
                  className={`disabled:cursor-default disabled:opacity-60 w-full h-12 rounded-full bg-[#FF5A5F] px-4 text-base font-semibold text-white shadow-[0_14px_30px_-14px_rgba(255,90,95,0.8)] transition-colors hover:bg-[#e94b50] flex items-center justify-center gap-2 cursor-pointer ${focusRing}`}
                >
                  {composing ? "Preparando..." : "Concluir e Compor Música"}
                </motion.button>
              )}

              {/* Input Row: Text + morphing Mic/Send button */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) =>
                    e.key === "Enter" && handleSendMessage(inputValue)
                  }
                  placeholder={
                    rateLimited
                      ? "Limite diário atingido — volte amanhã 🌙"
                      : isRecording
                        ? "🔴 Gravando áudio..."
                        : "Digite sua mensagem..."
                  }
                  disabled={isTyping || isRecording || rateLimited}
                  className="flex-1 min-w-0 h-12 rounded-full bg-white border border-black/15 px-5 text-base text-[#111827] placeholder-gray-500 focus:outline-none focus:border-transparent focus:ring-2 focus:ring-[#FF5A5F] disabled:opacity-55"
                />

                <button
                  onClick={() =>
                    isRecording
                      ? toggleRecord()
                      : inputValue.trim()
                        ? handleSendMessage(inputValue)
                        : toggleRecord()
                  }
                  disabled={isTyping || isProcessingAudio || rateLimited}
                  className={`h-12 w-12 rounded-full transition-all flex items-center justify-center cursor-pointer shrink-0 disabled:opacity-55 ${focusRing} ${
                    isRecording
                      ? "bg-red-500 text-white animate-pulse scale-110"
                      : inputValue.trim()
                        ? "bg-[#FF5A5F] hover:bg-[#e94b50] text-white"
                        : "bg-[#111827] hover:bg-black text-white"
                  }`}
                  title={
                    isRecording
                      ? "Clique para parar de gravar"
                      : inputValue.trim()
                        ? "Enviar mensagem"
                        : "Gravar áudio"
                  }
                >
                  {isRecording ? (
                    <MicOff className="w-5 h-5" />
                  ) : isProcessingAudio ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : inputValue.trim() ? (
                    <Send className="w-5 h-5" />
                  ) : (
                    <Mic className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>
          </motion.div>
    </div>
  )
}
