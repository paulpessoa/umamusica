import React, { useState, useEffect, useRef } from "react";
import { Play, Pause, Download, Volume2, Trash2, Share2, QrCode } from "lucide-react";
import { motion } from "motion/react";
import { SongMetadata } from "../types";
import { useAuth } from "../contexts/AuthContext";
import { usePlayer, PlayerTrack } from "../contexts/PlayerContext";
import { apiFetch, songSrc } from "../lib/api";
import { parseLyrics } from "../lib/lyrics";
import { trackUx } from "../lib/analytics";
import DeleteMusicModal from "./DeleteMusicModal";
import QrShare from "./QrShare";
import VinylDisc from "./VinylDisc";
import { focusRing } from "./landing/CtaLink";

// Alturas fixas da "onda", como no cartão da home; o progresso real do áudio pinta as barras.
const BARS = [10, 16, 24, 14, 28, 20, 12, 26, 32, 18, 14, 24, 30, 22, 16, 28, 20, 12, 18, 26, 30, 20, 14, 22, 26, 16, 12, 20, 16, 10, 18, 26, 14, 22, 30, 18, 24, 12, 20, 14];

// Fotos só de objetos: servem para qualquer história.
const coverFor = (style = "") =>
  /\bnatal/i.test(style) ? "/assets/occasions/hero-natal.webp" : "/assets/occasions/hero-home.webp";

interface AudioPlayerProps {
  orderId: string;
  metadata: SongMetadata;
  hasAudio: boolean;
  audioUrl?: string | null;
  canShare?: boolean;
  isOwner?: boolean;
  onDeleted?: () => void;
}

