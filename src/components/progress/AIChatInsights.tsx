import React, { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Lightbulb, AlertTriangle } from 'lucide-react';

interface AiInsight {
  type: 'win' | 'tip' | 'info';
  icon: string;
  title: string;
  desc: string;
}

interface AIChatInsightsProps {
  insightsList?: AiInsight[];
}

interface MappedInsight {
  title: string;
  subtitle: string;
  body: string;
  type: 'info' | 'warning';
  color: string;
  bg: string;
}

export default function AIChatInsights({ insightsList = [] }: AIChatInsightsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: "-100px" });

  const items: MappedInsight[] = insightsList.length > 0 ? (
    insightsList.map(item => ({
      title: item.title,
      subtitle: item.type === 'win' ? 'achievement' : item.type === 'tip' ? 'tip' : 'insight',
      body: item.desc,
      type: item.type === 'tip' ? 'warning' : 'info',
      color: item.type === 'win' ? '#4ade80' : item.type === 'tip' ? '#f97316' : '#3b82f6',
      bg: item.type === 'win' ? 'rgba(74, 222, 128, 0.05)' : item.type === 'tip' ? 'rgba(249, 115, 22, 0.05)' : 'rgba(59, 130, 246, 0.05)'
    }))
  ) : [
    {
      title: "Welcome to AI Progress Insights",
      subtitle: "getting started",
      body: "Complete your daily movement breaks and exercises to generate personalized AI posture and behavior recommendations.",
      type: "info",
      color: "#3b82f6",
      bg: "rgba(59, 130, 246, 0.05)"
    }
  ];

  // Word-by-word fade-in + slight blur typewriter effect helper
  const BlurTypewriter: React.FC<{ text: string; delayOffset: number }> = ({ text, delayOffset }) => {
    const words = text.split(' ');
    return (
      <span style={{ display: 'inline-flex', flexWrap: 'wrap' }}>
        {words.map((word, idx) => (
          <motion.span
            key={idx}
            initial={{ opacity: 0, filter: 'blur(4px)', y: 2 }}
            animate={isInView ? { opacity: 1, filter: 'blur(0px)', y: 0 } : {}}
            transition={{
              duration: 0.35,
              delay: delayOffset + idx * 0.015,
              ease: 'easeOut',
            }}
            style={{ marginRight: '4px', display: 'inline-block' }}
          >
            {word}
          </motion.span>
        ))}
      </span>
    );
  };

  return (
    <motion.div
      ref={containerRef}
      className="ai-chat-insights-panel premium-card"
      initial={{ y: 40, opacity: 0, rotateX: 8 }}
      animate={isInView ? { y: 0, opacity: 1, rotateX: 0 } : {}}
      transition={{
        duration: 0.7,
        ease: [0.16, 1, 0.3, 1] // power3.out equivalent
      }}
      style={{
        transformPerspective: 1200,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px'
      }}
    >
      {/* Header */}
      <div className="chat-panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="chat-avatar-box" style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(74, 222, 128, 0.1)', display: 'flex', alignItems: 'center', justifySelf: 'center', justifyContent: 'center' }}>
            <span className="chat-avatar-icon" style={{ fontSize: '18px' }}>🤖</span>
          </div>
          <div className="chat-header-details">
            <h3 className="chat-title" style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#f0fdf4' }}>AI Progress Insights</h3>
            <p className="chat-subtitle" style={{ margin: 0, fontSize: '12px', color: '#86efac', opacity: 0.8 }}>Generated dynamically from your behavior patterns</p>
          </div>
        </div>

        {/* Pulsing LIVE badge with soft shadow glow */}
        <div className="chat-live-badge" style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(74, 222, 128, 0.1)', border: '1px solid rgba(74, 222, 128, 0.25)', borderRadius: '100px', padding: '4px 10px' }}>
          <div style={{ position: 'relative', width: '6px', height: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <motion.span
              style={{
                position: 'absolute',
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                backgroundColor: '#4ade80',
              }}
              animate={{
                scale: [1, 1.4, 1],
                opacity: [1, 0.4, 1],
                boxShadow: [
                  '0 0 4px rgba(74, 222, 128, 0.4)',
                  '0 0 12px rgba(74, 222, 128, 0.8)',
                  '0 0 4px rgba(74, 222, 128, 0.4)'
                ]
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: 'easeInOut'
              }}
            />
          </div>
          <span className="chat-live-lbl" style={{ fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 'bold', color: '#4ade80' }}>Live</span>
        </div>
      </div>

      {/* Message List Bubble Container */}
      <div className="chat-bubble-list" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {items.map((item, idx) => {
          const delayBase = idx * 0.3; // Stagger reveal: card 1 at 0s, card 2 at 0.3s

          return (
            <motion.div
              key={idx}
              initial={{ x: -30, opacity: 0 }}
              animate={isInView ? { x: 0, opacity: 1 } : {}}
              transition={{
                delay: delayBase,
                duration: 0.5,
                ease: 'easeInOut'
              }}
              whileHover={{
                y: -3,
                backgroundColor: 'rgba(255, 255, 255, 0.07)',
                boxShadow: `0 8px 24px rgba(0, 0, 0, 0.2), 0 0 12px ${item.color}22`
              }}
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'start',
                gap: '14px',
                padding: '16px',
                borderRadius: '0 16px 16px 0',
                background: item.bg,
                cursor: 'pointer',
                overflow: 'hidden',
                transition: 'background-color 0.25s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.25s cubic-bezier(0.4, 0, 0.2, 1), transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)'
              }}
            >
              {/* Left border draws downward */}
              <motion.div
                initial={{ height: '0%' }}
                animate={isInView ? { height: '100%' } : {}}
                transition={{
                  delay: delayBase + 0.1,
                  duration: 0.5,
                  ease: 'easeInOut'
                }}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: '3px',
                  backgroundColor: item.color
                }}
              />

              {/* Icon pops in with scale */}
              <motion.div
                initial={{ scale: 0 }}
                animate={isInView ? { scale: 1 } : {}}
                transition={{
                  type: 'spring',
                  stiffness: 200,
                  damping: 12,
                  delay: delayBase + 0.2
                }}
                style={{ display: 'flex', alignItems: 'center', marginTop: '2px' }}
              >
                {item.type === 'info' ? (
                  <motion.div>
                    <Lightbulb className="w-5 h-5" style={{ color: item.color }} />
                  </motion.div>
                ) : (
                  <motion.div
                    animate={{
                      rotate: [-3, 3, -3, 0]
                    }}
                    transition={{
                      duration: 4,
                      repeat: Infinity,
                      ease: 'easeInOut'
                    }}
                  >
                    <AlertTriangle className="w-5 h-5" style={{ color: item.color }} />
                  </motion.div>
                )}
              </motion.div>

              {/* Text content */}
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#f0fdf4' }}>{item.title}</h4>
                  <span
                    style={{
                      fontSize: '10px',
                      textTransform: 'uppercase',
                      fontFamily: 'JetBrains Mono, monospace',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      background: item.type === 'info' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(249, 115, 22, 0.1)',
                      color: item.color,
                      fontWeight: 600
                    }}
                  >
                    {item.subtitle}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '13px', color: 'rgba(240, 253, 244, 0.7)', lineHeight: 1.6 }}>
                  <BlurTypewriter text={item.body} delayOffset={delayBase + 0.3} />
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
