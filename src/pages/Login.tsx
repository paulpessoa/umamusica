import React, { useState, useEffect } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate, useSearchParams } from "react-router-dom";
import MobileFrame from "../components/MobileFrame";
import { DISPLAY_FONT } from "../components/landing/LandingHeader";
import { focusRing } from "../components/landing/CtaLink";
import { useBackendReady } from "../components/BackendWakeup";
import { REFERRAL_KEY } from "../lib/referral"
import { readUtm } from "../lib/utm"
import { waitForBackend } from "../lib/api";
import { track, trackUx } from "../lib/analytics";

const journey = ["E-mail", "Conversa", "Música"];

const title = "font-display text-[2.2rem] font-bold leading-[0.98] tracking-[-0.045em] text-[#111827] text-balance";
const primaryButton = `w-full min-h-14 rounded-full bg-[#FF5A5F] px-7 text-base font-semibold text-white shadow-[0_14px_30px_-12px_rgba(255,90,95,0.8)] transition-[background-color,transform] hover:bg-[#e94b50] active:scale-[0.98] disabled:opacity-60 disabled:shadow-none flex items-center justify-center gap-2 ${focusRing}`;
const field = "rounded-2xl border border-black/10 bg-white text-[#111827] outline-none transition-shadow focus:border-transparent focus:ring-2 focus:ring-[#FF5A5F]";
const legalLink = `rounded underline underline-offset-2 ${focusRing}`;

