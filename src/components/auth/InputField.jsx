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
          <button
            type="button"
            className={`input-icon ${showPassword ? 'rotated' : ''}`}
            onClick={() => setShowPassword(!showPassword)}
            tabIndex="-1"
            aria-label={showPassword ? "Hide password" : "Show password"}
            style={{ transformOrigin: 'center' }}
          >
            {showPassword ? '👁‍🗨' : '👁'}
          </button>
        )}
      </div>
      {error && <div className="field-error">{error}</div>}
    </div>
  );
}
