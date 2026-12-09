import { forwardRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

/** Label + input + error message, styled like the Figma forms. Works with react-hook-form's register(). */
export const Input = forwardRef(function Input({ label, error, className = '', ...props }, ref) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="label">{label}</span>}
      <input ref={ref} className="input" {...props} />
      {error && <span className="mt-1 block text-xs text-red-400">{error.message}</span>}
    </label>
  )
})

export const PasswordInput = forwardRef(function PasswordInput({ label, error, className = '', ...props }, ref) {
  const [show, setShow] = useState(false)
  return (
    <label className={`block ${className}`}>
      {label && <span className="label">{label}</span>}
      <span className="relative block">
        <input ref={ref} type={show ? 'text' : 'password'} className="input pr-10" {...props} />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}
          className="absolute inset-y-0 right-2 flex items-center text-orange">
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </span>
      {error && <span className="mt-1 block text-xs text-red-400">{error.message}</span>}
    </label>
  )
})

export const Select = forwardRef(function Select({ label, error, options = [], placeholder, className = '', ...props }, ref) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="label">{label}</span>}
      <select ref={ref} className="input" {...props}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      {error && <span className="mt-1 block text-xs text-red-400">{error.message}</span>}
    </label>
  )
})

export const Textarea = forwardRef(function Textarea({ label, error, className = '', ...props }, ref) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="label">{label}</span>}
      <textarea ref={ref} rows={3} className="input" {...props} />
      {error && <span className="mt-1 block text-xs text-red-400">{error.message}</span>}
    </label>
  )
})
