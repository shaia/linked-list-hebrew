import { describe, expect, it } from 'vitest';
import {
  createBuggyReverseTrace,
  createReverseTrace,
  createSlowFastTrace,
  makeHeapNodes,
  simAppend,
  simPushFront,
  simRemoveFirst,
} from '../../src/sims/linked-list-model';
import { tex } from '../../src/lib/tex';

describe('linked-list-model operations', () => {
  it('PushFront inserts at head in O(1) with 1 hop', () => {
    const start = makeHeapNodes([2, 3]);
    const res = simPushFront(start, 1, 99);
    expect(res.nodes.map((n) => n.value)).toEqual([1, 2, 3]);
    expect(res.complexity).toBe('O(1)');
    expect(res.hops).toBe(1);
  });

  it('Append without Tail traverses all n nodes (O(n)), with Tail takes 1 hop (O(1))', () => {
    const start = makeHeapNodes([1, 2, 3, 4]);
    const noTail = simAppend(start, 5, 10, false);
    expect(noTail.nodes.map((n) => n.value)).toEqual([1, 2, 3, 4, 5]);
    expect(noTail.complexity).toBe('O(n)');
    expect(noTail.hops).toBe(4);

    const withTail = simAppend(start, 5, 10, true);
    expect(withTail.nodes.map((n) => n.value)).toEqual([1, 2, 3, 4, 5]);
    expect(withTail.complexity).toBe('O(1)');
    expect(withTail.hops).toBe(1);
  });

  it('RemoveFirst handles empty, head, middle, and missing values', () => {
    expect(simRemoveFirst([], 1).nodes).toEqual([]);

    const start = makeHeapNodes([1, 2, 3, 4]);
    const rmHead = simRemoveFirst(start, 1);
    expect(rmHead.nodes.map((n) => n.value)).toEqual([2, 3, 4]);
    expect(rmHead.complexity).toBe('O(1)');

    const rmMid = simRemoveFirst(rmHead.nodes, 3);
    expect(rmMid.nodes.map((n) => n.value)).toEqual([2, 4]);

    const rmMissing = simRemoveFirst(rmMid.nodes, 999);
    expect(rmMissing.nodes.map((n) => n.value)).toEqual([2, 4]);
  });
});

describe('createReverseTrace', () => {
  it('reverses [1, 2, 3, 4, 5] completely in-place and returns prev = 4 (value 5)', () => {
    const frames = createReverseTrace([1, 2, 3, 4, 5]);
    const last = frames[frames.length - 1];
    expect(last.phase).toBe('done');
    expect(last.curr).toBe(-1);
    expect(last.prev).toBe(4);
    expect(last.next).toEqual([-1, 0, 1, 2, 3]);
  });

  it('handles empty list and single-node edge cases cleanly', () => {
    const empty = createReverseTrace([]);
    expect(empty).toHaveLength(1);
    expect(empty[0].prev).toBe(-1);

    const single = createReverseTrace([42]);
    const last = single[single.length - 1];
    expect(last.prev).toBe(0);
    expect(last.next).toEqual([-1]);
  });
});

describe('createSlowFastTrace', () => {
  it('finds middle of odd and even lists', () => {
    const odd = createSlowFastTrace([1, 2, 3, 4, 5], null);
    expect(odd[odd.length - 1].slow).toBe(2); // value 3
    expect(odd[odd.length - 1].foundCycle).toBe(false);

    const even = createSlowFastTrace([10, 20, 30, 40], null);
    expect(even[even.length - 1].slow).toBe(2); // value 30 (second middle)
  });

  it('detects cycle when back-edge exists and reports no cycle otherwise', () => {
    const cyclic = createSlowFastTrace([1, 2, 3, 4, 5], 1);
    const last = cyclic[cyclic.length - 1];
    expect(last.done).toBe(true);
    expect(last.foundCycle).toBe(true);
    expect(last.slow).toBe(last.fast);

    const acyclic = createSlowFastTrace([1, 2, 3, 4, 5], null);
    expect(acyclic[acyclic.length - 1].foundCycle).toBe(false);
    expect(acyclic[acyclic.length - 1].codeLine).toBe(3);
  });
});

describe('createBuggyReverseTrace', () => {
  it('demonstrates list loss when curr.Next = prev runs before saving next', () => {
    const frames = createBuggyReverseTrace([1, 2, 3, 4]);
    const last = frames[frames.length - 1];
    expect(last.phase).toBe('done');
    expect(last.prev).toBe(0); // stopped after only 1 node!
    expect(last.curr).toBe(-1);
    expect(last.next[0]).toBe(-1); // severed from node 1
  });
});

describe('tex() code & math rendering', () => {
  it('renders inline code with LTR isolation and preserves C# interpolated $ strings', () => {
    const html = tex('בדקו `$"Count={n}"` וסיבוכיות $O(n)$.');
    expect(html).toContain('<code class="ltr">$&quot;Count={n}&quot;</code>');
    expect(html).toContain('katex');
    expect(html).not.toContain('`');
  });

  it('renders fenced C# code blocks into <pre><code>', () => {
    const html = tex('```csharp\nNode<int>? head = null;\n```');
    expect(html).toContain('<pre class="code-block"><code>Node&lt;int&gt;? head = null;</code></pre>');
  });
});
