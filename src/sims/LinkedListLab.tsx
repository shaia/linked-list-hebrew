import { useEffect, useRef, useState } from 'preact/hooks';
import { subscribeSteps } from '~/ui/steps';
import { makeHeapNodes, simAppend, simPushFront, simRemoveFirst, type HeapNode } from './linked-list-model';
import './sim.css';

export type LabMode = 'memory' | 'doubly' | 'ops';

interface Props {
  id: string;
  mode?: LabMode;
  initial?: number[];
  hasTail?: boolean;
  showTabs?: boolean;
}

export default function LinkedListLab({
  id,
  mode: initialMode = 'ops',
  initial = [10, 20, 30, 40],
  hasTail: initialTail = false,
  showTabs = true,
}: Props) {
  const [mode, setMode] = useState<LabMode>(initialMode);
  const [nodes, setNodes] = useState<HeapNode[]>(() => makeHeapNodes(initial));
  const [hasTail, setHasTail] = useState(initialTail);
  const [inputVal, setInputVal] = useState('25');
  const [selectedIdx, setSelectedIdx] = useState<number>(2);
  const [highlightIdx, setHighlightIdx] = useState<number | null>(null);
  const [prevIdx, setPrevIdx] = useState<number | null>(null);
  const [hops, setHops] = useState<number>(0);
  const [complexity, setComplexity] = useState<'O(1)' | 'O(n)'>('O(1)');
  const [message, setMessage] = useState<string>('לחצו על פעולה כדי לראות איך ההפניות זזות בזיכרון.');
  const [lastOpCode, setLastOpCode] = useState<string[]>([
    '// לחצו PushFront, Append או RemoveFirst כדי לראות את קוד ה-C# שרץ',
  ]);
  const nextId = useRef(initial.length + 1);

  // LRU / doubly state
  const [lruCapacity] = useState(4);
  const [lruNodes, setLruNodes] = useState<string[]>(['A', 'B', 'C', 'D']);
  const [lruMsg, setLruMsg] = useState<string>('לחצו על צומת כדי לגשת אליו (LRU מעביר אותו ל-Head ב-O(1)).');
  const lruCursor = useRef(4);

  useEffect(() => {
    return subscribeSteps(id, (state) => {
      if (state.mode === 'memory' || state.mode === 'doubly' || state.mode === 'ops') {
        setMode(state.mode);
      }
      if (typeof state.hasTail === 'boolean') setHasTail(state.hasTail);
      if (typeof state.selectedIdx === 'number') setSelectedIdx(state.selectedIdx);
      if (Array.isArray(state.values)) {
        const vals = state.values.filter((v): v is number => typeof v === 'number');
        setNodes(makeHeapNodes(vals));
        nextId.current = vals.length + 1;
        setHighlightIdx(typeof state.highlightIdx === 'number' ? state.highlightIdx : null);
        setPrevIdx(typeof state.prevIdx === 'number' ? state.prevIdx : null);
      }
      if (typeof state.message === 'string') setMessage(state.message);
    });
  }, [id]);

  const parsedVal = () => {
    const n = Number(inputVal);
    return Number.isFinite(n) ? Math.trunc(n) : 7;
  };

  const doPushFront = () => {
    if (nodes.length >= 7) {
      setMessage('הגענו ל-7 צמתים להצגה נוחה — הסירו צומת או לחצו איפוס.');
      return;
    }
    const v = parsedVal();
    const res = simPushFront(nodes, v, nextId.current++);
    setNodes(res.nodes);
    setHops(res.hops);
    setComplexity(res.complexity);
    setHighlightIdx(res.highlightIdx);
    setPrevIdx(res.prevIdx);
    setMessage(res.message);
    setLastOpCode([
      `var n = new Node<int>(${v}, head); // O(1)`,
      `head = n;`,
    ]);
  };

  const doAppend = () => {
    if (nodes.length >= 7) {
      setMessage('הגענו ל-7 צמתים להצגה נוחה — הסירו צומת או לחצו איפוס.');
      return;
    }
    const v = parsedVal();
    const res = simAppend(nodes, v, nextId.current++, hasTail);
    setNodes(res.nodes);
    setHops(res.hops);
    setComplexity(res.complexity);
    setHighlightIdx(res.highlightIdx);
    setPrevIdx(res.prevIdx);
    setMessage(res.message);
    setLastOpCode(
      nodes.length === 0
        ? [`head = new Node<int>(${v}); // מקרה קצה: רשימה ריקה`, ...(hasTail ? [`tail = head;`] : [])]
        : hasTail
          ? [`tail.Next = new Node<int>(${v}); // O(1) בזכות Tail`, `tail = tail.Next;`]
          : [
              `var cur = head;`,
              `while (cur.Next is not null) cur = cur.Next; // O(n) — ${res.hops} צמתים`,
              `cur.Next = new Node<int>(${v});`,
            ],
    );
  };

  const doRemove = () => {
    const v = parsedVal();
    const res = simRemoveFirst(nodes, v);
    setNodes(res.nodes);
    setHops(res.hops);
    setComplexity(res.complexity);
    setHighlightIdx(res.highlightIdx);
    setPrevIdx(res.prevIdx);
    setMessage(res.message);
    setLastOpCode(
      nodes.length === 0
        ? [`if (head is null) return null; // רשימה ריקה`]
        : nodes[0].value === v
          ? [`if (EqualityComparer<int>.Default.Equals(head.Value, ${v}))`, `    return head.Next; // מחיקה בראש — O(1)`]
          : res.prevIdx !== null
            ? [`// עצרנו כש-cur.Value == ${v} (אחרי ${res.hops} צמתים)`, `prev.Next = cur.Next; // "תפירה" ודילוג על cur`]
            : [`// סרקנו את כל ${nodes.length} הצמתים — ${v} לא נמצא`, `return head;`],
    );
  };

  const doReset = () => {
    setNodes(makeHeapNodes(initial));
    nextId.current = initial.length + 1;
    setHighlightIdx(null);
    setPrevIdx(null);
    setHops(0);
    setComplexity('O(1)');
    setMessage('הרשימה אופסה למצב ההתחלתי.');
    setLastOpCode(['// לחצו PushFront, Append או RemoveFirst כדי לראות את קוד ה-C# שרץ']);
  };

  const touchLru = (key: string) => {
    const filtered = lruNodes.filter((k) => k !== key);
    const updated = [key, ...filtered].slice(0, lruCapacity);
    setLruNodes(updated);
    setLruMsg(`גישה ל-${key}: מנתקים ממיקומו ומחברים ל-Head בעזרת Prev/Next ב-O(1) (הכי ישן ב-Tail: ${updated[updated.length - 1]}).`);
  };

  const insertLru = () => {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let nextKey = 'E';
    for (let offset = 0; offset < alphabet.length; offset++) {
      const candidate = alphabet[(lruCursor.current + offset) % alphabet.length];
      if (!lruNodes.includes(candidate)) {
        nextKey = candidate;
        lruCursor.current = (lruCursor.current + offset + 1) % alphabet.length;
        break;
      }
    }
    const evicted = lruNodes.length >= lruCapacity ? lruNodes[lruNodes.length - 1] : null;
    const updated = [nextKey, ...lruNodes].slice(0, lruCapacity);
    setLruNodes(updated);
    setLruMsg(
      evicted
        ? `הכנסת ${nextKey} ל-Head וחריגה מקיבולת (${lruCapacity}): הסרת ${evicted} מה-Tail ב-O(1).`
        : `הכנסת ${nextKey} ל-Head ב-O(1).`,
    );
  };

  const resetLru = () => {
    setLruNodes(['A', 'B', 'C', 'D']);
    lruCursor.current = 4;
    setLruMsg('המטמון אופס למצב ההתחלתי (A ב-Head, D ב-Tail).');
  };

  return (
    <div class="ll-sim" data-sim="linked-list-lab" data-mode={mode}>
      {showTabs && (
        <div class="ll-bar">
          <div class="ll-tabs" role="group" aria-label="מצב תצוגה">
            <button type="button" class="ll-tab" aria-pressed={mode === 'memory'} onClick={() => setMode('memory')}>
              מערך מול רשימה בזיכרון
            </button>
            <button type="button" class="ll-tab" aria-pressed={mode === 'ops'} onClick={() => setMode('ops')}>
              פעולות ומצביעים
            </button>
            <button type="button" class="ll-tab" aria-pressed={mode === 'doubly'} onClick={() => setMode('doubly')}>
              דו-כיוונית ו-LRU
            </button>
          </div>
        </div>
      )}

      {mode === 'memory' && (
        <>
          <div class="ll-controls">
            <span style={{ fontSize: '0.86rem', color: 'var(--ink-2)' }}>בחרו אינדקס לגישה:</span>
            {nodes.map((nd, i) => (
              <button
                key={nd.id}
                type="button"
                class={`ll-btn ${selectedIdx === i ? 'primary' : ''}`}
                onClick={() => setSelectedIdx(i)}
              >
                <span class="ltr">k = {i}</span>
              </button>
            ))}
          </div>

          <div class="ll-stage">
            <svg class="ll-svg" viewBox="0 0 640 270" role="img" aria-label="השוואת מערך רציף בזיכרון מול רשימה מקושרת מפוזרת">
              <defs>
                <marker id={`${id}-m-arr`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--ink-2)" />
                </marker>
                <marker id={`${id}-m-acc`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--accent)" />
                </marker>
              </defs>

              {/* Array row */}
              <text x="624" y="24" text-anchor="end" font-size="13" font-weight="700" fill="var(--ink)">מערך (int[]) — רציף בזיכרון: קפיצה ישירה O(1)</text>
              {nodes.map((nd, i) => {
                const x = 24 + i * 94;
                const active = i === selectedIdx;
                return (
                  <g key={`arr-${nd.id}`}>
                    <rect
                      x={x}
                      y={38}
                      width="90"
                      height="46"
                      rx="6"
                      fill={active ? 'var(--ok-soft)' : 'var(--paper-2)'}
                      stroke={active ? 'var(--ok)' : 'var(--ink-3)'}
                      stroke-width={active ? 2.2 : 1.3}
                    />
                    <text x={x + 45} y={66} text-anchor="middle" font-size="17" font-weight="700" fill="var(--ink)">{nd.value}</text>
                    <text x={x + 45} y={100} text-anchor="middle" font-size="11" font-family="monospace" fill="var(--ink-3)">
                      0x{(0x4000 + i * 4).toString(16).toUpperCase()} [{i}]
                    </text>
                  </g>
                );
              })}

              {/* Linked list row (scattered y offsets to show non-contiguous heap) */}
              <text x="624" y="138" text-anchor="end" font-size="13" font-weight="700" fill="var(--ink)">
                רשימה מקושרת (Node&lt;int&gt;) — מפוזרת ב-Heap: מעבר ב-O(k)
              </text>
              {nodes.map((nd, i) => {
                const x = 24 + i * 138;
                const y = 166 + (i % 2 === 0 ? 0 : 22);
                const visited = i <= selectedIdx;
                const target = i === selectedIdx;
                const nextX = 24 + (i + 1) * 138;
                const nextY = 166 + ((i + 1) % 2 === 0 ? 0 : 22);
                return (
                  <g key={`ll-${nd.id}`}>
                    {i < nodes.length - 1 ? (
                      <path
                        d={`M ${x + 98} ${y + 23} C ${x + 118} ${y + 23}, ${nextX - 20} ${nextY + 23}, ${nextX - 4} ${nextY + 23}`}
                        fill="none"
                        stroke={i < selectedIdx ? 'var(--accent)' : 'var(--ink-3)'}
                        stroke-width={i < selectedIdx ? 2.4 : 1.6}
                        marker-end={i < selectedIdx ? `url(#${id}-m-acc)` : `url(#${id}-m-arr)`}
                      />
                    ) : (
                      <>
                        <line x1={x + 98} y1={y + 23} x2={x + 124} y2={y + 23} stroke="var(--ink-3)" stroke-width="1.6" marker-end={`url(#${id}-m-arr)`} />
                        <text x={x + 144} y={y + 28} text-anchor="middle" font-size="12" font-family="monospace" fill="var(--ink-3)">null</text>
                      </>
                    )}
                    <rect
                      x={x}
                      y={y}
                      width="98"
                      height="46"
                      rx="9"
                      fill={target ? 'var(--accent-soft)' : visited ? 'var(--paper-2)' : 'var(--paper)'}
                      stroke={target ? 'var(--accent)' : visited ? 'var(--hand)' : 'var(--ink-3)'}
                      stroke-width={target ? 2.3 : 1.5}
                    />
                    <line x1={x + 68} y1={y} x2={x + 68} y2={y + 46} stroke="var(--rule)" stroke-width="1.2" />
                    <circle cx={x + 83} cy={y + 23} r="3.5" fill={visited ? 'var(--accent)' : 'var(--ink-3)'} />
                    <text x={x + 34} y={y + 28} text-anchor="middle" font-size="17" font-weight="700" fill="var(--ink)">{nd.value}</text>
                    <text x={x + 49} y={y - 6} text-anchor="middle" font-size="11" font-family="monospace" fill="var(--ink-3)">{nd.addr}</text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div class="ll-status">
            <span>
              במערך קופצים ישירות לכתובת <code>0x{(0x4000 + Math.min(selectedIdx, Math.max(0, nodes.length - 1)) * 4).toString(16).toUpperCase()}</code> (פעולה 1).
              ברשימה מקושרת עוקבים אחרי <strong>{Math.min(selectedIdx, Math.max(0, nodes.length - 1))}</strong> הפניות <code>Next</code> מ-<code>head</code>.
            </span>
            <span class="ll-badge on">O(k) vs O(1)</span>
          </div>
        </>
      )}

      {mode === 'ops' && (
        <>
          <div class="ll-controls">
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.86rem' }}>
              ערך:
              <input
                class="ll-input"
                type="number"
                value={inputVal}
                onInput={(e) => setInputVal((e.target as HTMLInputElement).value)}
                aria-label="ערך לפעולה"
              />
            </label>
            <button type="button" class="ll-btn primary" onClick={doPushFront}>PushFront</button>
            <button type="button" class="ll-btn" onClick={doAppend}>{hasTail ? 'AddLast (עם Tail)' : 'Append (בלי Tail)'}</button>
            <button type="button" class="ll-btn" onClick={doRemove}>RemoveFirst</button>
            <button type="button" class="ll-btn" onClick={doReset}>איפוס</button>
            <label class="ll-toggle">
              <input type="checkbox" checked={hasTail} onChange={(e) => setHasTail((e.target as HTMLInputElement).checked)} />
              שמור מצביע Tail
            </label>
          </div>

          <div class="ll-stage">
            <svg
              class="ll-svg"
              viewBox={`0 0 ${Math.max(560, nodes.length * 118 + 130)} 175`}
              role="img"
              aria-label="הדמיית פעולות על רשימה מקושרת חד-כיוונית"
            >
              <defs>
                <marker id={`${id}-op-arr`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--ink-2)" />
                </marker>
                <marker id={`${id}-op-ptr`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--accent)" />
                </marker>
              </defs>

              {nodes.length === 0 ? (
                <g>
                  <text x="120" y="56" text-anchor="middle" font-size="13" font-family="monospace" font-weight="700" fill="var(--accent)">head</text>
                  <line x1="120" y1="64" x2="120" y2="86" stroke="var(--accent)" stroke-width="1.8" marker-end={`url(#${id}-op-ptr)`} />
                  <rect x="80" y="92" width="80" height="42" rx="9" fill="var(--paper-2)" stroke="var(--ink-3)" stroke-dasharray="4 3" />
                  <text x="120" y="118" text-anchor="middle" font-size="14" font-family="monospace" fill="var(--ink-2)">null</text>
                </g>
              ) : (
                <>
                  {nodes.map((nd, i) => {
                    const x = 28 + i * 116;
                    const y = 84;
                    const isHi = i === highlightIdx;
                    const isPrev = i === prevIdx;
                    return (
                      <g key={nd.id}>
                        {i === 0 && (
                          <>
                            <text x={x + 41} y="40" text-anchor="middle" font-size="13" font-family="monospace" font-weight="700" fill="var(--accent)">head</text>
                            <line x1={x + 41} y1="48" x2={x + 41} y2="76" stroke="var(--accent)" stroke-width="1.8" marker-end={`url(#${id}-op-ptr)`} />
                          </>
                        )}
                        {hasTail && i === nodes.length - 1 && (
                          <>
                            <text x={x + 41} y="162" text-anchor="middle" font-size="13" font-family="monospace" font-weight="700" fill="var(--limit)">tail</text>
                            <line x1={x + 41} y1="148" x2={x + 41} y2="134" stroke="var(--limit)" stroke-width="1.8" marker-end={`url(#${id}-op-arr)`} />
                          </>
                        )}
                        {isPrev && (
                          <text x={x + 41} y={i === 0 ? 22 : 68} text-anchor="middle" font-size="12" font-family="monospace" font-weight="700" fill="var(--hand)">prev</text>
                        )}
                        <rect
                          x={x}
                          y={y}
                          width="82"
                          height="44"
                          rx="10"
                          fill={isHi ? 'var(--ok-soft)' : isPrev ? 'var(--accent-soft)' : 'var(--paper)'}
                          stroke={isHi ? 'var(--ok)' : isPrev ? 'var(--accent)' : 'var(--ink)'}
                          stroke-width={isHi || isPrev ? 2.2 : 1.6}
                        />
                        <line x1={x + 56} y1={y} x2={x + 56} y2={y + 44} stroke="var(--rule)" stroke-width="1.2" />
                        <circle cx={x + 69} cy={y + 22} r="3.2" fill="var(--ink-2)" />
                        <text x={x + 28} y={y + 28} text-anchor="middle" font-size="17" font-weight="700" fill="var(--ink)">{nd.value}</text>
                        <line
                          x1={x + 82}
                          y1={y + 22}
                          x2={x + 112}
                          y2={y + 22}
                          stroke="var(--ink-2)"
                          stroke-width="2"
                          marker-end={`url(#${id}-op-arr)`}
                        />
                      </g>
                    );
                  })}
                  <text x={28 + nodes.length * 116 + 24} y="111" text-anchor="middle" font-size="13" font-family="monospace" fill="var(--ink-3)">null</text>
                </>
              )}
            </svg>
          </div>

          <div class="ll-code-trace" aria-label="קוד C# של הפעולה האחרונה">
            {lastOpCode.map((line, idx) => (
              <div key={idx} class={`ll-code-line ${idx === 0 && !line.startsWith('//') ? 'active' : ''}`}>
                {line}
              </div>
            ))}
          </div>

          <div class="ll-status">
            <span>{message}</span>
            <span class={`ll-badge ${complexity === 'O(1)' ? 'o1' : 'on'}`}>
              {complexity}{hops > 0 ? ` · ${hops} צעדים` : ''}
            </span>
          </div>
        </>
      )}

      {mode === 'doubly' && (
        <>
          <div class="ll-controls">
            <span style={{ fontSize: '0.86rem', color: 'var(--ink-2)' }}>LRU Cache (קיבולת {lruCapacity}):</span>
            {lruNodes.map((k) => (
              <button key={k} type="button" class="ll-btn" onClick={() => touchLru(k)}>
                גש ל-<code>{k}</code>
              </button>
            ))}
            <button type="button" class="ll-btn primary" onClick={insertLru}>הכנס פריט חדש</button>
            <button type="button" class="ll-btn" onClick={resetLru}>איפוס</button>
          </div>

          <div class="ll-stage">
            <svg class="ll-svg" viewBox="0 0 620 175" role="img" aria-label="רשימה דו-כיוונית עבור LRU Cache">
              <defs>
                <marker id={`${id}-d-fwd`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--delta)" />
                </marker>
                <marker id={`${id}-d-bwd`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--accent)" />
                </marker>
              </defs>

              <text x="26" y="102" text-anchor="middle" font-size="12" font-family="monospace" fill="var(--ink-3)">null</text>
              <text x="594" y="102" text-anchor="middle" font-size="12" font-family="monospace" fill="var(--ink-3)">null</text>

              {lruNodes.map((key, i) => {
                const x = 68 + i * 130;
                const y = 76;
                return (
                  <g key={key} style={{ cursor: 'pointer' }} onClick={() => touchLru(key)}>
                    {i === 0 && (
                      <text x={x + 44} y="56" text-anchor="middle" font-size="12" font-family="var(--font-ui)" font-weight="700" fill="var(--limit)">
                        Head (הכי עדכני)
                      </text>
                    )}
                    {i === lruNodes.length - 1 && (
                      <text x={x + 44} y="152" text-anchor="middle" font-size="12" font-family="var(--font-ui)" font-weight="700" fill="var(--accent)">
                        Tail (יפונה הבא)
                      </text>
                    )}
                    <rect
                      x={x}
                      y={y}
                      width="88"
                      height="46"
                      rx="10"
                      fill={i === 0 ? 'var(--ok-soft)' : i === lruNodes.length - 1 ? 'var(--accent-soft)' : 'var(--paper)'}
                      stroke={i === 0 ? 'var(--limit)' : i === lruNodes.length - 1 ? 'var(--accent)' : 'var(--ink)'}
                      stroke-width="1.8"
                    />
                    <line x1={x + 22} y1={y} x2={x + 22} y2={y + 46} stroke="var(--rule)" />
                    <line x1={x + 66} y1={y} x2={x + 66} y2={y + 46} stroke="var(--rule)" />
                    <text x={x + 44} y={y + 29} text-anchor="middle" font-size="18" font-weight="700" fill="var(--ink)">{key}</text>

                    {/* forward Next arrow */}
                    {i < lruNodes.length - 1 ? (
                      <line x1={x + 88} y1={y + 15} x2={x + 126} y2={y + 15} stroke="var(--delta)" stroke-width="2" marker-end={`url(#${id}-d-fwd)`} />
                    ) : (
                      <line x1={x + 88} y1={y + 23} x2={572} y2={y + 23} stroke="var(--ink-3)" stroke-width="1.6" />
                    )}

                    {/* backward Prev arrow */}
                    {i > 0 ? (
                      <line x1={x} y1={y + 32} x2={x - 38} y2={y + 32} stroke="var(--accent)" stroke-width="2" marker-end={`url(#${id}-d-bwd)`} />
                    ) : (
                      <line x1={x} y1={y + 23} x2={46} y2={y + 23} stroke="var(--ink-3)" stroke-width="1.6" />
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div class="ll-status">
            <span>{lruMsg}</span>
            <span class="ll-badge o1">Prev + Next · O(1)</span>
          </div>
        </>
      )}
    </div>
  );
}
