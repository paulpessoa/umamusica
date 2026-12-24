import React, { useState } from "react";
import DeleteSheet from "./DeleteSheet";

interface DeleteMusicModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (reasonCategory: string, reasonDetails: string) => Promise<void>;
    songTitle?: string;
    isLoading?: boolean;
}

const DELETE_REASONS = [
    { value: "not_satisfied", label: "Não gostei da música/letra" },
    { value: "audio_quality", label: "Qualidade do áudio ruim" },
    { value: "payment_issue", label: "Problema com o pagamento" },
    { value: "new_version", label: "Vou criar uma nova versão" },
    { value: "no_longer_needed", label: "Não preciso mais" },
    { value: "other", label: "Outro motivo" }
];

export default function DeleteMusicModal({
    isOpen,
    onClose,
    onConfirm,
    songTitle = "Música",
    isLoading = false
}: DeleteMusicModalProps) {
    const [selectedReason, setSelectedReason] = useState("");
    const [additionalDetails, setAdditionalDetails] = useState("");
    const [error, setError] = useState<string | null>(null);

    const handleConfirm = async () => {
        if (!selectedReason) {
            setError("Por favor, selecione um motivo");
            return;
        }

        try {
            await onConfirm(selectedReason, additionalDetails);
            // Reset form
            setSelectedReason("");
            setAdditionalDetails("");
            setError(null);
            onClose();
        } catch (err: any) {
            setError(err.message || "Erro ao deletar música");
        }
    };

    if (!isOpen) return null;

    return (
        <DeleteSheet
            isOpen={isOpen}
            onClose={onClose}
            onConfirm={handleConfirm}
            isLoading={isLoading}
            canConfirm={!!selectedReason}
            title="Aviso importante!"
            subtitle="Esta ação é irreversível"
            warning={
                <>
                    Ao excluir <strong data-clarity-mask="true">"{songTitle}"</strong>, ela será removida
                    permanentemente da sua biblioteca e não poderá ser recuperada.
                </>
            }
            question="Por que você quer deletar?"
            reasons={DELETE_REASONS}
            reason={selectedReason}
            onReason={(value) => {
                setSelectedReason(value);
                setError(null);
            }}
            showDetails={selectedReason === "other"}
            details={additionalDetails}
            onDetails={setAdditionalDetails}
            error={error}
            confirmLabel={isLoading ? "Deletando..." : "Deletar Permanentemente"}
            footnote="Seus dados de feedback nos ajudam a melhorar."
        />
    );
}
