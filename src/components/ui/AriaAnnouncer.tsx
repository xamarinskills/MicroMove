import React, { useState, useEffect } from 'react';

export default function AriaAnnouncer() {
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    const handleAnnounce = (e: CustomEvent<{ message: string }>) => {
      if (e.detail && e.detail.message) {
        setAnnouncement(e.detail.message);
        // Clear announcement after 3 seconds so subsequent identical messages trigger re-announce
        setTimeout(() => setAnnouncement(''), 3000);
      }
    };

    window.addEventListener('microMoveAnnounce' as any, handleAnnounce);
    return () => {
      window.removeEventListener('microMoveAnnounce' as any, handleAnnounce);
    };
  }, []);

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      style={{
        position: 'absolute',
        width: '1px',
        height: '1px',
        padding: '0',
        margin: '-1px',
        overflow: 'hidden',
        clip: 'rect(0, 0, 0, 0)',
        whiteSpace: 'nowrap',
        border: '0',
      }}
    >
      {announcement}
    </div>
  );
}

export function announceToScreenReader(message: string) {
  if (typeof window === 'undefined') return;
  const event = new CustomEvent('microMoveAnnounce', { detail: { message } });
  window.dispatchEvent(event);
}
