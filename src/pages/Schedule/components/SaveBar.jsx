import React from 'react';

export default function SaveBar({ isDirty, onSave, onDiscard }) {
  return (
    <div className={`save-bar ${isDirty ? 'visible' : ''}`}>
      <div className="save-bar-info">
        <div className="save-bar-dot"></div>
        Unsaved changes
      </div>
      <div className="save-bar-actions">
        <button className="sch-btn" onClick={onDiscard}>Discard</button>
        <button className="sch-btn primary" onClick={onSave}>✓ Save Changes</button>
      </div>
    </div>
  );
}