export default function AudioPlayer({
  orderId,
  metadata,
  hasAudio,
  audioUrl,
  canShare = true,
  isOwner = false,
  onDeleted,
}: AudioPlayerProps) {
  const { user } = useAuth();
  const player = usePlayer();
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const controlsRef = useRef<HTMLDivElement | null>(null);

  // O player é um só no site inteiro: aqui só vale o que é desta música.
  const active = player.currentTrack?.orderId === orderId;
  const playing = active && player.isPlaying;
  const duration = active ? player.duration : 0;
  const currentTime = active ? player.currentTime : 0;

  const downloadUrl = songSrc(orderId, audioUrl);

  const handleDownload = async () => {
    try {
      const res = await apiFetch(downloadUrl)
      if (!res.ok) {
        alert("Não foi possível baixar a música.")
        return
      }
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${metadata.title || "musica"}.mp3`
      document.body.appendChild(a)
      a.click()
      trackUx("musica_baixada")
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch {
      alert("Erro ao baixar a música.")
    }
  }

  const track: PlayerTrack = {
    orderId,
    title: metadata.title,
    artistName: metadata.artistName,
    src: downloadUrl,
    metadata,
  };

  // Register this track in the global player (without interrupting a song
  // that is already playing elsewhere) so the mini-player can display it.
  useEffect(() => {
    if (hasAudio && !player.currentTrack) {
      player.setTrack(track);
    }
     
  }, [orderId, hasAudio]);

  // Com estes controles na tela, o mini player da mesma música fica escondido.
  useEffect(() => {
    const el = controlsRef.current;
    if (!el) return;
    player.setVisiblePlayerId(orderId);
    const observer = new IntersectionObserver(([entry]) =>
      player.setVisiblePlayerId(entry.isIntersecting ? orderId : null)
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      player.setVisiblePlayerId(null);
    };
  }, [orderId]);

  const [showQr, setShowQr] = useState(false);
  const shareUrl = `${window.location.origin}/musica/${orderId}`;
  const referralParam = user?.referral_code
    ? `?ref=${encodeURIComponent(user.referral_code)}`
    : "";
  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(
    `Escuta esta música que criei no 1Música! 🎵\n\n ${shareUrl}${referralParam}`
  )}`;

  const handleDeleteMusic = async (reasonCategory: string, reasonDetails: string) => {
    if (!user) return;

    setIsDeleting(true);
    try {
      const res = await apiFetch(
        `${import.meta.env.VITE_API_URL || ""}/api/orders/${orderId}`,
        {
          method: "DELETE",
          body: JSON.stringify({ reasonCategory, reasonDetails })
        }
      );

      if (!res.ok) {
        throw new Error("Erro ao deletar música");
      }

      if (onDeleted) onDeleted();
    } catch (error: any) {
      throw new Error(error.message || "Erro ao deletar música");
    } finally {
      setIsDeleting(false);
    }
  };

  const togglePlay = () => {
    if (!hasAudio) return;
    if (!active) {
      player.playTrack(track);
      return;
    }
    player.togglePlay();
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    player.seek(parseFloat(e.target.value));
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    player.setVolume(parseFloat(e.target.value));
  };

  const formatTime = (time: number) =>
    `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, "0")}`;

  const stanzas = parseLyrics(metadata.lyrics || "");
  const progress = duration > 0 ? currentTime / duration : 0;
  const dedication = metadata.dedicatedTo?.trim();
  const details = [
    ["Para", dedication],
    ["Estilo", metadata.style],
    ["Andamento", metadata.tempo],
    ["Clima", metadata.vibe],
  ].filter(([, value]) => value);
  const longTitle = (metadata.title || "").length > 26;
  const actionClass = `inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-[15px] font-semibold text-[#111827] ring-1 ring-black/5 transition-colors hover:bg-[#FFF4F2] ${focusRing}`;

  return (
    <>
      <section aria-labelledby="titulo-musica" className="bg-[#FBF1EA]">
        <div className="mx-auto grid max-w-6xl gap-7 px-5 pb-12 pt-2 [--capa:210px] sm:grid-cols-[auto_1fr] sm:items-center sm:gap-6 sm:[--capa:180px] lg:gap-14 lg:px-8 lg:pb-24 lg:pt-10 lg:[--capa:350px]">
          {/* capa + disco: ao tocar, o vinil sai mais da capa e gira */}
          <div aria-hidden="true" className="relative mr-[calc(var(--capa)*0.46)] h-[var(--capa)] w-[var(--capa)]">
            <motion.div
              className="absolute inset-[4%] rounded-full shadow-[0_18px_34px_-14px_rgba(17,24,39,0.6)]"
              initial={{ x: "0%" }}
              animate={{ x: playing ? "52%" : "38%" }}
              transition={{ type: "spring", stiffness: 55, damping: 14 }}
            >
              <VinylDisc spinning={playing} named className="h-full w-full" />
            </motion.div>
            <img
              src={coverFor(metadata.style)}
              alt=""
              className="absolute inset-0 h-full w-full rounded-[14px] bg-[#FFE4E4] object-cover object-[82%_60%] shadow-[0_24px_48px_-20px_rgba(60,30,20,0.55)]"
            />
            {dedication && (
              <span data-clarity-mask="true" className="absolute -bottom-3 -left-2 max-w-[calc(var(--capa)*1.1)] rotate-[-4deg] truncate rounded-md bg-[#FF5A5F] px-3 py-1.5 font-display text-[15px] font-semibold text-white shadow-md lg:text-[1.15rem]">
                {/^para\s/i.test(dedication) ? dedication : `Para ${dedication}`}
              </span>
            )}
          </div>

          <div className="min-w-0">
            <h1
              data-clarity-mask="true"
              id="titulo-musica"
              className={`break-words font-display font-bold leading-[0.98] tracking-[-0.045em] text-balance ${
                longTitle
                  ? "text-[1.9rem] sm:text-[1.8rem] lg:text-[3.1rem]"
                  : "text-[2.4rem] sm:text-[2.2rem] lg:text-[4.2rem]"
              }`}
            >
              {metadata.title}
            </h1>
            <p data-clarity-mask="true" className="mt-2 text-[1.05rem] text-[#4B3B36] lg:mt-4 lg:text-[1.25rem]">Por {metadata.artistName}</p>

            <div
              ref={controlsRef}
              className="mt-5 flex items-center gap-4 rounded-[28px] bg-white p-4 shadow-[0_30px_60px_-24px_rgba(60,30,20,0.45)] ring-1 ring-black/5 sm:p-4 lg:mt-8 lg:gap-5 lg:p-5"
            >
              <button
                type="button"
                onClick={togglePlay}
                disabled={!hasAudio}
                aria-label={playing ? "Pausar" : "Tocar"}
                className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#FF5A5F] text-white transition-[background-color,transform] hover:bg-[#e94b50] active:scale-95 disabled:bg-gray-200 ${focusRing}`}
              >
                {playing ? <Pause className="h-6 w-6 fill-white" /> : <Play className="ml-1 h-6 w-6 fill-white" />}
              </button>

              <div className="min-w-0 flex-1">
                <div className="relative h-10">
                  <input
                    type="range"
                    min={0}
                    max={duration || 100}
                    step={0.1}
                    value={currentTime}
                    onChange={handleSeek}
                    disabled={!hasAudio || !duration}
                    aria-label="Posição na música"
                    aria-valuetext={`${formatTime(currentTime)} de ${formatTime(duration)}`}
                    className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                  />
                  <div
                    aria-hidden="true"
                    className="flex h-full items-center gap-[2px] rounded-lg peer-focus-visible:ring-2 peer-focus-visible:ring-[#FF5A5F] peer-focus-visible:ring-offset-2 lg:gap-[3px]"
                  >
                    {BARS.map((h, i) => (
                      <span
                        key={i}
                        style={{ height: h, animationDelay: `${(i % 7) * -0.13}s` }}
                        className={`flex-1 rounded-full transition-colors ${playing ? "wave-live" : ""} ${i / BARS.length < progress ? "bg-[#FF5A5F]" : "bg-[#FFD3D2]"}`}
                      />
                    ))}
                  </div>
                </div>
                <div className="mt-1 flex justify-between text-[13px] tabular-nums text-gray-600">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>

              {/* no celular o volume é o do aparelho */}
              <div className="hidden w-28 items-center gap-2 text-gray-500 lg:flex">
                <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={player.volume}
                  onChange={handleVolumeChange}
                  disabled={!hasAudio}
                  aria-label="Volume"
                  className="h-1 w-full cursor-pointer accent-[#111827]"
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
              {canShare && (
                <>
                  <a href={whatsappUrl} onClick={() => trackUx("whatsapp_clicado")} target="_blank" rel="noopener noreferrer" className={actionClass}>
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                    Enviar no WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      trackUx("qr_musica_aberto")
                      setShowQr(true)
                    }}
                    disabled={!hasAudio}
                    className={`${actionClass} disabled:opacity-50`}
                  >
                    <QrCode className="h-4 w-4" aria-hidden="true" />
                    QR Code
                  </button>
                </>
              )}
              <button type="button" onClick={handleDownload} disabled={!hasAudio} className={`${actionClass} disabled:opacity-50`}>
                <Download className="h-4 w-4" aria-hidden="true" />
                Baixar
              </button>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="letra" className="mx-auto grid max-w-6xl gap-8 px-5 py-14 lg:grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] lg:gap-x-14 lg:px-8 lg:py-24">
        <h2 id="letra" className="font-display text-[2.2rem] font-bold leading-none tracking-[-0.04em] lg:text-[3.4rem]">
          {stanzas.length ? "Letra" : "Sobre a música"}
        </h2>

        {/* no celular a letra vem logo abaixo do título e os detalhes ficam no fim */}
        <div className="order-last lg:order-none lg:col-start-1 lg:row-start-2">
          <dl data-clarity-mask="true" className="space-y-4">
            {details.map(([name, value]) => (
              <div key={name}>
                <dt className="text-[14px] text-gray-500">{name}</dt>
                <dd className="text-[1.02rem] leading-snug text-[#4B3B36]">{value}</dd>
              </div>
            ))}
          </dl>
          {isOwner && (
            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(true)}
              disabled={isDeleting}
              className={`mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg text-[15px] text-gray-600 hover:text-red-600 disabled:opacity-50 ${focusRing}`}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Apagar música
            </button>
          )}
        </div>

        <div data-clarity-mask="true" className="space-y-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:space-y-9">
          {stanzas.map((stanza, i) => (
            <div key={i}>
              {stanza.label && <h3 className="mb-2 text-[15px] font-semibold text-[#C93A40]">{stanza.label}</h3>}
              {stanza.lines.map((line, j) => (
                <p
                  key={j}
                  className="font-display text-[1.08rem] font-medium leading-[1.45] sm:text-[1.3rem] sm:leading-[1.35] tracking-[-0.02em] lg:text-[1.65rem]"
                >
                  {line}
                </p>
              ))}
            </div>
          ))}
        </div>
      </section>

      {showQr && (
        <QrShare
          link={`${shareUrl}${referralParam}`}
          title="Música em QR Code"
          hint="Aponte a câmera do celular para abrir e ouvir."
          onClose={() => setShowQr(false)}
        />
      )}

      <DeleteMusicModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteMusic}
        songTitle={metadata.title}
        isLoading={isDeleting}
      />
    </>
  );
}
