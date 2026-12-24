import React, { useState } from "react";
import DeleteSheet, { sheetField } from "./DeleteSheet";

interface DeleteAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: string, details: string, email: string) => Promise<void>;
  userEmail: string;
  isLoading?: boolean;
}

const DELETE_REASONS = [
  { value: "nao_uso", label: "Não vou usar mais o app" },
  { value: "privacidade", label: "Preocupação com privacidade dos meus dados" },
  { value: "qualidade", label: "Insatisfação com a qualidade" },
  { value: "notificacoes", label: "Muitos e-mails / notificações" },
  { value: "outro", label: "Outro motivo" }
];

export default function DeleteAccountModal({
  isOpen,
  onClose,
  onConfirm,
  userEmail,
  isLoading = false
}: DeleteAccountModalProps) {
  const [emailConfirm, setEmailConfirm] = useState("");
  const [selectedReason, setSelectedReason] = useState("");
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);

  const emailMatches =
    emailConfirm.trim().toLowerCase() === userEmail.trim().toLowerCase();

  const handleConfirm = async () => {
    if (!emailMatches) {
      setError("O e-mail digitado não confere com sua conta.");
      return;
    }
    if (!selectedReason) {
      setError("Selecione um motivo para continuar.");
      return;
    }
    try {
      await onConfirm(selectedReason, details, emailConfirm.trim());
    } catch (err: any) {
      setError(err.message || "Erro ao excluir a conta.");
    }
  };

  return (
    <DeleteSheet
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={handleConfirm}
      isLoading={isLoading}
      canConfirm={emailMatches && !!selectedReason}
      title="Excluir minha conta"
      subtitle="Esta ação é irreversível após 30 dias"
      warning={
        <>
          Sua conta entrará em uma lixeira virtual por <strong>30 dias</strong>. Se você não fizer login
          novamente nesse período, a conta e todos os seus dados e músicas criadas serão excluídos
          permanentemente.
        </>
      }
      question="Por que você quer excluir?"
      reasons={DELETE_REASONS}
      reason={selectedReason}
      onReason={(value) => {
        setSelectedReason(value);
        setError(null);
      }}
      showDetails={selectedReason === "outro"}
      details={details}
      onDetails={setDetails}
      error={error}
      confirmLabel={isLoading ? "Excluindo..." : "Excluir Conta"}
    >
      <label className="block">
        <span className="mb-2 block text-sm font-semibold text-[#111827]">Confirme digitando seu e-mail</span>
        <input
          type="email"
          value={emailConfirm}
          onChange={(e) => {
            setEmailConfirm(e.target.value);
            setError(null);
          }}
          placeholder={userEmail}
          data-clarity-mask="true"
          disabled={isLoading}
          className={`${sheetField} h-12`}
        />
        {emailConfirm && !emailMatches && (
          <span className="mt-2 block text-[13px] text-rose-700">O e-mail não confere com sua conta.</span>
        )}
      </label>
    </DeleteSheet>
  );
}
