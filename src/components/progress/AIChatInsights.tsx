import React, { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import { Lightbulb, AlertTriangle, Sparkles, TrendingUp } from 'lucide-react';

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
  type: 'info' | 'warning' | 'win' | 'tip';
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
      type: item.type === 'tip' ? 'warning' : item.type === 'win' ? 'win' : 'info',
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
      <span style={{ display: 'inline' }}>
        {words.map((word, wIdx) => {
          const wordDelay = delayOffset + wIdx * 0.04;
          return (
            <motion.span
              key={wIdx}
              initial={{ opacity: 0, filter: 'blur(4px)', y: 2 }}
              animate={isInView ? { opacity: 1, filter: 'blur(0px)', y: 0 } : {}}
              transition={{ duration: 0.3, delay: wordDelay, ease: 'easeOut' }}
              style={{ display: 'inline-block', marginRight: '0.28em' }}
            >
              {word}
            </motion.span>
          );
        })}
      </span>
    );
  };

  return (
    <motion.div
      ref={containerRef}
      className="ai-insights-container pg-card premium-card"
      style={{
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        position: 'relative',
        overflow: 'hidden'
      }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    >
      {/* Header */}
      <div className="chat-panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="chat-avatar-box" style={{ width: '36px', height: '36px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className="chat-avatar-icon" style={{ fontSize: '18px' }}>🤖</span>
          </div>
          <div className="chat-header-details">
            <h3 className="chat-title" style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>AI Progress Insights</h3>
            <p className="chat-subtitle" style={{ margin: 0, fontSize: '12px', opacity: 0.8 }}>Generated dynamically from your behavior patterns</p>
          </div>
        </div>

        {/* Pulsing LIVE badge */}
        <div className="chat-live-badge" style={{ display: 'flex', alignItems: 'center', gap: '6px', borderRadius: '100px', padding: '4px 10px' }}>
          <div style={{ position: 'relative', width: '6px', height: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <motion.span
              style={{
                position: 'absolute',
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: '#4ade80'
              }}
              animate={{ scale: [1, 2.2, 1], opacity: [0.8, 0, 0.8] }}
              transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
            />
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#4ade80' }} />
          </div>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#4ade80', letterSpacing: '0.05em' }}>LIVE</span>
        </div>
      </div>

      {/* Main chat cards list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {items.map((item, idx) => {
          const delayBase = idx * 0.15;
          return (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 15 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.4, delay: delayBase, ease: 'easeOut' }}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '14px',
                borderRadius: '12px',
                padding: '14px 16px',
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  bottom: 0,
                  width: '3px',
                  background: item.color
                }}
              />

              <motion.div
                initial={{ scale: 0.8 }}
                animate={isInView ? { scale: 1 } : {}}
                transition={{ duration: 0.3, delay: delayBase + 0.1 }}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: `${item.color}15`,
                  border: `1px solid ${item.color}30`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  marginTop: '2px'
                }}
              >
                {item.type === 'win' && <Sparkles className="w-5 h-5" style={{ color: item.color }} />}
                {item.type === 'tip' && (
                  <motion.div
                    animate={{ rotate: [0, -10, 10, -5, 5, 0] }}
                    transition={{ repeat: Infinity, repeatDelay: 4, duration: 1.5 }}
                  >
                    <Lightbulb className="w-5 h-5" style={{ color: item.color }} />
                  </motion.div>
                )}
                {item.type === 'insight' && <TrendingUp className="w-5 h-5" style={{ color: item.color }} />}
                {item.type === 'warning' && (
                  <motion.div
                    animate={{ scale: [1, 1.15, 1] }}
                    transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
                  >
                    <AlertTriangle className="w-5 h-5" style={{ color: item.color }} />
                  </motion.div>
                )}
              </motion.div>

              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700 }}>{item.title}</h4>
                  <span
                    style={{
                      fontSize: '10px',
                      textTransform: 'uppercase',
                      fontFamily: 'var(--font-mono, monospace)',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      color: item.color,
                      background: `${item.color}15`
                    }}
                  >
                    {item.subtitle}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.6 }}>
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
