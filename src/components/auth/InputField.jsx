// src/components/auth/InputField.jsx
import React, { useState, useEffect } from 'react';

/**
 * @param {Object} props
 * @param {React.ReactNode} props.label
 * @param {string} props.id
 * @param {string} [props.type="text"]
 * @param {React.ReactNode} [props.error]
 * @param {string} [props.name]
 * @param {(e: any) => void} [props.onChange]
 * @param {any} [props.value]
 * @param {boolean} [props.required]
 * @param {boolean} [props.autoFocus]
 * @param {string} [props.placeholder]
 * @param {React.ReactNode} [props.extraLabelText]
 */
export default function InputField({ 
  label, 
  id, 
  type = 'text', 
  error, 
  extraLabelText, 
  ...props 
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [localHasValue, setLocalHasValue] = useState(!!props.defaultValue);
  const [shouldShake, setShouldShake] = useState(false);

  const isPassword = type === 'password';
  const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

  // Handle shake animation trigger on error change asynchronously to avoid synchronous setState warning
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setShouldShake(true);
      }, 0);
      const resetTimer = setTimeout(() => {
        setShouldShake(false);
      }, 400);
      return () => {
        clearTimeout(timer);
        clearTimeout(resetTimer);
      };
    }
  }, [error]);

  const handleFocus = (e) => {
    setIsFocused(true);
    if (props.onFocus) props.onFocus(e);
  };

  const handleBlur = (e) => {
    setIsFocused(false);
    if (props.onBlur) props.onBlur(e);
  };

  const handleChange = (e) => {
    setLocalHasValue(e.target.value !== '');
    if (props.onChange) props.onChange(e);
  };

  // If controlled, use props.value; otherwise use local state
  const hasValue = props.value !== undefined ? props.value !== '' : localHasValue;

  return (
    <div className={`field floating ${error ? 'error' : ''} ${isFocused ? 'focused' : ''} ${hasValue ? 'has-value' : ''} ${shouldShake ? 'shake' : ''}`}>
      <label className="field-label" htmlFor={id}>
        <span className="label-text">{label}</span>
        {extraLabelText && <span className="extra-label-text">{extraLabelText}</span>}
      </label>
      <div className="input-wrap">
        <input
          id={id}
          type={inputType}
          className={isPassword ? 'has-icon' : ''}
          {...props}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder="" // Cleared placeholder so it doesn't conflict with floating label
        />
        {isPassword && (
          /* issue 11: replaced emoji eye with flat SVG line-art to match the
             rest of the page's vector icon language */
          <button
            type="button"
            className="input-icon"
            onClick={() => setShowPassword(!showPassword)}
            tabIndex="-1"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            style={{ transformOrigin: 'center center' }}
          >
            {showPassword ? (
              /* eye-off: eye with a diagonal slash */
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </svg>
            ) : (
              /* eye-open */
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        )}
      </div>
      {error && <div className="field-error">{error}</div>}
    </div>
  );
}
