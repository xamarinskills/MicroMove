/**
 * SettingsPage.tsx — Premium Settings Component for MicroMove
 * 
 * Features:
 *  - DHXY-style fluid staggered page load reveal
 *  - Elecctro-style tactile micro-interactions on hover & active morph
 *  - Custom spring emoji animations for each menu item
 *  - Ambient depth glowing atmosphere behind active item
 *  - Continuous pulsing notification badge on Privacy & Data with hover bounce
 *  - Responsive padding & dark theme only (#08080a)
 */

import React, { useState } from 'react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { ChevronRight } from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SettingsMenuItem {
  id: string;
  label: string;
  emoji: string;
  hasBadge?: boolean;
  badgeText?: string;
  hoverEmojiVariants?: Variants;
}

export interface SettingsSection {
  title: string;
  items: SettingsMenuItem[];
}

export interface SettingsPageProps {
  activeItem?: string;
  onSelectTab?: (id: string) => void;
}

// ─── Menu Items Data & Unique Hover Animations ────────────────────────────────

const MENU_SECTIONS: SettingsSection[] = [
  {
    title: 'PREFERENCES',
    items: [
      {
        id: 'profile',
        label: 'Profile & Account',
        emoji: '👤',
        hoverEmojiVariants: {
          initial: { scale: 1 },
          hover: {
            scale: [1, 1.2, 1],
            transition: { duration: 0.35, ease: 'easeOut' },
          },
        },
      },
      {
        id: 'notifications',
        label: 'Notifications',
        emoji: '🔔',
        hoverEmojiVariants: {
          initial: { rotate: 0 },
          hover: {
            rotate: [0, -12, 10, 0],
            transition: { duration: 0.35, ease: 'easeOut' },
          },
        },
      },
      {
        id: 'schedule',
        label: 'Schedule & Breaks',
        emoji: '📅',
        hoverEmojiVariants: {
          initial: { y: 0 },
          hover: {
            y: [0, -4, 0],
            transition: { duration: 0.35, ease: 'easeOut' },
          },
        },
      },
      {
        id: 'exercise_prefs',
        label: 'Exercise Preferences',
        emoji: '🏋️',
        hoverEmojiVariants: {
          initial: { scale: 1, filter: 'brightness(1)' },
          hover: {
            scale: [1, 1.15, 1],
            filter: ['brightness(1)', 'brightness(1.25)', 'brightness(1)'],
            transition: { duration: 0.35, ease: 'easeOut' },
          },
        },
      },
    ],
  },
  {
    title: 'PERSONALISATION',
    items: [
      {
        id: 'appearance',
        label: 'Appearance',
        emoji: '🎨',
        hoverEmojiVariants: {
          initial: { rotate: 0 },
          hover: {
            rotate: [0, 20, 0],
            transition: { duration: 0.35, ease: 'easeOut' },
          },
        },
      },
      {
        id: 'accessibility',
        label: 'Accessibility',
        emoji: '♿',
        hoverEmojiVariants: {
          initial: { scale: 1, opacity: 1 },
          hover: {
            scale: [1, 1.1, 1],
            opacity: [1, 0.75, 1],
            transition: { duration: 0.35, ease: 'easeOut' },
          },
        },
      },
    ],
  },
  {
    title: 'SYSTEM',
    items: [
      {
        id: 'integrations',
        label: 'Integrations',
        emoji: '🔗',
        hoverEmojiVariants: {
          initial: { rotate: 0 },
          hover: {
            rotate: [0, 180, 0],
            transition: { duration: 0.35, ease: 'easeOut' },
          },
        },
      },
      {
        id: 'security',
        label: 'Security',
        emoji: '🔐',
        hoverEmojiVariants: {
          initial: { rotate: 0 },
          hover: {
            rotate: [0, -8, 8, 0],
            transition: { duration: 0.35, ease: 'easeOut' },
          },
        },
      },
      {
        id: 'privacy',
        label: 'Privacy & Data',
        emoji: '🛡️',
        hasBadge: true,
        badgeText: '!',
        hoverEmojiVariants: {
          initial: { scale: 1 },
          hover: {
            scale: [1, 1.12, 1],
            transition: { duration: 0.35, ease: 'easeOut' },
          },
        },
      },
    ],
  },
];

