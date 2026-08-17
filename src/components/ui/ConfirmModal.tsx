/**
 * ConfirmModal — lightweight in-app confirmation dialog.
 * Replaces window.confirm() for premium dark-theme contexts.
 */

import React from 'react'

interface ConfirmModalProps {
  /** Title shown in bold at the top */
  title: string
  /** Body copy explaining the action */
  message: string
  /** Label for the confirm/affirmative button */
  confirmLabel?: string
  /** Label for the cancel button */
  cancelLabel?: string
  /** Called when user confirms */
  onConfirm: () => void
  /** Called when user cancels or dismisses */
  onCancel: () => void
  /** Backdrop click closes (default: true) */
  closeOnBackdrop?: boolean
  'data-testid'?: string
}

export function ConfirmModal({
  title,
  message,
  confirmLabel = 'Yes, Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  closeOnBackdrop = true,
  'data-testid': testId = 'confirm-modal',
}: ConfirmModalProps) {
  // Trap keyboard: Escape cancels, Enter confirms
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
      if (e.key === 'Enter') onConfirm()
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onConfirm, onCancel])

  return (
    <div
      className="ep-modal-backdrop ep-confirm-backdrop"
      onClick={closeOnBackdrop ? onCancel : undefined}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      data-testid={testId}
    >
      <div
        className="ep-modal-card ep-confirm-card"
        onClick={e => e.stopPropagation()}
      >
        <div className="ep-confirm-icon" aria-hidden="true">⚙️</div>
        <h3 id="confirm-modal-title" className="ep-modal-title">
          {title}
        </h3>
        <p className="ep-modal-question">{message}</p>

        <div className="ep-modal-actions">
          <button
            className="ep-btn ep-btn-primary"
            onClick={onConfirm}
            data-testid="confirm-modal-yes-btn"
            autoFocus
          >
            {confirmLabel}
          </button>
          <button
            className="ep-btn-text-skip"
            onClick={onCancel}
            data-testid="confirm-modal-no-btn"
          >
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
