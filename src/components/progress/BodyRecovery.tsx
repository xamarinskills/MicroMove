import React, { Component, ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Activity, Moon, HeartPulse, AlertTriangle, RotateCcw } from 'lucide-react';
import { useBodyRecovery } from '../../hooks/useBodyRecovery';
import { BodyRecoveryData, RecoveryInsight, RecoveryStatus } from '../../types/bodyRecovery.types';

// ── Error Boundary Class ──
interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class BodyRecoveryErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('BodyRecovery ErrorBoundary caught error:', error, errorInfo);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="w-full max-w-[640px] mx-auto p-6 bg-[#0a0a0a] border border-dashed border-[#ff4444] rounded-none font-mono text-[#ff4444] text-center my-4 shadow-[0_0_20px_rgba(255,255,255,0.04)]">
          <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-[#ff4444]" />
          <p className="text-sm font-bold tracking-widest uppercase">
            DATA CORRUPTED // CHECK CONNECTION
          </p>
          <button
            onClick={() => this.setState({ hasError: false })}
            className="mt-4 px-4 py-2 bg-transparent border border-dashed border-[#ff4444] text-[#ff4444] text-xs font-mono tracking-wider hover:bg-[#ff4444] hover:text-[#0a0a0a] transition-all"
          >
            [ RETRY SYSTEM ]
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// ── Helper Icon Selector ──
const renderInsightIcon = (iconName: string) => {
  const normalized = iconName.toLowerCase();
  if (normalized.includes('moon') || normalized.includes('sleep')) {
    return <Moon className="w-4 h-4 text-[#f5f5f5]" />;
  }
  if (normalized.includes('heart') || normalized.includes('hrv') || normalized.includes('pulse')) {
    return <HeartPulse className="w-4 h-4 text-[#f5f5f5]" />;
  }
  return <Activity className="w-4 h-4 text-[#f5f5f5]" />;
};

// ── Skeleton Loader ──
const BodyRecoverySkeleton = () => (
  <div className="w-full max-w-[640px] mx-auto p-6 bg-[#0a0a0a] border border-dashed border-[#333] font-mono text-[#f5f5f5]">
    <div className="flex items-center justify-between mb-6">
      <div className="h-4 w-32 bg-[#111] border border-dashed border-[#333] animate-pulse" />
      <div className="h-4 w-20 bg-[#111] border border-dashed border-[#333] animate-pulse" />
    </div>
    <div className="flex flex-col items-center justify-center my-8 space-y-4">
      <div className="w-32 h-32 rounded-full border-2 border-dashed border-[#333] bg-[#111] animate-pulse" />
      <div className="h-6 w-24 bg-[#111] border border-dashed border-[#333] animate-pulse" />
    </div>
    <div className="grid grid-cols-2 gap-4 my-6">
      <div className="h-16 bg-[#111] border border-dashed border-[#333] animate-pulse" />
      <div className="h-16 bg-[#111] border border-dashed border-[#333] animate-pulse" />
      <div className="h-16 bg-[#111] border border-dashed border-[#333] animate-pulse" />
      <div className="h-16 bg-[#111] border border-dashed border-[#333] animate-pulse" />
    </div>
    <div className="text-center text-xs tracking-widest text-[#555] animate-pulse">
      LOADING...
    </div>
  </div>
);

// ── Status Stamp Colors ──
const getStatusBadgeStyle = (status: RecoveryStatus): string => {
  switch (status) {
    case 'OPTIMAL':
      return 'border-[#f5f5f5] text-[#f5f5f5] bg-[#111]';
    case 'MODERATE':
      return 'border-[#aaa] text-[#aaa] bg-[#111]';
    case 'POOR':
      return 'border-[#ff4444] text-[#ff4444] bg-[#111]';
    default:
      return 'border-[#555] text-[#555] bg-[#111]';
  }
};

// ── Inner Body Recovery Content ──
interface BodyRecoveryContentProps {
  username?: string;
  overrideUserId?: string;
  onLogRecovery?: () => void;
}

export const BodyRecoveryContent: React.FC<BodyRecoveryContentProps> = ({
  username = 'USER',
  overrideUserId,
  onLogRecovery,
}) => {
  const { data, isLoading, error, refetch } = useBodyRecovery(overrideUserId);

  if (error) {
    throw error; // Let ErrorBoundary catch it
  }

  if (isLoading) {
    return <BodyRecoverySkeleton />;
  }

  const hasData = data !== null;
  const score = hasData ? data.recovery_score : 0;
  const status = hasData ? data.status : 'UNKNOWN';

  // SVG Circular progress math
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className="relative w-full max-w-[640px] mx-auto p-6 bg-[#0a0a0a] border border-dashed border-[#333] font-mono text-[#f5f5f5] shadow-[0_0_20px_rgba(255,255,255,0.04)] overflow-hidden"
    >
      {/* ── Scanline Overlay ── */}
      <div
        className="pointer-events-none absolute inset-0 z-10 opacity-30 bg-gradient-to-b from-transparent via-white/5 to-transparent h-1 animate-[scanline_8s_linear_infinite]"
        style={{ backgroundSize: '100% 4px' }}
      />

      {/* ── Floating Dots (8 particles) ── */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        {[...Array(8)].map((_, i) => (
          <div
            key={i}
            className="absolute w-0.5 h-0.5 bg-white/40 rounded-full animate-pulse"
            style={{
              top: `${10 + (i * 12) % 80}%`,
              left: `${8 + (i * 23) % 84}%`,
              animationDelay: `${i * 0.7}s`,
              animationDuration: `${3 + (i % 3)}s`,
            }}
          />
        ))}
      </div>

      <div className="relative z-20">
        {/* ── Header ── */}
        <div className="text-center mb-6 border-b border-dashed border-[#333] pb-4">
          <div className="flex justify-center mb-2 pointer-events-none">
            <svg
              width="48"
              height="24"
              viewBox="0 0 48 24"
              fill="none"
              stroke="rgba(255,255,255,0.15)"
              strokeWidth="1.5"
              className="pointer-events-none"
            >
              {/* Gear Wireframe */}
              <circle cx="12" cy="12" r="6" />
              <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
              {/* Bar Chart */}
              <line x1="28" y1="20" x2="28" y2="10" />
              <line x1="34" y1="20" x2="34" y2="6" />
              <line x1="40" y1="20" x2="40" y2="14" />
              {/* Checkmark */}
              <path d="M26 6l3 3 6-6" />
            </svg>
          </div>

          <h2 className="text-lg font-bold tracking-[0.2em] uppercase text-[#f5f5f5] drop-shadow-[0_0_8px_rgba(255,255,255,0.2)]">
            BODY RECOVERY
          </h2>
          <p className="text-xs text-[#555] tracking-wider mt-1">
            Recovery metrics for {username}
          </p>
        </div>

        {!hasData ? (
          /* ── Empty State ── */
          <div className="py-12 text-center border border-dashed border-[#333] bg-[#111] p-6 my-4">
            <p className="text-xs text-[#aaa] tracking-widest mb-4">
              NO RECOVERY DATA FOUND // LOG YOUR FIRST SESSION
            </p>
            <button
              onClick={onLogRecovery || refetch}
              className="px-6 py-2 bg-transparent border border-[#f5f5f5] text-[#f5f5f5] text-xs font-mono tracking-widest uppercase hover:scale-[0.98] transition-transform shadow-[0_0_12px_rgba(255,255,255,0.06)]"
            >
              LOG RECOVERY
            </button>
          </div>
        ) : (
          <>
            {/* ── Recovery Score Card ── */}
            <div className="flex flex-col items-center justify-center bg-[#111] border border-dashed border-[#333] p-6 mb-6">
              <div className="relative w-36 h-36 flex items-center justify-center mb-3">
                <svg className="w-full h-full transform -rotate-90 pointer-events-none" viewBox="0 0 120 120">
                  <circle
                    cx="60"
                    cy="60"
                    r={radius}
                    stroke="#333"
                    strokeWidth="8"
                    fill="transparent"
                    strokeDasharray="4 4"
                  />
                  <motion.circle
                    cx="60"
                    cy="60"
                    r={radius}
                    stroke="#f5f5f5"
                    strokeWidth="8"
                    fill="transparent"
                    strokeLinecap="square"
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset }}
                    transition={{ duration: 1.2, ease: 'easeOut' }}
                  />
                </svg>
                <div className="absolute flex flex-col items-center justify-center">
                  <span className="text-3xl font-bold tracking-tighter text-[#f5f5f5]">
                    {score}
                  </span>
                  <span className="text-[10px] text-[#555] tracking-widest">/ 100</span>
                </div>
              </div>

              <span className="text-xs text-[#555] tracking-[0.15em] uppercase mb-2">
                RECOVERY SCORE
              </span>

              <div
                className={`px-3 py-1 border text-xs font-bold tracking-widest uppercase rounded-none ${getStatusBadgeStyle(
                  status
                )}`}
              >
                {status}
              </div>
            </div>

            {/* ── Metrics Grid (2 columns) ── */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              <div className="bg-[#111] border border-dashed border-[#333] p-3 hover:scale-[1.02] hover:border-[#555] transition-all">
                <div className="text-[10px] text-[#555] uppercase tracking-wider">
                  SLEEP QUALITY
                </div>
                <div className="text-xl font-bold text-[#f5f5f5] mt-1">
                  {data.sleep_quality}
                  <span className="text-[10px] text-[#555] ml-1 font-normal">%</span>
                </div>
              </div>

              <div className="bg-[#111] border border-dashed border-[#333] p-3 hover:scale-[1.02] hover:border-[#555] transition-all">
                <div className="text-[10px] text-[#555] uppercase tracking-wider">
                  HRV
                </div>
                <div className="text-xl font-bold text-[#f5f5f5] mt-1">
                  {data.hrv}
                  <span className="text-[10px] text-[#555] ml-1 font-normal">ms</span>
                </div>
              </div>

              <div className="bg-[#111] border border-dashed border-[#333] p-3 hover:scale-[1.02] hover:border-[#555] transition-all">
                <div className="text-[10px] text-[#555] uppercase tracking-wider">
                  RESTING HR
                </div>
                <div className="text-xl font-bold text-[#f5f5f5] mt-1">
                  {data.resting_hr}
                  <span className="text-[10px] text-[#555] ml-1 font-normal">bpm</span>
                </div>
              </div>

              <div className="bg-[#111] border border-dashed border-[#333] p-3 hover:scale-[1.02] hover:border-[#555] transition-all">
                <div className="text-[10px] text-[#555] uppercase tracking-wider">
                  MUSCLE SORENESS
                </div>
                <div className="text-xl font-bold text-[#f5f5f5] mt-1">
                  {data.muscle_soreness}
                  <span className="text-[10px] text-[#555] ml-1 font-normal">/ 10</span>
                </div>
              </div>
            </div>

            {/* ── Insights List ── */}
            {data.insights && data.insights.length > 0 && (
              <div className="space-y-2 mb-6">
                <div className="text-[10px] text-[#555] uppercase tracking-widest mb-2">
                  INSIGHTS // ANALYSIS
                </div>
                {data.insights.slice(0, 3).map((insight: RecoveryInsight, idx: number) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1, duration: 0.4 }}
                    className="flex items-start gap-3 bg-[#111] p-3 border-l-2 border-dashed border-[#333]"
                  >
                    <div className="mt-0.5 flex-shrink-0">
                      {renderInsightIcon(insight.icon)}
                    </div>
                    <div>
                      <h3 className="text-xs text-[#ccc] font-bold tracking-wide">
                        {insight.title}
                      </h3>
                      <p className="text-xs text-[#666] mt-0.5 leading-relaxed">
                        {insight.description}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}

            {/* ── CTA Button ── */}
            <div className="text-center pt-2">
              <button
                onClick={onLogRecovery || refetch}
                className="w-full py-3 bg-transparent border border-[#f5f5f5] text-[#f5f5f5] text-xs font-mono tracking-widest uppercase hover:scale-[0.98] transition-transform active:scale-95 shadow-[0_0_16px_rgba(255,255,255,0.06)]"
              >
                LOG RECOVERY
              </button>
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
};

// ── Export Wrapped Main Component ──
export const BodyRecovery: React.FC<BodyRecoveryContentProps> = (props) => (
  <BodyRecoveryErrorBoundary>
    <BodyRecoveryContent {...props} />
  </BodyRecoveryErrorBoundary>
);

export default BodyRecovery;