// ─── Inline Style Overrides & Keyframe Animations ─────────────────────────────

const INJECTED_SETTINGS_STYLES = `
@keyframes mm-ambient-drift-settings {
  0%   { background-position: 0% 50%; opacity: 0.6; }
  50%  { background-position: 100% 50%; opacity: 0.9; }
  100% { background-position: 0% 50%; opacity: 0.6; }
}

@keyframes mm-badge-pulse {
  0%, 100% { transform: scale(1); opacity: 1; }
  50%      { transform: scale(1.18); opacity: 0.7; }
}

.mm-settings-container {
  max-width: 680px;
  margin: 0 auto;
  padding: 40px 32px;
  box-sizing: border-box;
}

@media (max-width: 640px) {
  .mm-settings-container {
    padding: 24px 16px;
  }
}
`;

// ─── Component Implementation ─────────────────────────────────────────────────

export default function SettingsPage({
  activeItem: propActiveItem,
  onSelectTab,
}: SettingsPageProps) {
  // Default active tab: "profile" (Profile & Account)
  const [selectedId, setSelectedId] = useState<string>(
    propActiveItem || 'profile'
  );

  const activeTabId = propActiveItem || selectedId;

  const handleItemClick = (id: string) => {
    setSelectedId(id);
    if (onSelectTab) {
      onSelectTab(id);
    }
  };

  // Stagger container variant for section loading
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.12,
        delayChildren: 0.05,
      },
    },
  };

  // Section variant
  const sectionVariants: Variants = {
    hidden: { opacity: 0, y: 16 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        type: 'spring',
        stiffness: 120,
        damping: 22,
        staggerChildren: 0.04,
      },
    },
  };

  // Item variant
  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 12 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        type: 'spring',
        stiffness: 120,
        damping: 22,
      },
    },
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#08080a',
        color: '#ffffff',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
        width: '100%',
        position: 'relative',
        overflowX: 'hidden',
      }}
    >
      <style>{INJECTED_SETTINGS_STYLES}</style>

      <div className="mm-settings-container">
        {/* ── Breadcrumb Header ── */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '32px',
            userSelect: 'none',
          }}
        >
          <span
            style={{
              color: 'rgba(255, 255, 255, 0.4)',
              fontSize: '15px',
              fontWeight: 500,
            }}
          >
            MicroMove
          </span>
          <span
            style={{
              color: 'rgba(255, 255, 255, 0.2)',
              fontSize: '15px',
            }}
          >
            /
          </span>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              color: '#ffffff',
              fontSize: '15px',
              fontWeight: 600,
            }}
          >
            <span style={{ fontSize: '15px' }}>⚙️</span>
            <span>Settings</span>
          </div>
        </motion.div>

        {/* ── Staggered Section List ── */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {MENU_SECTIONS.map((section, sIndex) => (
            <motion.div
              key={section.title}
              variants={sectionVariants}
              style={{
                marginBottom: sIndex === MENU_SECTIONS.length - 1 ? '0' : '24px',
              }}
            >
              {/* Section Header */}
              <motion.h2
                style={{
                  fontSize: '11px',
                  letterSpacing: '0.16em',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  color: 'rgba(255, 255, 255, 0.3)',
                  margin: '36px 0 10px 0',
                  paddingLeft: '4px',
                  userSelect: 'none',
                }}
              >
                {section.title}
              </motion.h2>

              {/* Items in Section */}
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {section.items.map((item) => {
                  const isActive = activeTabId === item.id || activeTabId === item.label;

                  return (
                    <motion.div
                      key={item.id}
                      variants={itemVariants}
                      whileHover="hover"
                      initial="initial"
                      whileTap={{ scale: 0.98 }}
                      transition={{
                        type: 'spring',
                        stiffness: 400,
                        damping: 15,
                      }}
                      onClick={() => handleItemClick(item.id)}
                      style={{
                        position: 'relative',
                        height: '52px',
                        padding: '0 16px',
                        borderRadius: '12px',
                        margin: '2px 0',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        userSelect: 'none',
                      }}
                    >
                      {/* ── Ambient Depth Layer (drifting glow behind active item) ── */}
                      {isActive && (
                        <div
                          aria-hidden="true"
                          style={{
                            position: 'absolute',
                            left: '50%',
                            top: '50%',
                            transform: 'translate(-50%, -50%)',
                            width: '200px',
                            height: '200px',
                            borderRadius: '50%',
                            background:
                              'radial-gradient(circle, rgba(200,245,96,0.06) 0%, transparent 70%)',
                            filter: 'blur(40px)',
                            pointerEvents: 'none',
                            zIndex: 0,
                            animation:
                              'mm-ambient-drift-settings 20s ease-in-out infinite',
                          }}
                        />
                      )}

                      {/* ── Active Row Background Tint ── */}
                      <motion.div
                        initial={false}
                        animate={{
                          backgroundColor: isActive
                            ? 'rgba(200, 245, 96, 0.06)'
                            : 'rgba(255, 255, 255, 0)',
                        }}
                        whileHover={{
                          backgroundColor: isActive
                            ? 'rgba(200, 245, 96, 0.09)'
                            : 'rgba(255, 255, 255, 0.045)',
                        }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          borderRadius: '12px',
                          zIndex: 1,
                        }}
                      />

                      {/* ── Active Left Accent Bar (Framer Motion Morph) ── */}
                      {isActive && (
                        <motion.div
                          layoutId="activeIndicator"
                          transition={{
                            type: 'spring',
                            stiffness: 350,
                            damping: 30,
                          }}
                          style={{
                            position: 'absolute',
                            left: 0,
                            top: 0,
                            bottom: 0,
                            width: '3px',
                            backgroundColor: '#c8f560',
                            borderRadius: '0 2px 2px 0',
                            zIndex: 10,
                            boxShadow: '0 0 10px rgba(200, 245, 96, 0.4)',
                          }}
                        />
                      )}

                      {/* ── Left Content: Emoji & Label ── */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          position: 'relative',
                          zIndex: 2,
                        }}
                      >
                        <motion.span
                          variants={item.hoverEmojiVariants}
                          style={{
                            fontSize: '20px',
                            marginRight: '14px',
                            display: 'inline-block',
                            lineHeight: 1,
                            flexShrink: 0,
                          }}
                        >
                          {item.emoji}
                        </motion.span>

                        <motion.span
                          animate={{
                            color: isActive
                              ? '#c8f560'
                              : 'rgba(255, 255, 255, 0.65)',
                          }}
                          whileHover={{
                            color: isActive
                              ? '#c8f560'
                              : 'rgba(255, 255, 255, 0.95)',
                          }}
                          transition={{ duration: 0.18 }}
                          style={{
                            fontSize: '15px',
                            fontWeight: 500,
                            letterSpacing: '-0.01em',
                          }}
                        >
                          {item.label}
                        </motion.span>
                      </div>

                      {/* ── Right Content: Badge & Chevron ── */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          position: 'relative',
                          zIndex: 2,
                        }}
                      >
                        {/* Notification Badge */}
                        {item.hasBadge && (
                          <motion.div
                            variants={{
                              initial: { y: 0 },
                              hover: {
                                y: [0, -4, 0],
                                transition: { duration: 0.35, ease: 'easeOut' },
                              },
                            }}
                            style={{
                              width: '16px',
                              height: '16px',
                              borderRadius: '50%',
                              backgroundColor: '#ef4444',
                              color: '#ffffff',
                              fontSize: '10px',
                              fontWeight: 700,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              boxShadow: '0 0 8px rgba(239, 68, 68, 0.5)',
                              animation: 'mm-badge-pulse 2.5s ease-in-out infinite',
                            }}
                          >
                            {item.badgeText || '!'}
                          </motion.div>
                        )}

                        {/* Right Chevron (›) */}
                        <motion.div
                          variants={{
                            initial: { opacity: isActive ? 1 : 0, x: isActive ? 0 : 6 },
                            hover: { opacity: 1, x: 0 },
                          }}
                          transition={{
                            type: 'spring',
                            stiffness: 400,
                            damping: 25,
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: isActive
                              ? 'rgba(200, 245, 96, 0.5)'
                              : 'rgba(255, 255, 255, 0.2)',
                            pointerEvents: 'none',
                          }}
                        >
                          <ChevronRight size={14} />
                        </motion.div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}
