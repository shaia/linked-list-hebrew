import { useEffect, useMemo, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { motionAllowed } from '~/progress/settings';
import { createBuggyReverseTrace, createReverseTrace, createSlowFastTrace } from './linked-list-model';
import './sim.css';

export type AlgoMode = 'reverse' | 'middle' | 'cycle';

interface Props {
  id: string;
  mode?: AlgoMode;
  initial?: number[];
  showTabs?: boolean;
}

const REVERSE_CODE = [
  'var next = curr.Next; // 1. שמירת ההמשך',
  'curr.Next = prev;     // 2. היפוך המצביע',
  'prev = curr;          // 3. קידום prev',
  'curr = next;          // 4. קידום curr',
];

const BUGGY_REVERSE_CODE = [
  'curr.Next = prev;     // 1. ⚠️ באג! דורס את curr.Next לפני השמירה',
  'var next = curr.Next; // 2. ⚠️ קורא את הערך הדרוס (null)!',
  'prev = curr;          // 3. קידום prev',
  'curr = next;          // 4. curr הופך ל-null מיד!',
];

const MIDDLE_CODE = [
  'var slow = head; var fast = head;          // אתחול בראש',
  'while (fast is not null && fast.Next is not null)',
  '    slow = slow!.Next; fast = fast.Next.Next; // +1 מול +2',
  'return slow;                               // slow עומד באמצע!',
];

const CYCLE_CODE = [
  'var slow = head; var fast = head;          // אתחול בראש',
  'while (fast is not null && fast.Next is not null)',
  '    slow = slow!.Next; fast = fast.Next.Next; // +1 מול +2',
  '    if (ReferenceEquals(slow, fast)) return true; // אחרת false',
];

export default function ReverseLab({
  id,
  mode: initialMode = 'reverse',
  initial = [1, 2, 3, 4, 5],
  showTabs = true,
}: Props) {
  const [mode, setMode] = useState<AlgoMode>(initialMode);
  const [values, setValues] = useState<number[]>(initial);
  const [hasCycleEdge, setHasCycleEdge] = useState<boolean>(true);
  const [buggyOrder, setBuggyOrder] = useState<boolean>(false);
  const [frameIdx, setFrameIdx] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [speedMs, setSpeedMs] = useState<number>(750);

  const reverseFrames = useMemo(
    () => (buggyOrder ? createBuggyReverseTrace(values) : createReverseTrace(values)),
    [values, buggyOrder],
  );
  const sfFrames = useMemo(
    () => createSlowFastTrace(values, mode === 'cycle' && hasCycleEdge && values.length >= 3 ? 1 : null),
    [values, mode, hasCycleEdge],
  );

  const maxIdx = mode === 'reverse' ? reverseFrames.length - 1 : sfFrames.length - 1;
  const safeIdx = Math.min(frameIdx, maxIdx);

  useEffect(() => {
    return subscribeSteps(id, (state) => {
      setPlaying(false);
      if (state.mode === 'reverse' || state.mode === 'middle' || state.mode === 'cycle') {
        setMode(state.mode);
      }
      if (Array.isArray(state.values)) {
        const vals = state.values.filter((v): v is number => typeof v === 'number');
        setValues(vals);
      }
      if (typeof state.hasCycle === 'boolean') setHasCycleEdge(state.hasCycle);
      if (typeof state.frame === 'number') setFrameIdx(Math.max(0, state.frame));
      else setFrameIdx(0);
    });
  }, [id]);

  useEffect(() => {
    if (!playing) return;
    if (!motionAllowed()) {
      setPlaying(false);
      return;
    }
    const t = window.setInterval(() => {
      setFrameIdx((cur) => {
        if (cur >= maxIdx) {
          setPlaying(false);
          return cur;
        }
        return cur + 1;
      });
    }, speedMs);
    return () => window.clearInterval(t);
  }, [playing, speedMs, maxIdx]);

  const switchMode = (next: AlgoMode) => {
    setPlaying(false);
    setMode(next);
    setFrameIdx(0);
  };

  const applyPreset = (vals: number[]) => {
    setPlaying(false);
    setValues(vals);
    setFrameIdx(0);
  };

  const rFrame = reverseFrames[Math.min(safeIdx, reverseFrames.length - 1)];
  const sFrame = sfFrames[Math.min(safeIdx, sfFrames.length - 1)];

  const n = values.length;
  const startX = 40;
  const gap = 112;
  const nw = 74;
  const nh = 44;
  const y = 116;
  const midY = y + nh / 2;
  const nullX = startX + Math.max(n, 1) * gap + 12;
  const viewW = Math.max(580, nullX + 76);

  return (
    <div class="ll-sim" data-sim="reverse-lab" data-mode={mode}>
      {showTabs && (
        <div class="ll-bar">
          <div class="ll-tabs" role="group" aria-label="בחירת אלגוריתם">
            <button type="button" class="ll-tab" aria-pressed={mode === 'reverse'} onClick={() => switchMode('reverse')}>
              היפוך במקום (Reverse)
            </button>
            <button type="button" class="ll-tab" aria-pressed={mode === 'middle'} onClick={() => switchMode('middle')}>
              אמצע הרשימה (Slow/Fast)
            </button>
            <button type="button" class="ll-tab" aria-pressed={mode === 'cycle'} onClick={() => switchMode('cycle')}>
              זיהוי מעגל (Floyd)
            </button>
          </div>
        </div>
      )}

      <div class="ll-controls">
        <button
          type="button"
          class="ll-btn primary"
          onClick={() => {
            if (safeIdx >= maxIdx) setFrameIdx(0);
            setPlaying((p) => !p);
          }}
        >
          {playing ? 'עצור ⏸' : 'נגן ▶'}
        </button>
        <button
          type="button"
          class="ll-btn"
          disabled={safeIdx <= 0}
          onClick={() => {
            setPlaying(false);
            setFrameIdx((i) => Math.max(0, i - 1));
          }}
        >
          קודם
        </button>
        <button
          type="button"
          class="ll-btn"
          disabled={safeIdx >= maxIdx}
          onClick={() => {
            setPlaying(false);
            setFrameIdx((i) => Math.min(maxIdx, i + 1));
          }}
        >
          צעד הבא
        </button>
        <button
          type="button"
          class="ll-btn"
          onClick={() => {
            setPlaying(false);
            setFrameIdx(0);
          }}
        >
          איפוס
        </button>

        <label class="ll-range-label">
          מהירות
          <input
            type="range"
            min="200"
            max="1300"
            step="50"
            value={1500 - speedMs}
            onInput={(e) => setSpeedMs(1500 - Number((e.target as HTMLInputElement).value))}
          />
        </label>
      </div>

      <div class="ll-controls">
        <span style={{ fontSize: '0.82rem', color: 'var(--ink-2)' }}>קלט:</span>
        <button type="button" class="ll-btn" onClick={() => applyPreset([1, 2, 3, 4, 5])}>[1,2,3,4,5]</button>
        <button type="button" class="ll-btn" onClick={() => applyPreset([10, 20, 30, 40])}>[10,20,30,40]</button>
        {mode === 'reverse' && (
          <>
            <button type="button" class="ll-btn" onClick={() => applyPreset([42])}>[42] (צומת יחיד)</button>
            <label class="ll-toggle">
              <input
                type="checkbox"
                checked={buggyOrder}
                onChange={(e) => {
                  setPlaying(false);
                  setBuggyOrder((e.target as HTMLInputElement).checked);
                  setFrameIdx(0);
                }}
              />
              הדמיית באג (הפיכת שורות 1–2)
            </label>
          </>
        )}
        {mode === 'cycle' && (
          <label class="ll-toggle">
            <input
              type="checkbox"
              checked={hasCycleEdge}
              onChange={(e) => {
                setPlaying(false);
                setHasCycleEdge((e.target as HTMLInputElement).checked);
                setFrameIdx(0);
              }}
            />
            כולל מעגל (זנב → צומת 1)
          </label>
        )}
      </div>

      <div class="ll-stage">
        {mode === 'reverse' ? (
          <svg class="ll-svg" viewBox={`0 0 ${viewW} 230`} role="img" aria-label="אנימציה אינטראקטיבית של היפוך רשימה מקושרת במקום">
            <defs>
              <marker id={`${id}-r-fwd`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--ink-2)" />
              </marker>
              <marker id={`${id}-r-bwd`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--accent)" />
              </marker>
            </defs>

            {/* null boxes on left (reversed tail) and right */}
            <rect x={nullX} y={y} width="54" height={nh} rx="8" fill="var(--paper-2)" stroke="var(--ink-3)" stroke-dasharray="4 3" />
            <text x={nullX + 27} y={midY + 5} text-anchor="middle" font-size="13" font-family="monospace" fill="var(--ink-2)">null</text>

            {/* edges */}
            {values.map((_, i) => {
              const ni = rFrame.next[i];
              const xi = startX + i * gap;
              if (ni === -1) {
                if (i === 0 && (rFrame.step > 1 || (buggyOrder && rFrame.step >= 1))) {
                  // reversed head points left to null
                  return (
                    <g key={`e-${i}`}>
                      <path
                        d={`M ${xi} ${midY} C ${xi - 14} ${y + nh + 36}, 16 ${y + nh + 36}, 16 ${y + nh + 12}`}
                        fill="none"
                        stroke="var(--accent)"
                        stroke-width="2.2"
                        marker-end={`url(#${id}-r-bwd)`}
                      />
                      <text x="16" y={y + nh + 4} text-anchor="middle" font-size="11" font-family="monospace" fill="var(--accent)">null</text>
                    </g>
                  );
                }
                return (
                  <line
                    key={`e-${i}`}
                    x1={xi + nw}
                    y1={midY}
                    x2={nullX - 3}
                    y2={midY}
                    stroke="var(--ink-2)"
                    stroke-width="2"
                    marker-end={`url(#${id}-r-fwd)`}
                  />
                );
              }
              const xni = startX + ni * gap;
              const isBack = ni < i;
              if (isBack) {
                return (
                  <path
                    key={`e-${i}`}
                    d={`M ${xi + 12} ${y + nh} C ${xi - 6} ${y + nh + 44}, ${xni + nw + 6} ${y + nh + 44}, ${xni + nw - 12} ${y + nh + 2}`}
                    fill="none"
                    stroke="var(--accent)"
                    stroke-width="2.3"
                    marker-end={`url(#${id}-r-bwd)`}
                  />
                );
              }
              return (
                <line
                  key={`e-${i}`}
                  x1={xi + nw}
                  y1={midY}
                  x2={xni - 4}
                  y2={midY}
                  stroke="var(--ink-2)"
                  stroke-width="2"
                  marker-end={`url(#${id}-r-fwd)`}
                />
              );
            })}

            {/* nodes */}
            {values.map((v, i) => {
              const x = startX + i * gap;
              const isCurr = i === rFrame.curr;
              const isPrev = i === rFrame.prev;
              const isNext = i === rFrame.tempNext;
              const fill = isCurr
                ? 'var(--delta-band)'
                : isPrev
                  ? 'var(--accent-soft)'
                  : isNext
                    ? 'var(--ok-soft)'
                    : 'var(--paper)';
              const stroke = isCurr ? 'var(--delta)' : isPrev ? 'var(--accent)' : isNext ? 'var(--limit)' : 'var(--ink)';
              return (
                <g key={`n-${i}`}>
                  <rect x={x} y={y} width={nw} height={nh} rx="10" fill={fill} stroke={stroke} stroke-width={isCurr || isPrev || isNext ? 2.3 : 1.6} />
                  <text x={x + nw / 2} y={midY + 6} text-anchor="middle" font-size="18" font-weight="700" fill="var(--ink)">{v}</text>
                </g>
              );
            })}

            {/* pointer labels above */}
            <text
              x={rFrame.prev !== -1 ? startX + rFrame.prev * gap + nw / 2 : nullX + 27}
              y="32"
              text-anchor="middle"
              font-size="13"
              font-family="monospace"
              font-weight="700"
              fill="var(--accent)"
            >
              {rFrame.prev !== -1 ? 'prev ↓' : 'prev = null'}
            </text>
            <text
              x={rFrame.curr !== -1 ? startX + rFrame.curr * gap + nw / 2 : nullX + 27}
              y="56"
              text-anchor="middle"
              font-size="13"
              font-family="monospace"
              font-weight="700"
              fill="var(--delta)"
            >
              {rFrame.curr !== -1 ? 'curr ↓' : 'curr = null'}
            </text>
            <text
              x={rFrame.tempNext !== -1 ? startX + rFrame.tempNext * gap + nw / 2 : nullX + 27}
              y="80"
              text-anchor="middle"
              font-size="13"
              font-family="monospace"
              font-weight="700"
              fill="var(--limit)"
            >
              {rFrame.tempNext !== -1 ? 'next ↓' : 'next = null'}
            </text>
          </svg>
        ) : (
          <svg class="ll-svg" viewBox={`0 0 ${viewW} 230`} role="img" aria-label="אלגוריתם מצביע איטי ומהיר">
            <defs>
              <marker id={`${id}-sf-arr`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--ink-2)" />
              </marker>
              <marker id={`${id}-sf-cyc`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--accent)" />
              </marker>
            </defs>

            {!(mode === 'cycle' && hasCycleEdge && n >= 3) && (
              <>
                <rect x={nullX} y={y} width="54" height={nh} rx="8" fill="var(--paper-2)" stroke="var(--ink-3)" stroke-dasharray="4 3" />
                <text x={nullX + 27} y={midY + 5} text-anchor="middle" font-size="13" font-family="monospace" fill="var(--ink-2)">null</text>
              </>
            )}

            {values.map((_, i) => {
              const xi = startX + i * gap;
              if (i < n - 1) {
                return (
                  <line
                    key={`sf-e-${i}`}
                    x1={xi + nw}
                    y1={midY}
                    x2={startX + (i + 1) * gap - 4}
                    y2={midY}
                    stroke="var(--ink-2)"
                    stroke-width="2"
                    marker-end={`url(#${id}-sf-arr)`}
                  />
                );
              }
              if (mode === 'cycle' && hasCycleEdge && n >= 3) {
                const targetX = startX + 1 * gap + nw / 2;
                return (
                  <path
                    key="sf-cyc"
                    d={`M ${xi + nw / 2} ${y + nh} C ${xi + nw / 2} ${y + nh + 56}, ${targetX} ${y + nh + 56}, ${targetX} ${y + nh + 3}`}
                    fill="none"
                    stroke="var(--accent)"
                    stroke-width="2.4"
                    stroke-dasharray="6 4"
                    marker-end={`url(#${id}-sf-cyc)`}
                  />
                );
              }
              return (
                <line
                  key="sf-end"
                  x1={xi + nw}
                  y1={midY}
                  x2={nullX - 3}
                  y2={midY}
                  stroke="var(--ink-2)"
                  stroke-width="2"
                  marker-end={`url(#${id}-sf-arr)`}
                />
              );
            })}

            {values.map((v, i) => {
              const x = startX + i * gap;
              const isSlow = i === sFrame.slow;
              const isFast = i === sFrame.fast;
              const both = isSlow && isFast;
              return (
                <g key={`sf-n-${i}`}>
                  <rect
                    x={x}
                    y={y}
                    width={nw}
                    height={nh}
                    rx="10"
                    fill={both ? 'var(--accent-soft)' : isSlow ? 'var(--ok-soft)' : isFast ? 'var(--delta-band)' : 'var(--paper)'}
                    stroke={both ? 'var(--accent)' : isSlow ? 'var(--limit)' : isFast ? 'var(--delta)' : 'var(--ink)'}
                    stroke-width={isSlow || isFast ? 2.4 : 1.6}
                  />
                  <text x={x + nw / 2} y={midY + 6} text-anchor="middle" font-size="18" font-weight="700" fill="var(--ink)">{v}</text>
                </g>
              );
            })}

            {sFrame.slow >= 0 && (
              <text x={startX + sFrame.slow * gap + nw / 2} y="46" text-anchor="middle" font-size="13" font-family="monospace" font-weight="700" fill="var(--limit)">
                slow (+1) ↓
              </text>
            )}
            {sFrame.fast >= 0 ? (
              <text x={startX + sFrame.fast * gap + nw / 2} y="74" text-anchor="middle" font-size="13" font-family="monospace" font-weight="700" fill="var(--delta)">
                fast (+2) ↓
              </text>
            ) : (
              <text x={nullX + 27} y="74" text-anchor="middle" font-size="13" font-family="monospace" font-weight="700" fill="var(--delta)">
                fast = null
              </text>
            )}
          </svg>
        )}
      </div>

      {mode === 'reverse' ? (
        <div class="ll-code-trace" aria-label="מעקב שורות קוד ההיפוך">
          {(buggyOrder ? BUGGY_REVERSE_CODE : REVERSE_CODE).map((line, idx) => (
            <div key={idx} class={`ll-code-line ${rFrame.codeLine === idx + 1 ? 'active' : ''}`}>
              {line}
            </div>
          ))}
        </div>
      ) : (
        <div class="ll-code-trace" aria-label="מעקב שורות קוד Slow ו-Fast">
          {(mode === 'middle' ? MIDDLE_CODE : CYCLE_CODE).map((line, idx) => (
            <div key={idx} class={`ll-code-line ${sFrame.codeLine === idx ? 'active' : ''}`}>
              {line}
            </div>
          ))}
        </div>
      )}

      <div class="ll-status">
        <span>{mode === 'reverse' ? rFrame.caption : sFrame.caption}</span>
        <span class="ll-badge o1">
          צעד {safeIdx} / {maxIdx}
        </span>
      </div>
    </div>
  );
}
