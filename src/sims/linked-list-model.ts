/**
 * Pure simulation models for Linked List interactive figures.
 * Kept framework-free so Vitest can verify every invariant and edge case directly.
 */

export interface HeapNode {
  id: number;
  value: number;
  addr: string;
}

const HEAP_POOL = ['0x1040', '0x3A18', '0x20C4', '0x5F08', '0x18B0', '0x44D2', '0x62E0', '0x29A4', '0x710C'];

export function makeHeapNodes(values: number[]): HeapNode[] {
  return values.map((value, idx) => ({
    id: idx + 1,
    value,
    addr: HEAP_POOL[idx % HEAP_POOL.length],
  }));
}

export interface OpResult {
  nodes: HeapNode[];
  hops: number;
  complexity: 'O(1)' | 'O(n)';
  highlightIdx: number | null;
  prevIdx: number | null;
  message: string;
}

export function simPushFront(nodes: HeapNode[], value: number, nextId: number): OpResult {
  const addr = HEAP_POOL[(nextId - 1) % HEAP_POOL.length];
  const created: HeapNode = { id: nextId, value, addr };
  return {
    nodes: [created, ...nodes],
    hops: 1,
    complexity: 'O(1)',
    highlightIdx: 0,
    prevIdx: null,
    message: `PushFront(${value}): newNode.Next = head; head = newNode — קפיצה אחת בלבד (O(1)).`,
  };
}

export function simAppend(nodes: HeapNode[], value: number, nextId: number, hasTail: boolean): OpResult {
  const addr = HEAP_POOL[(nextId - 1) % HEAP_POOL.length];
  const created: HeapNode = { id: nextId, value, addr };
  if (nodes.length === 0) {
    return {
      nodes: [created],
      hops: 1,
      complexity: 'O(1)',
      highlightIdx: 0,
      prevIdx: null,
      message: `Append(${value}): הרשימה ריקה, לכן הצומת החדש הופך ל-head (מקרה קצה, O(1)).`,
    };
  }
  const hops = hasTail ? 1 : nodes.length;
  return {
    nodes: [...nodes, created],
    hops,
    complexity: hasTail ? 'O(1)' : 'O(n)',
    highlightIdx: nodes.length,
    prevIdx: nodes.length - 1,
    message: hasTail
      ? `AddLast(${value}) עם Tail: tail.Next = newNode; tail = newNode — צעד אחד (O(1)).`
      : `Append(${value}) בלי Tail: עברנו ${hops} צמתים עד cur.Next == null ואז חיברנו (O(n)).`,
  };
}

export function simRemoveFirst(nodes: HeapNode[], value: number): OpResult {
  if (nodes.length === 0) {
    return {
      nodes: [],
      hops: 0,
      complexity: 'O(1)',
      highlightIdx: null,
      prevIdx: null,
      message: `RemoveFirst(${value}): הרשימה ריקה — מחזירים null.`,
    };
  }
  if (nodes[0].value === value) {
    return {
      nodes: nodes.slice(1),
      hops: 1,
      complexity: 'O(1)',
      highlightIdx: nodes.length > 1 ? 0 : null,
      prevIdx: null,
      message: `RemoveFirst(${value}): הערך נמצא ב-head! מחזירים head.Next ב-O(1).`,
    };
  }
  for (let i = 1; i < nodes.length; i++) {
    if (nodes[i].value === value) {
      const nextNodes = [...nodes.slice(0, i), ...nodes.slice(i + 1)];
      return {
        nodes: nextNodes,
        hops: i + 1,
        complexity: 'O(n)',
        highlightIdx: i < nextNodes.length ? i : null,
        prevIdx: i - 1,
        message: `RemoveFirst(${value}): אחרי ${i + 1} צמתים תפרנו prev.Next = cur.Next (דילוג על ${value}).`,
      };
    }
  }
  return {
    nodes,
    hops: nodes.length,
    complexity: 'O(n)',
    highlightIdx: null,
    prevIdx: null,
    message: `RemoveFirst(${value}): עברנו על כל ${nodes.length} הצמתים — הערך לא נמצא, הרשימה לא השתנתה.`,
  };
}

