import katex from 'katex';

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Render a short Hebrew string that may contain ```fenced``` code, `inline code`,
 * $inline$ or $$display$$ math, and **bold** into HTML at build time.
 * Used for question prompts, choices, feedback, workbooks, glossary and <Predict>.
 * Invalid TeX throws, so a broken formula fails the build instead of shipping raw.
 */
export function tex(input: string, where = ''): string {
  // Split out fenced code blocks and inline code first so C# `$""` strings don't trigger KaTeX.
  const segments = input.split(/(```[\w#+-]*\r?\n[\s\S]*?```|`[^`\n]+`)/g);
  return segments
    .map((seg) => {
      if (seg.startsWith('```') && seg.endsWith('```') && seg.length > 6) {
        const inner = seg.replace(/^```[\w#+-]*\r?\n/, '').replace(/\r?\n?```$/, '');
        return `<pre class="code-block"><code>${escapeHtml(inner)}</code></pre>`;
      }
      if (seg.startsWith('`') && seg.endsWith('`') && seg.length > 2) {
        return `<code class="ltr">${escapeHtml(seg.slice(1, -1))}</code>`;
      }
      const parts = seg.split(/(\$\$[^$]+\$\$|\$[^$]+\$)/g);
      return parts
        .map((part) => {
          if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
            return renderMath(part.slice(2, -2), true, where);
          }
          if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
            return renderMath(part.slice(1, -1), false, where);
          }
          return escapeHtml(part).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
        })
        .join('');
    })
    .join('');
}

function renderMath(src: string, display: boolean, where: string): string {
  // KaTeX reads a lone `\` before a newline or an `&` as a space, so a multi-line formula silently becomes one
  // long row (unimech 4.1 lost every `\\` to a shell heredoc that collapsed them)
  if (/(^|[^\\])\\(?:[ \t]*\r?\n|[ \t]+&)/.test(src)) {
    throw new Error(`a row of ${JSON.stringify(src)}${where ? ` in ${where}` : ''} ends in a single \\: a row break is \\\\`);
  }
  try {
    return katex.renderToString(src, { displayMode: display, throwOnError: true, strict: 'error' });
  } catch (err) {
    throw new Error(`KaTeX rejected ${JSON.stringify(src)}${where ? ` in ${where}` : ''}: ${(err as Error).message}`);
  }
}
