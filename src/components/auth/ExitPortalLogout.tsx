/**
 * ExitPortalLogout.tsx — MicroMove Cinematic Logout / Exit Portal UX
 *
 * Renders via React Portal (document.body) to guarantee zero clipping from sidebar
 * overflow boundaries. Provides magnetic hover, accessible popover confirmation,
 * dynamic accent-color portal animation sequence, and real Supabase sign-out.
 */

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useAuth } from '../../hooks/useAuth';

interface ExitPortalLogoutProps {
  isSidebarCollapsed?: boolean;
}

export default function ExitPortalLogout({ isSidebarCollapsed = false }: ExitPortalLogoutProps) {
  const { signOut } = useAuth();
  const prefersReducedMotion = useReducedMotion();

  // Dialog & Animation States
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const [exitPhase, setExitPhase] = useState<'idle' | 'lock' | 'portal' | 'exiting' | 'close'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Position state for portal popover placement
  const [popoverPos, setPopoverPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmBtnRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Calculate popover placement anchored near the profile card trigger button
  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();

    if (isSidebarCollapsed) {
      // Anchored to the right of collapsed sidebar icon
      setPopoverPos({
        top: Math.max(12, Math.min(window.innerHeight - 220, rect.top - 50)),
        left: rect.right + 12,
      });
    } else {
      // Expanded sidebar: anchor the popover directly above the profile card
      // Aligns left edge at ~14-16px so the 248px box fits inside the 280px sidebar width
      const targetLeft = Math.max(14, rect.left - 192);
      const targetTop = Math.max(14, rect.top - 190);
      setPopoverPos({
        top: targetTop,
        left: targetLeft,
      });
    }
  };

  // Lock position on show and focus confirmation button
  useEffect(() => {
    if (!showConfirmation) return;

    updatePosition();
    const timer = setTimeout(() => confirmBtnRef.current?.focus(), 40);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isExiting) {
        setShowConfirmation(false);
      }
    };

    const handleResize = () => {
      updatePosition();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [showConfirmation, isExiting, isSidebarCollapsed]);

  // Click outside to close confirmation (if not currently exiting)
  useEffect(() => {
    if (!showConfirmation || isExiting) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setShowConfirmation(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showConfirmation, isExiting]);

  // ─── Initiate Cinematic Logout Sequence ──────────────────────────────────────
  const handleConfirmLogout = async () => {
    setErrorMsg(null);

    // If user prefers reduced motion, skip multi-stage portal sequence
    if (prefersReducedMotion) {
      setIsExiting(true);
      try {
        await signOut();
      } catch (err) {
        setIsExiting(false);
        setErrorMsg("Couldn't sign you out. Please try again.");
      }
      return;
    }

    // Start 4-phase cinematic sequence (Total target duration: ~750ms)
    setIsExiting(true);
    setExitPhase('lock'); // Phase 1: Magnetic lock (120ms)

    setTimeout(() => {
      setExitPhase('portal'); // Phase 2: Exit portal expansion (300ms)
    }, 120);

    setTimeout(() => {
      setExitPhase('exiting'); // Phase 3: "Exiting workspace..." label (200ms)
    }, 420);

    setTimeout(() => {
      setExitPhase('close'); // Phase 4: Portal contract & Real signOut (150ms)
    }, 620);

    setTimeout(async () => {
      try {
        await signOut();
      } catch (err) {
        setIsExiting(false);
        setExitPhase('idle');
        setErrorMsg("Couldn't sign you out. Please try again.");
      }
    }, 770);
  };

  return (
    <>
      {/* ─── 1. Subdued Profile Card Logout Button / Icon ───────────────────── */}
      <motion.button
        ref={triggerRef}
        onClick={(e) => {
          e.stopPropagation();
          if (!isExiting) {
            setErrorMsg(null);
            setShowConfirmation(prev => {
              const next = !prev;
              if (next) updatePosition();
              return next;
            });
          }
        }}
        whileHover={prefersReducedMotion ? {} : { scale: 1.1, x: 2 }}
        whileTap={prefersReducedMotion ? {} : { scale: 0.94 }}
        transition={{ duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
        aria-label="Log out of MicroMove"
        aria-haspopup="dialog"
        aria-expanded={showConfirmation}
        className="mm-logout-trigger-btn"
        title="Log out of MicroMove"
        style={{
          background: showConfirmation ? 'rgba(var(--accent-rgb, 200, 241, 53), 0.15)' : 'transparent',
          border: '1px solid',
          borderColor: showConfirmation ? 'rgba(var(--accent-rgb, 200, 241, 53), 0.35)' : 'transparent',
          borderRadius: '10px',
          padding: '6px',
          cursor: 'pointer',
          color: showConfirmation ? 'var(--accent)' : 'var(--muted, rgba(255,255,255,0.45))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          outline: 'none',
          transition: 'all 0.2s ease',
          boxShadow: showConfirmation ? '0 0 12px rgba(var(--accent-rgb, 200, 241, 53), 0.2)' : 'none',
          marginLeft: 'auto',
          flexShrink: 0,
        }}
      >
        {/* Door / Exit Icon with subtle magnetic hover */}
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ transition: 'transform 0.2s ease, stroke 0.2s ease' }}
        >
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      </motion.button>

      {/* ─── 2. Confirmation Popover Rendered via React Portal directly into body ─── */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {showConfirmation && (
            <motion.div
              ref={popoverRef}
              role="dialog"
              aria-modal="true"
              aria-label="Confirm Exit Workspace"
              initial={{ opacity: 0, y: 8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.95 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              style={{
                position: 'fixed',
                top: `${popoverPos.top}px`,
                left: `${popoverPos.left}px`,
                width: '248px',
                padding: '16px',
                borderRadius: '16px',
                background: 'var(--card, #121218)',
                backdropFilter: 'blur(24px) saturate(180%)',
                WebkitBackdropFilter: 'blur(24px) saturate(180%)',
                border: '1px solid var(--border, rgba(255, 255, 255, 0.12))',
                boxShadow: '0 20px 48px rgba(0, 0, 0, 0.3), 0 0 24px rgba(var(--accent-rgb, 200, 241, 53), 0.15)',
                zIndex: 99999,
                overflow: 'hidden',
                color: 'var(--text, #ffffff)',
              }}
              className="mm-exit-portal-popover"
            >
              {/* Ambient Accent Glow inside popover */}
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: '-40px',
                  right: '-40px',
                  width: '100px',
                  height: '100px',
                  borderRadius: '50%',
                  background: 'radial-gradient(circle, rgba(var(--accent-rgb, 200, 241, 53), 0.2) 0%, transparent 70%)',
                  pointerEvents: 'none',
                }}
              />

              {!isExiting ? (
                /* ── NORMAL CONFIRMATION UI ── */
                <div>
                  {/* Header Eyebrow */}
                  <div
                    style={{
                      fontSize: '10px',
                      fontWeight: 700,
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                      color: 'var(--accent)',
                      marginBottom: '4px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <span style={{ fontSize: '10px' }}>✦</span> EXIT WORKSPACE
                  </div>

                  {/* Title */}
                  <div
                    style={{
                      fontSize: '14px',
                      fontWeight: 600,
                      color: 'var(--text, #ffffff)',
                      lineHeight: 1.3,
                      marginBottom: '4px',
                    }}
                  >
                    Ready to leave MicroMove?
                  </div>

                  {/* Subtitle */}
                  <div
                    style={{
                      fontSize: '12px',
                      color: 'var(--muted, rgba(255,255,255,0.6))',
                      lineHeight: 1.4,
                      marginBottom: '14px',
                    }}
                  >
                    Your progress is safely synced.
                  </div>

                  {/* Error message if previous attempt failed */}
                  {errorMsg && (
                    <div
                      style={{
                        fontSize: '11px',
                        color: '#ef4444',
                        background: 'rgba(239, 68, 68, 0.1)',
                        border: '1px solid rgba(239, 68, 68, 0.25)',
                        borderRadius: '8px',
                        padding: '6px 8px',
                        marginBottom: '12px',
                      }}
                    >
                      {errorMsg}
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    {/* Stay Button */}
                    <button
                      onClick={() => setShowConfirmation(false)}
                      style={{
                        flex: 1,
                        padding: '8px 12px',
                        borderRadius: '10px',
                        background: 'var(--card2, rgba(120, 120, 128, 0.12))',
                        border: '1px solid var(--border, rgba(120, 120, 128, 0.2))',
                        color: 'var(--text, #ffffff)',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        outline: 'none',
                      }}
                      className="mm-stay-btn"
                    >
                      Stay
                    </button>

                    {/* Log out CTA Button */}
                    <motion.button
                      ref={confirmBtnRef}
                      onClick={handleConfirmLogout}
                      whileHover={prefersReducedMotion ? {} : { scale: 1.02, y: -1 }}
                      whileTap={prefersReducedMotion ? {} : { scale: 0.97 }}
                      style={{
                        flex: 1.2,
                        padding: '8px 12px',
                        borderRadius: '10px',
                        background: 'var(--accent)',
                        border: 'none',
                        color: 'var(--accent-contrast, #ffffff)',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '5px',
                        boxShadow: '0 4px 14px rgba(var(--accent-rgb, 200, 241, 53), 0.35)',
                        outline: 'none',
                      }}
                      className="mm-logout-confirm-btn"
                    >
                      <span>Log out</span>
                      <motion.span
                        animate={prefersReducedMotion ? {} : { x: [0, 3, 0] }}
                        transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
                        style={{ display: 'inline-block' }}
                      >
                        →
                      </motion.span>
                    </motion.button>
                  </div>
                </div>
              ) : (
                /* ── CINEMATIC EXIT PORTAL ANIMATION SEQUENCE ── */
                <div
                  style={{
                    padding: '12px 0',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    minHeight: '100px',
                  }}
                >
                  {/* Glowing Portal Ring */}
                  <motion.div
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{
                      scale: exitPhase === 'close' ? 0.3 : exitPhase === 'portal' || exitPhase === 'exiting' ? 1.15 : 1,
                      opacity: exitPhase === 'close' ? 0 : 1,
                      boxShadow: exitPhase === 'portal'
                        ? '0 0 24px var(--accent), inset 0 0 14px var(--accent)'
                        : '0 0 12px rgba(var(--accent-rgb, 200, 241, 53), 0.5)',
                    }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '50%',
                      border: '2px solid var(--accent)',
                      background: 'radial-gradient(circle, rgba(var(--accent-rgb, 200, 241, 53), 0.25) 0%, transparent 70%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: '10px',
                      position: 'relative',
                    }}
                  >
                    {/* Outward Directional Arrow */}
                    <motion.svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      animate={{ x: exitPhase === 'exiting' ? 6 : 0, opacity: exitPhase === 'close' ? 0 : 1 }}
                      transition={{ duration: 0.2 }}
                    >
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </motion.svg>
                  </motion.div>

                  {/* Status Microcopy */}
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{
                      fontSize: '13px',
                      fontWeight: 600,
                      color: 'var(--text, #ffffff)',
                      letterSpacing: '-0.01em',
                    }}
                  >
                    Exiting workspace...
                  </motion.div>
                  <div
                    style={{
                      fontSize: '11px',
                      color: 'var(--muted, rgba(255,255,255,0.45))',
                      marginTop: '2px',
                    }}
                  >
                    See you next break ✦
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
