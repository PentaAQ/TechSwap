import { useState } from "react";
import { Star } from "lucide-react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";

export interface ReviewFormData {
  rating: number;
  performanceScore: number;
  accuracyScore: number;
  comment: string;
}

interface Props {
  open: boolean;
  productTitle: string;
  onClose: () => void;
  onSubmit: (data: ReviewFormData) => void;
}

export function ReviewFormModal({ open, productTitle, onClose, onSubmit }: Props) {
  const [rating, setRating] = useState(5);
  const [performanceScore, setPerformanceScore] = useState(5);
  const [accuracyScore, setAccuracyScore] = useState(5);
  const [comment, setComment] = useState("");

  return (
    <Modal open={open} onClose={onClose} title="Dejar reseña técnica">
      <p className="mb-4 text-sm text-zinc-400">Evalúa {productTitle}</p>
      <ScorePicker label="Calificación" value={rating} onChange={setRating} />
      <ScorePicker label="Rendimiento" value={performanceScore} onChange={setPerformanceScore} />
      <ScorePicker label="Precisión" value={accuracyScore} onChange={setAccuracyScore} />
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={3}
        placeholder="Comentario técnico..."
        className="mt-3 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
      />
      <div className="mt-4 flex gap-2">
        <Button variant="outline" fullWidth onClick={onClose}>
          Cancelar
        </Button>
        <Button
          fullWidth
          disabled={comment.trim().length < 5}
          onClick={() => {
            onSubmit({ rating, performanceScore, accuracyScore, comment: comment.trim() });
            setComment("");
            onClose();
          }}
        >
          Publicar reseña
        </Button>
      </div>
    </Modal>
  );
}

function ScorePicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="mt-2">
      <p className="text-xs text-zinc-400">{label}</p>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" onClick={() => onChange(n)}>
            <Star
              size={16}
              className={n <= value ? "fill-emerald-400 text-emerald-400" : "text-zinc-700"}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
