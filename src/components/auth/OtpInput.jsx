// src/components/auth/OtpInput.jsx
import React, { useRef } from 'react';

export default function OtpInput({ length = 6, value, onChange, errorState }) {
  const inputsRef = useRef([]);

  const handleChange = (e, index) => {
    let newChar = e.target.value.slice(-1); // get the last typed char
    if (/[^0-9]/.test(newChar)) return; // only numbers
    
    let newValArray = value.split('');
    newValArray[index] = newChar;
    const newVal = newValArray.join('');
    onChange(newVal);

    if (newChar && index < length - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (e, index) => {
    if (e.key === 'Backspace') {
      let newValArray = value.split('');
      if (newValArray[index]) {
        // Clear current index
        newValArray[index] = '';
        onChange(newValArray.join(''));
      } else if (index > 0) {
        // if already empty, move to previous and clear
        newValArray[index - 1] = '';
        onChange(newValArray.join(''));
        inputsRef.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text/plain').replace(/[^0-9]/g, '').slice(0, length);
    if (pasteData) {
      onChange(pasteData);
      const nextIndex = Math.min(pasteData.length, length - 1);
      inputsRef.current[nextIndex]?.focus();
    }
  };

  return (
    <div className="otp-grid">
      {Array.from({ length }).map((_, i) => (
        <input
          key={i}
          ref={el => inputsRef.current[i] = el}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          className={`otp-box ${value[i] ? 'filled' : ''} ${errorState ? 'error-state' : ''}`}
          value={value[i] || ''}
          onChange={(e) => handleChange(e, i)}
          onKeyDown={(e) => handleKeyDown(e, i)}
          onPaste={handlePaste}
          autoFocus={i === 0}
          aria-label={`Verification code digit ${i + 1}`}
        />
      ))}
    </div>
  );
}
