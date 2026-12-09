// Reusable rules for react-hook-form's register(name, rules)
export const required = (label) => ({ required: `${label} is required` })

export const emailRules = {
  required: 'Email is required',
  pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' },
}

// Philippine mobile: 09XXXXXXXXX or +639XXXXXXXXX
export const phoneRules = {
  required: 'Contact number is required',
  pattern: { value: /^(09|\+639)\d{9}$/, message: 'Use 09XXXXXXXXX or +639XXXXXXXXX' },
}

export const passwordRules = {
  required: 'Password is required',
  minLength: { value: 8, message: 'Password must be at least 8 characters' },
}

export const positiveNumber = (label) => ({
  required: `${label} is required`,
  valueAsNumber: true,
  min: { value: 1, message: `${label} must be greater than 0` },
})
