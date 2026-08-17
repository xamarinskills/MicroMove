import React, { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

interface StreakTimelineProps {
  currentStreak: number;
  longestStreak: number;
  bestMonthName: string;
}

export default function StreakTimeline({
  currentStreak,
  longestStreak,
  bestMonthName
}: StreakTimelineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true });

  // Generate last 7 days of timeline
  const generateTimelineDays = () => {
    const days = [];
    const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const isToday = i === 0;

      // Node is active if it lies within the current streak count
      // For instance, if currentStreak is 3, the last 3 days (i = 0, 1, 2) are active
      const isActive = i < currentStreak;

      days.push({
        dayInit: weekdays[d.getDay()],
        dateStr: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        isActive,
        isToday
      });
    }

    return days;
  };

  const days = generateTimelineDays();

  // Stagger animation configurations
  const textContainer = {
    hidden: { opacity: 1 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.02
      }
    }
  };

  const letterVariant = {
    hidden: { opacity: 0 },
    visible: { opacity: 1 }
  };

  const nodeContainer = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.5
      }
    }
  };

  const nodeVariant = {
    hidden: { scale: 0, opacity: 0 },
    visible: {
      scale: 1,
      opacity: 1,
      transition: { type: 'spring' as const, stiffness: 260, damping: 20 }
    }
  };

  const pillsContainer = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 1.0
      }
    }
  };

  const pillVariant = {
    hidden: { y: 24, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { type: 'spring' as const, stiffness: 100, damping: 15 }
    }
  };


  // Build character-by-character typewriter chunks
  const motivationalPrefix = "Your longest streak is ";
  const longestStreakStr = `${longestStreak} days`;
  const motivationalSuffix = ". Can you beat it this month?";

  return (
    <div className="streak-timeline-panel premium-card" ref={containerRef}>
      {/* Header */}
      <div className="timeline-header">
        <h3 className="timeline-title">Streak Progress Timeline</h3>

        {/* Typewriter Motivational Text */}
        <AnimatePresence>
          {isInView && (
            <motion.p
              className="timeline-motivation-text"
              variants={textContainer}
              initial="hidden"
              animate="visible"
            >
              {motivationalPrefix.split("").map((char, i) => (
                <motion.span key={`prefix-${i}`} variants={letterVariant}>
                  {char}
                </motion.span>
              ))}
              <span className="highlight-lime font-bold">
                {longestStreakStr.split("").map((char, i) => (
                  <motion.span key={`streak-${i}`} variants={letterVariant}>
                    {char}
                  </motion.span>
                ))}
              </span>
              {motivationalSuffix.split("").map((char, i) => (
                <motion.span key={`suffix-${i}`} variants={letterVariant}>
                  {char}
                </motion.span>
              ))}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Timeline visual representation */}
      <div className="timeline-track-wrap">
        {/* Gradient Connecting Line Track */}
        <div className="timeline-line-background">
          <motion.div
            className="timeline-line-active"
            initial={{ width: '0%' }}
            animate={isInView ? { width: '100%' } : {}}
            transition={{ duration: 1.5, ease: 'easeInOut' }}
          />
        </div>

        {/* Timeline Nodes */}
        <motion.div
          className="timeline-nodes-row"
          variants={nodeContainer}
          initial="hidden"
          animate={isInView ? 'visible' : 'hidden'}
        >
          {days.map((day, idx) => {
            return (
              <motion.div
                key={idx}
                className="timeline-node-container"
                variants={nodeVariant}
              >
                {/* Day initials above */}
                <span className="node-initial-label">{day.dayInit}</span>

                {/* Node representation */}
                <div className="node-visual-wrapper">
                  {day.isToday ? (
                    /* Current day: larger 18px circle, ember glow + floating pill above */
                    <div className="current-day-glow-node">
                      <div className="current-day-pulse-inner" />
                      <div className="current-day-pill-wrapper">
                        <motion.div
                          className="timeline-stat-pill pill-ember current-day-pill"
                          initial={{ opacity: 0, y: 6, scale: 0.88 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ duration: 0.5, ease: [0.25, 1, 0.5, 1], delay: 0.3 }}
                        >
                          <div className="pill-icon-container" style={{ position: 'relative' }}>
                            <span className="pill-icon">🔥</span>
                            {/* Bioluminescent floating ember sparks */}
                            {[...Array(12)].map((_, i) => (
                              <motion.span
                                key={i}
                                className="floating-ember-spark"
                                initial={{ y: 2, x: 0, opacity: 0.9, scale: 1 }}
                                animate={{
                                  y: -18 - (i % 2 === 0 ? 6 : 10),
                                  x: (i % 2 === 0 ? 1 : -1) * (4 + i * 3),
                                  opacity: 0,
                                  scale: 0.3,
                                }}
                                transition={{
                                  repeat: Infinity,
                                  duration: 1.2 + i * 0.25,
                                  delay: i * 0.25,
                                  ease: 'easeOut',
                                }}
                                style={{
                                  left: '50%',
                                  bottom: '25px',
                                  zIndex: 3,
                                }}
                              />
                            ))}
                          </div>
                          <div className="pill-details">
                            <span className="pill-val-large">{currentStreak} days</span>
                            <span className="pill-lbl-small">Current Streak</span>
                          </div>
                        </motion.div>
                      </div>
                    </div>
                  ) : day.isActive ? (
                    /* Active streak day: filled #c8ff00 with 2s pulsing ring */
                    <div className="active-glow-node">
                      <div className="pulse-ring-ambient" />
                    </div>
                  ) : (
                    /* Inactive: hollow border */
                    <div className="inactive-node" />
                  )}
                </div>

                {/* Date label below */}
                <span className="node-date-label">{day.dateStr}</span>
              </motion.div>
            );
          })}
        </motion.div>
      </div>

      {/* Statistics Row Below Timeline */}
      <motion.div
        className="timeline-stats-grid"
        variants={pillsContainer}
        initial="hidden"
        animate={isInView ? 'visible' : 'hidden'}
      >
        {/* Pill 1: All-Time Best */}
        <motion.div className="timeline-stat-pill pill-lime" variants={pillVariant}>
          <span className="pill-icon">🏆</span>
          <div className="pill-details">
            <span className="pill-val-large">{longestStreak} days</span>
            <span className="pill-lbl-small">All-Time Best</span>
          </div>
        </motion.div>

        {/* Pill 2: Current Streak with floating sparks */}
        <motion.div className="timeline-stat-pill pill-ember" variants={pillVariant}>
          <div className="pill-icon-container" style={{ position: 'relative' }}>
            <span className="pill-icon">🔥</span>
            {/* Bioluminescent floating ember sparks */}
            {[...Array(12)].map((_, i) => (
              <motion.span
                key={i}
                className="floating-ember-spark"
                initial={{ y: 2, x: 0, opacity: 0.9, scale: 1 }}
                animate={{
                  y: -18 - (i % 2 === 0 ? 6 : 10),
                  x: (i % 2 === 0 ? 1 : -1) * (4 + i * 3),
                  opacity: 0,
                  scale: 0.3,
                }}
                transition={{
                  repeat: Infinity,
                  duration: 1.2 + i * 0.25,
                  delay: i * 0.25,
                  ease: 'easeOut',
                }}
                style={{
                  left: '50%',
                  bottom: '20px',
                  zIndex: 3,
                }}
              />
            ))}
          </div>
          <div className="pill-details">
            <span className="pill-val-large">{currentStreak} days</span>
            <span className="pill-lbl-small">Current Streak</span>
          </div>
        </motion.div>

        {/* Pill 3: Best Month */}
        <motion.div className="timeline-stat-pill pill-teal" variants={pillVariant}>
          <span className="pill-icon">📅</span>
          <div className="pill-details">
            <span className="pill-val-large">{bestMonthName}</span>
            <span className="pill-lbl-small">Best Month</span>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

// Simple absolute transition helper wrapping the motivational sentence
const AnimatePresence = ({ children }: { children: React.ReactNode }) => {
  return <>{children}</>;
};
