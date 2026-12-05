import { Link } from 'react-router-dom'
import { useI18n } from '../i18n/useI18n'

/** Catch-all for unknown routes (bad deep links, old bookmarks). */
export default function NotFoundPage() {
  const { messages } = useI18n()

  return (
    <div className="legal-page">
      <h1>{messages.app.notFoundTitle}</h1>
      <p className="legal-lede">{messages.app.notFoundBody}</p>
      <p>
        <Link to="/">{messages.app.backHomeShort}</Link>
      </p>
    </div>
  )
}
