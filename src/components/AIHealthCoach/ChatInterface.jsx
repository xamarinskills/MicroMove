// src/components/AIHealthCoach/ChatInterface.jsx
// Chat message area + input form with streaming support

import { useState, useRef, useEffect } from 'react';
import styles from './coach.module.css';

// ── Message formatter ─────────────────────────────────────────────────────────
// Converts markdown-lite (bold, italic, dash lists, newlines) to JSX elements.
function formatMessage(text) {
  if (!text) return null;

  const lines = text.split('\n');
  const elements = [];
  let listItems = [];
  let keyIdx = 0;

  const flushList = () => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={`ul-${keyIdx++}`} className={styles.msgList}>
          {listItems.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>,
      );
      listItems = [];
    }
  };

  lines.forEach((line, lineIdx) => {
    // Dash list items
    if (/^[\-\*]\s+/.test(line.trim())) {
      listItems.push(formatInline(line.trim().replace(/^[\-\*]\s+/, ''), keyIdx++));
      return;
    }

    flushList();

    if (line.trim() === '') {
      elements.push(<br key={`br-${lineIdx}`} />);
    } else {
      elements.push(
        <span key={`line-${lineIdx}`} style={{ display: 'block' }}>
          {formatInline(line, keyIdx++)}
        </span>,
      );
    }
  });

  flushList();
  return elements;
}

// Handles **bold** and *italic* within a line
function formatInline(text, baseKey) {
  const parts = [];
  let remaining = text;
  let i = 0;

  while (remaining.length > 0) {
    // **bold**
    const boldMatch = remaining.match(/\*\*(.+?)\*\*/);
    if (boldMatch) {
      const before = remaining.slice(0, boldMatch.index);
      if (before) parts.push(<span key={`t-${baseKey}-${i++}`}>{before}</span>);
      parts.push(<strong key={`b-${baseKey}-${i++}`}>{boldMatch[1]}</strong>);
      remaining = remaining.slice(boldMatch.index + boldMatch[0].length);
      continue;
    }

    // *italic*
    const italicMatch = remaining.match(/\*(.+?)\*/);
    if (italicMatch) {
      const before = remaining.slice(0, italicMatch.index);
      if (before) parts.push(<span key={`t-${baseKey}-${i++}`}>{before}</span>);
      parts.push(<em key={`em-${baseKey}-${i++}`}>{italicMatch[1]}</em>);
      remaining = remaining.slice(italicMatch.index + italicMatch[0].length);
      continue;
    }

    parts.push(<span key={`t-${baseKey}-${i++}`}>{remaining}</span>);
    break;
  }

  return parts;
}

// ── Typing Indicator ──────────────────────────────────────────────────────────
function TypingIndicator() {
  return (
    <div className={`${styles.message} ${styles.messageAssistant}`}>
      <div className={styles.msgAvatar}>🏋️</div>
      <div className={styles.msgBubble}>
        <div className={styles.typingIndicator}>
          <span className={styles.typingDot} />
          <span className={styles.typingDot} />
          <span className={styles.typingDot} />
        </div>
      </div>
    </div>
  );
}

// ── Empty State ───────────────────────────────────────────────────────────────
function EmptyState() {
  return (
    <div className={styles.emptyState}>
      <div className={styles.emptyIcon}>🏋️</div>
      <h3 className={styles.emptyTitle}>Coach Micro is ready</h3>
      <p className={styles.emptyText}>
        Ask me anything about your wellness, workouts, nutrition, or recovery. Use the quick
        actions above to get started instantly.
      </p>
    </div>
  );
}

// ── ChatInterface ─────────────────────────────────────────────────────────────
export default function ChatInterface({ messages, streamingText, isLoading, error, onSendMessage }) {
  const [input, setInput] = useState('');
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll to bottom whenever messages or streaming text change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingText]);

  const handleSubmit = e => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    onSendMessage(trimmed);
    setInput('');
    inputRef.current?.focus();
  };

  const handleKeyDown = e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const showEmpty = messages.length === 0 && !streamingText && !isLoading;

  return (
    <div className={styles.chatWrapper}>
      {/* ── Message List ──────────────────────────────────────────────────── */}
      <div className={styles.messageList} ref={scrollRef} aria-live="polite" aria-label="Chat messages">
        {showEmpty && <EmptyState />}

        {messages.map(msg => (
          <div
            key={msg.id}
            className={`${styles.message} ${
              msg.role === 'user' ? styles.messageUser : styles.messageAssistant
            }`}
          >
            {msg.role === 'assistant' && (
              <div className={styles.msgAvatar} aria-hidden="true">🏋️</div>
            )}

            <div
              className={`${styles.msgBubble} ${
                msg.role === 'user' ? styles.msgBubbleUser : styles.msgBubbleAssistant
              } ${msg.type === 'workout_analysis' ? styles.msgBubbleAnalysis : ''}`}
            >
              {msg.type === 'workout_analysis' && (
                <div className={styles.msgTypeTag}>Workout Analysis</div>
              )}
              <div className={styles.msgContent}>{formatMessage(msg.content)}</div>
              <div className={styles.msgTime}>
                {new Date(msg.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            </div>

            {msg.role === 'user' && (
              <div className={styles.msgAvatar} aria-hidden="true">👤</div>
            )}
          </div>
        ))}

        {/* ── Streaming text bubble ───────────────────────────────────────── */}
        {streamingText && (
          <div className={`${styles.message} ${styles.messageAssistant}`}>
            <div className={styles.msgAvatar} aria-hidden="true">🏋️</div>
            <div className={`${styles.msgBubble} ${styles.msgBubbleAssistant}`}>
              <div className={styles.msgContent}>
                {formatMessage(streamingText)}
                <span className={styles.streamCursor} aria-hidden="true" />
              </div>
            </div>
          </div>
        )}

        {/* ── Typing indicator (before first streaming chunk arrives) ─────── */}
        {isLoading && !streamingText && <TypingIndicator />}
      </div>

      {/* ── Error Banner ──────────────────────────────────────────────────── */}
      {error && (
        <div className={styles.errorBanner} role="alert">
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {/* ── Input Form ────────────────────────────────────────────────────── */}
      <form className={styles.inputForm} onSubmit={handleSubmit} aria-label="Send message">
        <input
          ref={inputRef}
          className={styles.chatInput}
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask Coach Micro anything..."
          disabled={isLoading}
          aria-label="Message input"
          maxLength={500}
          autoComplete="off"
        />
        <button
          type="submit"
          className={styles.sendBtn}
          disabled={isLoading || !input.trim()}
          aria-label="Send message"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="22" y1="2" x2="11" y2="13" />
            <polygon points="22 2 15 22 11 13 2 9 22 2" />
          </svg>
        </button>
      </form>
    </div>
  );
}