/* ---------- In-place iterative reverse trace ---------- */

export type ReversePhase = 'start' | 'saveNext' | 'flip' | 'advancePrev' | 'advanceCurr' | 'done';

export interface ReverseFrame {
  step: number;
  phase: ReversePhase;
  /** next[i] = index of next node, or -1 for null */
  next: number[];
  prev: number;
  curr: number;
  tempNext: number;
  /** 0 = none, 1 = next = curr.Next, 2 = curr.Next = prev, 3 = prev = curr, 4 = curr = next */
  codeLine: 0 | 1 | 2 | 3 | 4;
  caption: string;
}

export function createReverseTrace(values: number[]): ReverseFrame[] {
  const n = values.length;
  const next = values.map((_, i) => (i === n - 1 ? -1 : i + 1));
  let prev = -1;
  let curr = n > 0 ? 0 : -1;
  let tempNext = -1;
  const frames: ReverseFrame[] = [];

  const push = (phase: ReversePhase, codeLine: ReverseFrame['codeLine'], caption: string) => {
    frames.push({
      step: frames.length,
      phase,
      next: [...next],
      prev,
      curr,
      tempNext,
      codeLine,
      caption,
    });
  };

  if (n === 0) {
    push('done', 0, 'רשימה ריקה: curr == null מלכתחילה, הלולאה לא מתבצעת ומחזירים null.');
    return frames;
  }

  push('start', 0, `אתחול: prev = null, curr מצביע לראש הרשימה (${values[0]}).`);

  while (curr !== -1) {
    tempNext = next[curr];
    push(
      'saveNext',
      1,
      tempNext !== -1
        ? `שומרים את המשך הרשימה: next = curr.Next (${values[tempNext]}), כדי שלא יאבד כשנהפוך את החץ.`
        : `שומרים את המשך הרשימה: next = curr.Next (null — זהו הצומת האחרון).`,
    );

    next[curr] = prev;
    push(
      'flip',
      2,
      prev !== -1
        ? `הופכים את ההפניה: curr.Next = prev (כעת ${values[curr]} מצביע אל ${values[prev]}).`
        : `הופכים את ההפניה: curr.Next = prev (כעת ${values[curr]} מצביע אל null — הוא הזנב החדש).`,
    );

    prev = curr;
    push('advancePrev', 3, `מקדמים את prev: prev = curr (כעת prev על ${values[prev]}).`);

    curr = tempNext;
    push(
      'advanceCurr',
      4,
      curr !== -1
        ? `מקדמים את curr: curr = next (עוברים לטפל בצומת ${values[curr]}).`
        : `מקדמים את curr: curr = next (null — סיימנו לעבור על כל הצמתים!).`,
    );
  }

  tempNext = -1;
  push('done', 0, `סיום: הלולאה נעצרת כי curr == null. מחזירים prev (${values[prev]}) כראש החדש!`);
  return frames;
}

/**
 * Simulates the classic pointer-order bug: writing `curr.Next = prev` BEFORE saving `next = curr.Next`.
 * Demonstrates how the rest of the list is severed and lost after the very first node.
 */
