import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './SaveActionDock.css';

export interface SaveActionDockProps {
  /** Whether there are unsaved changes (controls dock visibility) */
  isDirty: boolean;
  /** Whether a save mutation/request is currently in progress */
  isSaving?: boolean;
  /** Callback fired when user clicks Save */
  onSave: () => void;
  /** Callback fired when user clicks Discard/Cancel */
  onDiscard?: () => void;
  /** Custom label for indicator dot (defaults to 'UNSAVED CHANGES') */
  label?: string;
  /** Custom text for save button (defaults to 'Save Changes') */
  saveLabel?: string;
  /** Custom text for saving state (defaults to 'Saving...') */
  savingLabel?: string;
  /** Custom text for discard button (defaults to 'Discard') */
  discardLabel?: string;
  /** Optional extra action buttons to render in dock */
  extraActions?: React.ReactNode;
  /** Optional CSS class name override */
  className?: string;
}

export function SaveActionDock({
  isDirty,
  isSaving = false,
  onSave,
  onDiscard,
  label = 'UNSAVED CHANGES',
  saveLabel = 'Save Changes',
  savingLabel = 'Saving...',
  discardLabel = 'Discard',
  extraActions,
  className = '',
}: SaveActionDockProps) {
  const dockRef = useRef<HTMLDivElement>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHoveredSave, setIsHoveredSave] = useState(false);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dockRef.current) return;
    const rect = dockRef.current.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  return (
    <AnimatePresence>
      {isDirty && (
        <motion.div
          ref={dockRef}
          className={`action-dock-wrapper ${className}`.trim()}
          initial={{ opacity: 0, y: 50, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 350, damping: 26 }}
          onMouseMove={handleMouseMove}
          style={{
            '--mouse-x': `${mousePos.x}px`,
            '--mouse-y': `${mousePos.y}px`,
          } as React.CSSProperties}
        >
          {/* Ambient lighting effects */}
          <div className="action-dock-ambient-glow" />

          <div className="action-dock-content">
            {/* Unsaved indicator */}
            <div className="action-dock-indicator">
              <div className="indicator-status-dot-wrap">
                <motion.span
                  className="indicator-status-dot"
                  animate={{
                    scale: [1, 1.25, 1],
                    boxShadow: [
                      '0 0 8px rgba(200, 241, 53, 0.4)',
                      '0 0 16px rgba(200, 241, 53, 0.8)',
                      '0 0 8px rgba(200, 241, 53, 0.4)',
                    ],
                  }}
                  transition={{
                    duration: 3,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
                <span className="indicator-particle p1" />
                <span className="indicator-particle p2" />
              </div>
              <span className="indicator-text">{label}</span>
            </div>

            {/* Action buttons */}
            <div className="action-dock-buttons">
              {extraActions}

              {onDiscard && (
                <motion.button
                  type="button"
                  className="action-dock-btn discard"
                  onClick={onDiscard}
                  whileHover={{ y: -1, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 25 }}
                >
                  <span className="btn-glow-border" />
                  {discardLabel}
                </motion.button>
              )}

              <motion.button
                type="button"
                className="action-dock-btn save"
                onClick={onSave}
                disabled={isSaving}
                onMouseEnter={() => setIsHoveredSave(true)}
                onMouseLeave={() => setIsHoveredSave(false)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              >
                <span className="btn-glow-border" />
                <span className="btn-light-sweep" />

                {isHoveredSave && (
                  <span className="btn-particles">
                    <span className="bp bp1" />
                    <span className="bp bp2" />
                    <span className="bp bp3" />
                  </span>
                )}

                {isSaving ? savingLabel : saveLabel}
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
