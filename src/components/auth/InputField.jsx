// src/components/auth/InputField.jsx
import React, { useState } from 'react';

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
  const isPassword = type === 'password';
  const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className={`field ${error ? 'error' : ''}`}>
      <label className="field-label" htmlFor={id}>
        {label}
        {extraLabelText && extraLabelText // can be a Link or span
        }
      </label>
      <div className="input-wrap">
        <input
          id={id}
          type={inputType}
          className={isPassword ? 'has-icon' : ''}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            className="input-icon"
            onClick={() => setShowPassword(!showPassword)}
            tabIndex="-1"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? '👁‍🗨' : '👁'}
          </button>
        )}
      </div>
      {error && <div className="field-error">{error}</div>}
    </div>
  );
}
