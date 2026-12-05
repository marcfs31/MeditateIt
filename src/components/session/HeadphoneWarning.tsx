import { useI18n } from '../../i18n/useI18n'
import { useModalDialogFocus } from './useModalDialogFocus'

interface HeadphoneWarningProps {
  open: boolean
  onConfirm: () => void
  onCancel: () => void
  /**
   * Optional — play now with binaural beats swapped for isochronic pulses
   * (speaker-safe). Shown when the dialog gates a Play press.
   */
  onUseSpeakers?: () => void
}

export function HeadphoneWarning({
  open,
  onConfirm,
  onCancel,
  onUseSpeakers,
}: HeadphoneWarningProps) {
  const { messages } = useI18n()
  const panelRef = useModalDialogFocus(open, onCancel, {
    initialFocus: 'primary',
  })

  if (!open) return null

  return (
    <div
      className="headphone-backdrop"
      role="presentation"
      onClick={onCancel}
    >
      <div
        ref={panelRef}
        className="headphone-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="headphone-title"
        aria-describedby="headphone-body"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="headphone-title">{messages.dialogs.headphonesTitle}</h2>
        <div id="headphone-body" className="headphone-body">
          <p>{messages.dialogs.headphonesBody}</p>
        </div>
        <div className="headphone-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            {messages.dialogs.cancel}
          </button>
          {onUseSpeakers && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onUseSpeakers}
            >
              {messages.dialogs.headphonesUseSpeakers}
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={onConfirm}>
            {messages.dialogs.headphonesConfirm}
          </button>
        </div>
      </div>
    </div>
  )
}
