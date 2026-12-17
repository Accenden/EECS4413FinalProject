import { useId } from 'react'
interface Props {
  value: number
  max: number
  disabled?: boolean
  onChange: (value: number) => void
  label?: string
}
export function QuantitySelector({
  value,
  max,
  disabled = false,
  onChange,
  label = 'Quantity',
}: Props) {
  const id = useId()
  return (
    <div className="quantity" role="group" aria-labelledby={id}>
      <span id={id} className="sr-only">
        {label}
      </span>
      <button
        type="button"
        aria-label={`Decrease ${label.toLowerCase()}`}
        disabled={disabled || value <= 1}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <output aria-live="polite">{value}</output>
      <button
        type="button"
        aria-label={`Increase ${label.toLowerCase()}`}
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  )
}
