import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

interface KeyboardShortcutsOptions {
  active: boolean;
  onStartBreak?: () => void;
  onEscape?: () => void;
}

export function useKeyboardShortcuts({ active, onStartBreak, onEscape }: KeyboardShortcutsOptions) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!active) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Ignore if modifier keys are pressed (to avoid breaking browser-native shortcuts)
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      // 2. Ignore if typing in input fields, textareas, dropdowns, search boxes, or contenteditable elements
      const target = e.target as HTMLElement;
      const isInput =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable ||
        target.closest('[role="search"]') !== null ||
        target.closest('.search-box') !== null;

      if (isInput) return;

      const key = e.key;

      // 3. Map shortcuts
      switch (key) {
        case 'h':
        case 'H':
          e.preventDefault();
          navigate('/dashboard');
          break;
        case 'e':
        case 'E':
          e.preventDefault();
          navigate('/exercises');
          break;
        case 's':
        case 'S':
          // Shift+S is Settings, plain S is Schedule
          if (e.shiftKey) {
            e.preventDefault();
            navigate('/settings');
          } else {
            e.preventDefault();
            navigate('/schedule');
          }
          break;
        case 'p':
        case 'P':
          // Shift+P is Pain Conditions, plain P is Progress
          if (e.shiftKey) {
            e.preventDefault();
            navigate('/pain-conditions');
          } else {
            e.preventDefault();
            navigate('/progress');
          }
          break;
        case 'b':
        case 'B':
          e.preventDefault();
          navigate('/badges');
          break;
        case 't':
        case 'T':
          e.preventDefault();
          navigate('/team');
          break;
        case ' ': // Spacebar
          e.preventDefault();
          if (onStartBreak) {
            onStartBreak();
          }
          break;
        case 'Escape':
          if (onEscape) {
            e.preventDefault();
            onEscape();
          }
          break;
        // 1-7 reserved for future navigation
        case '1':
        case '2':
        case '3':
        case '4':
        case '5':
        case '6':
        case '7':
          e.preventDefault();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [active, navigate, onStartBreak, onEscape]);
}
