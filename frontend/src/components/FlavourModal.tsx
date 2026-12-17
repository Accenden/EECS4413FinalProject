import { useEffect, useId, useRef, useState } from 'react'
import type { Product } from '../types'
import type { Filters } from '../utils/catalog'
import { filterProducts } from '../utils/catalog'
import { availableFlavours } from '../utils/flavours'
import { FlavourIcon } from './FlavourIcon'
interface Props {
  products: Product[]
  filters: Filters
  sort: string
  onApply: (flavours: string[]) => void
  onClose: () => void
}
export function FlavourModal({
  products,
  filters,
  sort,
  onApply,
  onClose,
}: Props) {
  const [draft, setDraft] = useState([...filters.flavours])
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descriptionId = useId()
  const pending = { ...filters, flavours: draft }
  const count = filterProducts(products, pending, sort).length
  useEffect(() => {
    const element = dialog.current
    const trigger =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    element?.showModal()
    return () => {
      element?.close()
      document.body.style.overflow = overflow
      if (trigger?.isConnected) trigger.focus()
    }
  }, [])
  function toggle(flavour: string) {
    setDraft((previous) =>
      previous.includes(flavour)
        ? previous.filter((f) => f !== flavour)
        : [...previous, flavour],
    )
  }
  return (
    <dialog
      ref={dialog}
      className="flavour-modal"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onKeyDown={(event) => {
        if (event.key !== 'Tab') return
        const elements = [
          ...event.currentTarget.querySelectorAll<HTMLElement>(
            'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), [tabindex="0"]',
          ),
        ].filter((element) => element.getClientRects().length > 0)
        const first = elements[0]
        const last = elements.at(-1)
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last?.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first?.focus()
        }
      }}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="flavour-modal-content">
        <div className="modal-heading">
          <h2 id={titleId}>Shop by flavour</h2>
          <button
            type="button"
            className="modal-close"
            aria-label="Close flavour selector"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <p id={descriptionId}>Choose one or more flavours.</p>
        <div className="flavour-grid">
          {availableFlavours(products).map((flavour) => (
            <button
              type="button"
              className="flavour-option"
              aria-label={flavour}
              key={flavour}
              aria-pressed={draft.includes(flavour)}
              onClick={() => toggle(flavour)}
            >
              <FlavourIcon flavour={flavour} />
              <span>{flavour}</span>
              {draft.includes(flavour) && (
                <span className="flavour-check" aria-hidden="true">
                  ✓
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="modal-footer">
          <p role="status">
            {count} matching {count === 1 ? 'product' : 'products'}
          </p>
          {count === 0 && (
            <p>
              No products match these choices. Try another flavour or adjust
              your filters.
            </p>
          )}
          <div className="modal-actions">
            <button
              type="button"
              onClick={() => setDraft([])}
            >
              Clear selection
            </button>
            <button
              type="button"
              className="primary"
              onClick={() => onApply(draft)}
            >
              Show products ({count})
            </button>
          </div>
        </div>
      </div>
    </dialog>
  )
}
