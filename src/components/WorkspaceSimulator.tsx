import React, { useEffect, useState, useRef } from 'react';

export default function WorkspaceSimulator() {
  const [activeTab, setActiveTab] = useState<'vscode' | 'slack' | 'chrome' | 'notion' | 'meet'>('vscode');
  const [timer, setTimer] = useState('44:50');
  const [widgetState, setWidgetState] = useState<'hidden' | 'incoming' | 'active' | 'completed'>('hidden');
  const [focusScore, setFocusScore] = useState(82);
  const [painLevel, setPainLevel] = useState(45);
  const [countdown, setCountdown] = useState(60);
  const [typedCode, setTypedCode] = useState('');
  const codeString = `import React from 'react';\n\nexport default function PostureApp() {\n  return (\n    <div className="pain-relief">\n      <h1 className="lime">MicroMove</h1>\n    </div>\n  );\n}`;

  // Typing effect inside mock VS Code
  useEffect(() => {
    if (activeTab !== 'vscode') return;
    let index = 0;
    setTypedCode('');
    const interval = setInterval(() => {
      if (index < codeString.length) {
        setTypedCode((prev) => prev + codeString.charAt(index));
        index++;
      } else {
        clearInterval(interval);
      }
    }, 40);
    return () => clearInterval(interval);
  }, [activeTab]);

  // Simulation loop: triggers the reminder, simulates starting it, completing it, and scoring improvements
  useEffect(() => {
    let timerInterval: any;
    let elapsedSeconds = 50;

    const runSimulation = () => {
      // 1. Reset
      setTimer('44:50');
      setWidgetState('hidden');
      setFocusScore(82);
      setPainLevel(45);
      setCountdown(60);
      elapsedSeconds = 50;

      // 2. Count down to 45:00
      timerInterval = setInterval(() => {
        elapsedSeconds++;
        const minutes = 44;
        const secondsStr = elapsedSeconds < 10 ? `0${elapsedSeconds}` : `${elapsedSeconds}`;
        setTimer(`${minutes}:${secondsStr}`);

        if (elapsedSeconds === 60) {
          clearInterval(timerInterval);
          setTimer('45:00');
          // Trigger reminder widget entry
          setWidgetState('incoming');
          
          // Auto-start stretch after 2 seconds
          setTimeout(() => {
            setWidgetState('active');
            
            // Fast countdown for demo purposes (60s -> 0 in 4 seconds)
            let currentCountdown = 60;
            const countInterval = setInterval(() => {
              currentCountdown -= 15;
              if (currentCountdown <= 0) {
                clearInterval(countInterval);
                setCountdown(0);
                setWidgetState('completed');
                setFocusScore(98);
                setPainLevel(15);
                
                // Restart simulation loop after 4 seconds
                setTimeout(() => {
                  runSimulation();
                }, 4000);
              } else {
                setCountdown(currentCountdown);
              }
            }, 1000);
          }, 2000);
        }
      }, 1000);
    };

    runSimulation();

    return () => {
      clearInterval(timerInterval);
    };
  }, []);

  return (
    <div className="workspace-simulator">
      {/* OS Header Bar */}
      <div className="window-header">
        <div className="window-controls">
          <span className="dot dot-close" />
          <span className="dot dot-minimize" />
          <span className="dot dot-maximize" />
        </div>
        <div className="window-title">Workspace Environment Simulator</div>
        <div className="window-meta">12:45 PM</div>
      </div>

      <div className="window-body">
        {/* Workspace OS Sidebar */}
        <div className="os-sidebar">
          <button 
            className={`os-tab ${activeTab === 'vscode' ? 'active' : ''}`}
            onClick={() => setActiveTab('vscode')}
          >
            💻 VS Code
          </button>
          <button 
            className={`os-tab ${activeTab === 'slack' ? 'active' : ''}`}
            onClick={() => setActiveTab('slack')}
          >
            💬 Slack
          </button>
          <button 
            className={`os-tab ${activeTab === 'chrome' ? 'active' : ''}`}
            onClick={() => setActiveTab('chrome')}
          >
            🌐 Chrome
          </button>
          <button 
            className={`os-tab ${activeTab === 'notion' ? 'active' : ''}`}
            onClick={() => setActiveTab('notion')}
          >
            📓 Notion
          </button>
          <button 
            className={`os-tab ${activeTab === 'meet' ? 'active' : ''}`}
            onClick={() => setActiveTab('meet')}
          >
            📹 Meet
          </button>

          {/* Productivity Stats Dashboard */}
          <div className="os-stats">
            <div className="os-stat-title">Realtime Health</div>
            <div className="os-stat-item">
              <span>Focus Score</span>
              <span className="focus-value" style={{ color: focusScore > 90 ? '#adff2f' : '#fff' }}>
                {focusScore}%
              </span>
            </div>
            <div className="os-stat-item">
              <span>Pain Index</span>
              <span className="pain-value" style={{ color: painLevel < 20 ? '#adff2f' : '#ffa500' }}>
                {painLevel}%
              </span>
            </div>
          </div>
        </div>

        {/* Workspace Display Area */}
        <div className="os-content">
          {activeTab === 'vscode' && (
            <div className="editor-window">
              <div className="editor-tabs">
                <span className="editor-tabactive">App.tsx</span>
                <span className="editor-tab">styles.css</span>
              </div>
              <pre className="editor-code">
                <code>{typedCode}</code>
                <span className="cursor-blink">|</span>
              </pre>
            </div>
          )}

          {activeTab === 'slack' && (
            <div className="slack-window">
              <div className="slack-header">#team-product</div>
              <div className="slack-messages">
                <div className="slack-msg">
                  <span className="slack-avatar">👨</span>
                  <div className="slack-body">
                    <strong>John</strong> <span className="slack-time">12:41 PM</span>
                    <p>Awesome redesign. The WebGL performance is locked at 60 FPS.</p>
                  </div>
                </div>
                <div className="slack-msg">
                  <span className="slack-avatar">👩</span>
                  <div className="slack-body">
                    <strong>Sarah</strong> <span className="slack-time">12:43 PM</span>
                    <p>Agreed, the user's body transitions feel highly cinematic.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'chrome' && (
            <div className="browser-window">
              <div className="browser-address">https://micromove.so</div>
              <div className="browser-body">
                <h3>SaaS Dashboard preview</h3>
                <p>Track your physiological recovery metrics over time.</p>
              </div>
            </div>
          )}

          {activeTab === 'notion' && (
            <div className="notion-window">
              <h2>Product Specifications</h2>
              <p>✓ 15 Cinematic Scenes mapped</p>
              <p>✓ Sound palette: Calm ambient synth textures</p>
              <p>✓ Optimization: Draco mesh compression</p>
            </div>
          )}

          {activeTab === 'meet' && (
            <div className="meet-window">
              <div className="meet-grid">
                <div className="meet-video">🎥 Marketing Sync (You)</div>
                <div className="meet-video">🎥 Dev Lead</div>
              </div>
            </div>
          )}

          {/* MicroMove Timer overlay */}
          <div className="workspace-timer">
            Interval: <span>{timer}</span>
          </div>

          {/* Interactive Floating MicroMove Widget */}
          {widgetState !== 'hidden' && (
            <div className={`micromove-widget-floating ${widgetState}`}>
              {widgetState === 'incoming' && (
                <>
                  <div className="widget-header">
                    <span className="widget-icon">⏰</span>
                    <strong>Time to Move!</strong>
                  </div>
                  <p>Wrist & Shoulder Break is due</p>
                  <div className="widget-actions">
                    <button className="widget-btn-primary">Start</button>
                    <button className="widget-btn-secondary">Skip</button>
                  </div>
                </>
              )}

              {widgetState === 'active' && (
                <>
                  <div className="widget-header">
                    <span className="widget-icon pulsing">🧘</span>
                    <strong>Shoulder Rolls</strong>
                  </div>
                  <div className="widget-stretch-animation">
                    {/* Animated wireframe stretch loop representation */}
                    <div className="stickman">
                      <div className="head" />
                      <div className="body" />
                      <div className="left-arm roll" />
                      <div className="right-arm roll" />
                    </div>
                  </div>
                  <div className="widget-countdown">
                    0:{countdown < 10 ? `0${countdown}` : countdown}
                  </div>
                </>
              )}

              {widgetState === 'completed' && (
                <div className="widget-success">
                  <span className="success-icon">🔥</span>
                  <strong>Break Complete!</strong>
                  <p>5-Day Streak Maintained</p>
                  <div className="success-stats">
                    <span>Focus: +15%</span>
                    <span>Pain: -30%</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