export default function Login() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [codeArray, setCodeArray] = useState<string[]>(Array(6).fill(""));
  const inputRefs = React.useRef<(HTMLInputElement | null)[]>([]);
  const [step, setStep] = useState<"email" | "code">("email");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes (300 seconds), igual ao servidor
  const { login } = useAuth();
  const codeSentRef = React.useRef(false);
  const backendReady = useBackendReady();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const referralCode = searchParams.get("ref") || localStorage.getItem(REFERRAL_KEY);
  const magicEmail = searchParams.get("email");
  const magicToken = searchParams.get("token");

  // Auto-login via magic link (same 10-min validity as the OTP code)
  useEffect(() => {
    // Tira e-mail e token da barra de endereço antes que a medição grave a URL (os valores já foram lidos acima).
    const url = new URL(window.location.href);
    if (url.searchParams.has("email") || url.searchParams.has("token")) {
      url.searchParams.delete("email");
      url.searchParams.delete("token");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    }
    if (magicEmail && magicToken && !loading) {
      setEmail(magicEmail);
      setCode(magicToken);
      verifyOtp(magicToken, magicEmail);
    }
     
  }, []);

  // Countdown timer for OTP validity
  useEffect(() => {
    if (step !== "code" || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [step, timeLeft]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Keep codeArray in sync with code when set externally (e.g. magic link)
  useEffect(() => {
    if (code.length === 6) {
      const arr = code.split("");
      if (arr.some((char, idx) => codeArray[idx] !== char)) {
        setCodeArray(arr);
      }
    } else if (code.length === 0) {
      setCodeArray(Array(6).fill(""));
    }
  }, [code]);

  // Focus the first input when entering the code step
  useEffect(() => {
    if (step === "code") {
      setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 100);
    }
  }, [step]);

  const handleInputChange = (value: string, index: number) => {
    const cleanValue = value.replace(/\D/g, "").slice(0, 1);
    const newCodeArray = [...codeArray];
    newCodeArray[index] = cleanValue;
    setCodeArray(newCodeArray);
    
    const combinedCode = newCodeArray.join("");
    setCode(combinedCode);

    // Auto-focus next input if value is filled
    if (cleanValue && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-verify if all 6 digits are filled
    if (combinedCode.length === 6) {
      verifyOtp(combinedCode);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace") {
      if (!codeArray[index] && index > 0) {
        // Clear previous input and focus it
        const newCodeArray = [...codeArray];
        newCodeArray[index - 1] = "";
        setCodeArray(newCodeArray);
        setCode(newCodeArray.join(""));
        inputRefs.current[index - 1]?.focus();
      } else if (codeArray[index]) {
        // Just clear current input
        const newCodeArray = [...codeArray];
        newCodeArray[index] = "";
        setCodeArray(newCodeArray);
        setCode(newCodeArray.join(""));
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pastedData) {
      const newCodeArray = Array(6).fill("");
      for (let i = 0; i < pastedData.length; i++) {
        newCodeArray[i] = pastedData[i];
      }
      setCodeArray(newCodeArray);
      const combinedCode = newCodeArray.join("");
      setCode(combinedCode);

      // Focus the appropriate input
      const nextFocusIndex = Math.min(pastedData.length, 5);
      inputRefs.current[nextFocusIndex]?.focus();

      if (combinedCode.length === 6) {
        verifyOtp(combinedCode);
      }
    }
  };

  const sendOtp = async () => {
    if (!email || !email.includes("@")) {
      setError("Insira um e-mail válido");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await waitForBackend();
      const res = await fetch(`${import.meta.env.VITE_API_URL || ""}/api/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Erro ao enviar código");
      }

      setTimeLeft(300); // Reset timer to 5 min
      setStep("code");
      trackUx(codeSentRef.current ? "codigo_reenviado" : "codigo_enviado");
      codeSentRef.current = true;
    } catch (err: any) {
      setError(err.message || "Erro de conexão");
      trackUx("login_falhou");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (codeToVerify?: string, emailOverride?: string) => {
    const activeCode = codeToVerify !== undefined ? codeToVerify : code;
    const activeEmail = emailOverride ?? email;
    if (!activeCode || activeCode.length !== 6) {
      setError("Insira o código de 6 dígitos");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await waitForBackend();
      const res = await fetch(`${import.meta.env.VITE_API_URL || ""}/api/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: activeEmail, code: activeCode, referralCode, ...readUtm() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Código inválido");

      if (data.user) {
        login(data.user);
        track("login_feito");
        navigate("/menu");
      } else {
        throw new Error("Erro ao criar usuário. Tente novamente.");
      }
    } catch (err: any) {
      setError(err.message || "Código incorreto. Verifique e tente novamente.");
      trackUx("login_falhou");
    } finally {
      setLoading(false);
    }
  };

  return (
    <MobileFrame>
      <link rel="stylesheet" href={DISPLAY_FONT} precedence="default" />
      <div className="flex-1 flex flex-col bg-[#FBF1EA] px-4 py-4 sm:px-5 sm:py-6">
        <ol aria-label="Etapas" className="grid grid-cols-3 gap-2 w-full max-w-sm mx-auto">
          {journey.map((label, i) => (
            <li key={label} aria-current={i === 0 ? "step" : undefined}>
              <span className={`block h-1.5 rounded-full ${i === 0 ? "bg-[#FF5A5F]" : "bg-[#EBD5C8]"}`} />
              <span className={`mt-1.5 block text-center text-[13px] ${i === 0 ? "font-semibold text-[#111827]" : "text-[#4B3B36]"}`}>
                {label}
              </span>
            </li>
          ))}
        </ol>

        <div className="flex-1 flex flex-col justify-center gap-4 w-full max-w-sm mx-auto py-4 sm:py-6">
          <div className="rounded-[28px] bg-white p-4 ring-1 ring-black/5 shadow-[0_20px_45px_-28px_rgba(75,59,54,0.45)] sm:p-6">
          {step === "email" ? (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <h1 className={`${title} mb-2`}>Qual seu e-mail?</h1>
              <p className="text-base text-[#4B3B36] mb-5">Sem senha: enviamos um código.</p>

              <div className="space-y-4">
                 <div>
                   <input
                     type="email"
                     aria-label="Seu e-mail"
                     autoComplete="email"
                     value={email}
                     onChange={(e) => setEmail(e.target.value)}
                     onKeyDown={(e) => {
                       if (e.key === "Enter") {
                         sendOtp()
                       }
                     }}
                     placeholder="exemplo@email.com"
                     className={`w-full h-14 px-4 text-base ${field}`}
                   />
                   {error && <p role="alert" className="text-red-700 text-sm mt-2">{error}</p>}
                 </div>

                <button
                  onClick={sendOtp}
                  disabled={loading}
                  className={primaryButton}
                >
                  {loading ? (backendReady ? "Enviando..." : "Afinando os instrumentos...") : "Receber Código"}
                  {!loading && <ArrowRight className="w-5 h-5" />}
                </button>

                <p className="text-[13px] text-[#4B3B36] text-center leading-relaxed">
                  Ao continuar, você concorda com os{" "}
                  <a href="/termos" target="_blank" rel="noopener noreferrer" className={legalLink}>Termos de Uso</a>{" "}
                  e com a{" "}
                  <a href="/privacidade" target="_blank" rel="noopener noreferrer" className={legalLink}>Política de Privacidade</a>.
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <button
                onClick={() => setStep("email")}
                aria-label="Voltar para o e-mail"
                className={`w-11 h-11 rounded-full ring-1 ring-black/10 flex items-center justify-center mb-4 hover:bg-[#FBF1EA] transition-colors ${focusRing}`}
              >
                <ArrowLeft className="w-5 h-5 text-[#111827]" />
              </button>

              <h1 className={`${title} mb-2`}>Digite o código</h1>
              <p className="text-base text-[#4B3B36] mb-4 break-words">
                Enviado para <strong data-clarity-mask="true" className="text-[#111827]">{email}</strong>
              </p>

              {/* Countdown Timer */}
              <div className="flex items-center justify-between text-sm text-[#4B3B36] mb-3 px-1">
                <span>Expira em</span>
                <span className={`tabular-nums font-semibold ${timeLeft < 60 ? "text-red-700 animate-pulse motion-reduce:animate-none" : "text-[#111827]"}`}>
                  {formatTime(timeLeft)}
                </span>
              </div>

              <div className="space-y-5">
                <div className="space-y-4">
                  <div className="flex justify-between gap-1.5" onPaste={handlePaste}>
                    {codeArray.map((digit, index) => (
                      <input
                        key={index}
                        ref={(el) => {
                          inputRefs.current[index] = el;
                        }}
                        type="text"
                        aria-label={`Dígito ${index + 1} de 6`}
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleInputChange(e.target.value, index)}
                        onKeyDown={(e) => handleKeyDown(e, index)}
                        disabled={loading || timeLeft <= 0}
                        className={`flex-1 min-w-0 max-w-12 h-14 text-center text-xl font-bold disabled:opacity-50 ${field}`}
                      />
                    ))}
                  </div>
                  
                  {timeLeft <= 0 && (
                    <div className="text-center">
                      <p className="text-red-700 text-sm mb-2">Este código de verificação expirou.</p>
                      <button
                        onClick={sendOtp}
                        className={`min-h-11 rounded-full px-5 text-sm font-semibold text-[#111827] ring-1 ring-black/10 hover:bg-[#FBF1EA] ${focusRing}`}
                      >
                        Reenviar novo código
                      </button>
                    </div>
                  )}

                  {error && (
                    <div role="alert" className="bg-red-50 rounded-2xl p-3.5 text-center text-sm text-red-700 font-semibold">
                      {error}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => verifyOtp()}
                  disabled={loading || code.length !== 6 || timeLeft <= 0}
                  className={primaryButton}
                >
                  {loading ? (backendReady ? "Verificando..." : "Afinando os instrumentos...") : "Entrar"}
                </button>
              </div>
            </motion.div>
          )}
          </div>
          <p className="text-[13px] text-[#4B3B36] text-center">Você revisa a letra antes de a música ser criada.</p>
        </div>
      </div>
    </MobileFrame>
  );
}