export function createBuggyReverseTrace(values: number[]): ReverseFrame[] {
  const n = values.length;
  const next = values.map((_, i) => (i === n - 1 ? -1 : i + 1));
  let prev = -1;
  let curr = n > 0 ? 0 : -1;
  let tempNext = -1;
  const frames: ReverseFrame[] = [];

  const push = (phase: ReversePhase, codeLine: ReverseFrame['codeLine'], caption: string) => {
    frames.push({
      step: frames.length,
      phase,
      next: [...next],
      prev,
      curr,
      tempNext,
      codeLine,
      caption,
    });
  };

  if (n === 0) {
    push('done', 0, 'רשימה ריקה — גם בגרסה השגויה הלולאה לא רצה.');
    return frames;
  }

  push('start', 0, `מצב באג: החלפנו את סדר שורות 1 ו-2! מתחילים עם prev = null, curr = ${values[0]}.`);

  // Step 1 (WRONG ORDER): curr.Next = prev overwrites the forward pointer!
  next[curr] = prev;
  push(
    'flip',
    1,
    n > 1
      ? `⚠️ שורה 1 (באג!): curr.Next = prev — דרסנו את ההפניה אל ${values[1]} לפני ששמרנו אותה! המשך הרשימה אבד.`
      : `שורה 1: curr.Next = prev (null). בצומת יחיד הבאג מוסתר כי אין המשך.`,
  );

  // Step 2: var next = curr.Next reads the ALREADY overwritten value (null)!
  tempNext = next[curr];
  push('saveNext', 2, `⚠️ שורה 2: var next = curr.Next — קורא את הערך הדרוס (null) במקום את הצומת הבא!`);

  prev = curr;
  push('advancePrev', 3, `שורה 3: prev = curr (${values[prev]}).`);

  curr = tempNext;
  push('advanceCurr', 4, `שורה 4: curr = next (null) — הלולאה נעצרת מוקדם מדי!`);

  push(
    'done',
    0,
    n > 1
      ? `❌ כישלון! הלולאה הסתיימה אחרי צומת אחד בלבד (${values[0]} -> null) ו-${n - 1} הצמתים הנותרים נותקו ואבדו.`
      : `סיום: בצומת יחיד יצא במקרה ${values[0]} -> null — לכן תמיד בודקים גם על 2+ צמתים!`,
  );
  return frames;
}

/* ---------- Slow / Fast pointers trace (FindMiddle & Floyd HasCycle) ---------- */

export interface SlowFastFrame {
  step: number;
  slow: number;
  fast: number;
  done: boolean;
  foundCycle: boolean;
  /** 0 = init, 1 = while check, 2 = advance slow & fast, 3 = match / return */
  codeLine: 0 | 1 | 2 | 3;
  caption: string;
}

export function createSlowFastTrace(values: number[], cycleTo: number | null = null): SlowFastFrame[] {
  const n = values.length;
  if (n === 0) {
    return [{ step: 0, slow: -1, fast: -1, done: true, foundCycle: false, codeLine: 3, caption: 'רשימה ריקה — אין צמתים.' }];
  }
  const nextOf = (idx: number): number => {
    if (idx < 0 || idx >= n) return -1;
    if (idx === n - 1) return cycleTo !== null && cycleTo >= 0 && cycleTo < n ? cycleTo : -1;
    return idx + 1;
  };

  let slow = 0;
  let fast = 0;
  const frames: SlowFastFrame[] = [
    {
      step: 0,
      slow,
      fast,
      done: false,
      foundCycle: false,
      codeLine: 0,
      caption: `אתחול: slow ו-fast מתחילים שניהם ב-head (${values[0]}).`,
    },
  ];

  const maxSteps = n * 3 + 4;
  for (let s = 1; s <= maxSteps; s++) {
    const f1 = fast === -1 ? -1 : nextOf(fast);
    if (fast === -1 || f1 === -1) {
      frames.push({
        step: s,
        slow,
        fast,
        done: true,
        foundCycle: false,
        codeLine: 3,
        caption:
          cycleTo === null
            ? `fast הגיע לסוף הרשימה! slow עומד בדיוק באמצע: צומת ${values[slow]}.`
            : `fast הגיע ל-null — אין מעגל ברשימה (return false).`,
      });
      break;
    }
    slow = nextOf(slow);
    fast = nextOf(f1);
    if (cycleTo !== null && fast !== -1 && slow === fast) {
      frames.push({
        step: s,
        slow,
        fast,
        done: true,
        foundCycle: true,
        codeLine: 3,
        caption: `פגישה בצומת ${values[slow]}! ReferenceEquals(slow, fast) == true ⇒ קיים מעגל (return true).`,
      });
      break;
    }
    frames.push({
      step: s,
      slow,
      fast,
      done: false,
      foundCycle: false,
      codeLine: 2,
      caption:
        fast !== -1
          ? `צעד ${s}: slow התקדם צעד אחד אל ${values[slow]}, ו-fast התקדם שני צעדים אל ${values[fast]}.`
          : `צעד ${s}: slow התקדם צעד אחד אל ${values[slow]}, ו-fast הגיע אל null.`,
    });
  }
  return frames;
}
