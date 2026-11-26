import { useEffect } from 'react';
import '../styles/requests.css';

// Libellés et pastilles communs aux demandes (client & admin).
const STATUS = {
  en_attente: { label: 'En attente', cls: 'warn' },
  approuvee: { label: 'Approuvée', cls: 'ok' },
  refusee: { label: 'Refusée', cls: 'bad' },
  executee: { label: 'Exécuté', cls: 'ok' },
};

export function statusLabel(status, kind) {
  if (kind === 'transfer' && status === 'en_attente') return 'En attente de validation';
  if (kind === 'transfer' && status === 'refusee') return 'Refusé';
  return STATUS[status]?.label || status;
}

export function StatusPill({ status, kind }) {
  return (
    <span className={`pill ${STATUS[status]?.cls || 'neutral'}`}>{statusLabel(status, kind)}</span>
  );
}

export const CARD_ACTION_LABEL = {
  block: 'Blocage de carte',
  unblock: 'Déblocage de carte',
};

export const formatDateTime = (iso) => (iso ? new Date(iso).toLocaleString('fr-FR') : '—');

export const formatTnd = (v) =>
  `${Number(v || 0).toLocaleString('fr-TN', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} TND`;

/** Fenêtre de confirmation (Échap ou clic extérieur pour fermer). */
export function Modal({ title, children, onClose, footer }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="rq-backdrop" role="presentation" onClick={onClose}>
      <div
        className="rq-modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="rq-modal-head">
          <h3>{title}</h3>
          <button type="button" className="rq-modal-x" onClick={onClose} aria-label="Fermer">
            ✕
          </button>
        </div>
        <div className="rq-modal-body">{children}</div>
        {footer && <div className="rq-modal-foot">{footer}</div>}
      </div>
    </div>
  );
}
