import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface AiInsight {
  type: 'win' | 'tip' | 'info';
  icon: string;
  title: string;
  desc: string;
}

interface AIChatInsightsProps {
  insightsList: AiInsight[];
}

interface MappedInsight {
  text: string;
  type: string;
  icon: string;
  color: string;
  bg: string;
}

export default function AIChatInsights({ insightsList }: AIChatInsightsProps) {
  const [visibleCount, setVisibleCount] = useState(0);
  const [typingIndex, setTypingIndex] = useState<number | null>(0);

  // 1. Map API data or fallback to default mockup insights
  const getInsights = (): MappedInsight[] => {
    if (!insightsList || insightsList.length === 0) {
      return [
        {
          text: "Wednesday is your power day — 59% completion rate",
          type: "info",
          icon: "💡",
          color: "#3b82f6",
          bg: "rgba(59, 130, 246, 0.05)"
        },
        {
          text: "You're on track to hit your weekly goal!",
          type: "positive",
          icon: "✅",
          color: "#00ff88",
          bg: "rgba(0, 255, 136, 0.05)"
        },
        {
          text: "Your neck and shoulders need more attention.",
          type: "warning",
          icon: "⚠️",
          color: "#ff6b35",
          bg: "rgba(255, 107, 53, 0.05)"
        },
        {
          text: "Try 2 more mobility exercises tomorrow.",
          type: "info",
          icon: "💡",
          color: "#3b82f6",
          bg: "rgba(59, 130, 246, 0.05)"
        }
      ];
    }

    return insightsList.map(insight => {
      let type = "info";
      let color = "#3b82f6";
      let bg = "rgba(59, 130, 246, 0.05)";
      let icon = "💡";

      if (insight.type === 'win') {
        type = "positive";
        color = "#00ff88";
        bg = "rgba(0, 255, 136, 0.05)";
        icon = "✅";
      } else if (insight.type === 'tip') {
        type = "info";
        color = "#3b82f6";
        bg = "rgba(59, 130, 246, 0.05)";
        icon = "💡";
      } else {
        type = "warning";
        color = "#ff6b35";
        bg = "rgba(255, 107, 53, 0.05)";
        icon = "⚠️";
      }

      return {
        text: `${insight.title} — ${insight.desc}`,
        type,
        color,
        bg,
        icon
      };
    });
  };

  const items = getInsights();

  // 2. Control sequential typewriter reveals
  useEffect(() => {
    if (items.length === 0) return;

    let currentIdx = 0;
    
    const revealNext = () => {
      if (currentIdx < items.length) {
        setTypingIndex(currentIdx);

        // Show typing indicator bubble for 1.2s before revealing card
        const timer = setTimeout(() => {
          setVisibleCount(prev => prev + 1);
          setTypingIndex(currentIdx + 1 < items.length ? currentIdx + 1 : null);
          currentIdx++;
          
          if (currentIdx < items.length) {
            revealNext();
          }
        }, 1200);

        return timer;
      }
    };

    const delayTimer = setTimeout(() => {
      revealNext();
    }, 600); // initial start delay

    return () => {
      clearTimeout(delayTimer);
    };
  }, [items.length]);

  return (
    <div className="ai-chat-insights-panel premium-card">
      {/* Header */}
      <div className="chat-panel-header">
        <div className="chat-avatar-box">
          <span className="chat-avatar-icon">🤖</span>
        </div>
        <div className="chat-header-details">
          <div className="chat-header-row">
            <h3 className="chat-title">AI Progress Insights</h3>
            {/* Live pulsing badge */}
            <div className="chat-live-badge">
              <span className="chat-live-dot" />
              <span className="chat-live-lbl">Live</span>
            </div>
          </div>
          <p className="chat-subtitle">Generated dynamically from your behavior patterns</p>
        </div>
      </div>

      {/* Message list bubble container */}
      <div className="chat-bubble-list">
        {items.map((item, idx) => {
          const isVisible = idx < visibleCount;
          const isTyping = idx === typingIndex;

          return (
            <div key={idx} className="chat-message-row">
              <AnimatePresence mode="wait">
                {isVisible ? (
                  /* Insight bubble card */
                  <motion.div
                    className={`insight-bubble-card accent-${item.type}`}
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ type: 'spring', stiffness: 120, damping: 14 }}
                    style={{ backgroundColor: item.bg, borderLeftColor: item.color }}
                  >
                    <span className="insight-card-icon" style={{ color: item.color }}>
                      {item.icon}
                    </span>
                    <p className="insight-card-text">{item.text}</p>
                  </motion.div>
                ) : isTyping ? (
                  /* Bouncing three-dot typing indicator bubble */
                  <motion.div
                    className="typing-bubble-card"
                    initial={{ opacity: 0, scale: 0.9, x: -20 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}
                  >
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}
