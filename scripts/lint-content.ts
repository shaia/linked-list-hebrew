/**
 * Content lint for the Linked Lists in C# living book.
 * Validates YAML schemas, KaTeX formulas, course-map objectives, question coverage,
 * misconception links, glossary references, figure/step ids, and chapter summaries.
 */

import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'yaml';
import { allObjectives, chapters, lessonOrder } from '../src/course.ts';
import { tex } from '../src/lib/tex.ts';
import { bankSchema, glossarySchema, misconceptionSchema, videoSchema, workbookSchema } from '../src/lib/schemas.ts';

const ROOT = join(import.meta.dirname, '..');
const CONTENT = join(ROOT, 'src/content');
const problems: string[] = [];
const fail = (where: string, msg: string) => {
  problems.push(`${where}: ${msg}`);
};

const walk = (dir: string): string[] =>
  statSync(dir, { throwIfNoEntry: false })
    ? readdirSync(dir).flatMap((f) => {
        const p = join(dir, f);
        return statSync(p).isDirectory() ? walk(p) : [p];
      })
    : [];

const rel = (p: string) => relative(ROOT, p).replaceAll('\\', '/');

const yamlFile = <T>(p: string): T => {
  try {
    return parse(readFileSync(p, 'utf8')) as T;
  } catch (e) {
    fail(rel(p), `YAML does not parse: ${(e as Error).message.split('\n')[0]}`);
    return null as T;
  }
};

const schemaCheck = (
  file: string,
  schema: { safeParse: (x: unknown) => { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } } },
  data: unknown,
) => {
  const r = schema.safeParse(data);
  if (!r.success) for (const i of r.error!.issues.slice(0, 8)) fail(file, `schema: ${i.path.join('.')}: ${i.message}`);
};

const yamlDir = <T>(name: string): (T & { file: string })[] =>
  walk(join(CONTENT, name))
    .filter((f) => f.endsWith('.yaml'))
    .flatMap((f) => (yamlFile<T[]>(f) ?? []).map((e) => ({ ...e, file: rel(f) })));

interface Choice {
  text: string;
  correct?: boolean;
  feedback: string;
  misconception?: string;
}
interface Question {
  id: string;
  type: string;
  objectives: string[];
  qualitative?: boolean;
  level?: string;
  prompt: string;
  choices?: Choice[];
  reasons?: Choice[];
  commonWrong?: { misconception?: string; feedback: string }[];
  wrong?: { misconception?: string; feedback: string }[];
  parts?: {
    label: string;
    type: string;
    points: number;
    objectives?: string[];
    choices?: Choice[];
    reasons?: Choice[];
    rubric?: { text: string }[];
    solution?: { kind: string; text: string }[];
  }[];
  [k: string]: unknown;
}

const lessons = walk(join(CONTENT, 'lessons'))
  .filter((f) => f.endsWith('.mdx'))
  .map((file) => {
    const raw = readFileSync(file, 'utf8');
    const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
    if (!m) {
      fail(rel(file), 'no frontmatter');
      return null;
    }
    const fm = parse(m[1]) as {
      id: string;
      objectives: { id: string; text: string }[];
      figures?: string[];
      order: number;
    };
    return {
      file: rel(file),
      id: fm.id,
      objectives: fm.objectives.map((o) => o.id),
      objectiveTexts: fm.objectives.map((o) => o.text),
      figures: fm.figures ?? [],
      order: fm.order,
      body: m[2],
    };
  })
  .filter((l): l is NonNullable<typeof l> => l !== null);

const banks = walk(join(CONTENT, 'questions'))
  .filter((f) => f.endsWith('.yaml'))
  .map((f) => ({ file: rel(f), data: yamlFile<{ chapter: number; questions: Question[] }>(f) }));
for (const b of banks) schemaCheck(b.file, bankSchema, b.data);
const questions = banks.flatMap((b) => (b.data?.questions ?? []).map((q) => ({ q, file: b.file })));

const misconceptions = yamlDir<{ id: string; title: string; belief: string; truth: string; remedy: { lesson: string; anchor?: string } }>('misconceptions');
const glossary = yamlDir<{ id: string; term: string; definition: string; symbol?: string }>('glossary');
const videos = yamlDir<{ id: string }>('videos');
const workbooks = walk(join(CONTENT, 'workbook'))
  .filter((f) => f.endsWith('.yaml'))
  .map((f) => ({ file: rel(f), data: yamlFile<unknown>(f) }));
const summaries = walk(join(CONTENT, 'summaries'))
  .filter((f) => /^ch\d+\.mdx$/.test(f.split(/[\\/]/).pop() ?? ''))
  .map((f) => ({ file: rel(f), chapter: Number(f.match(/ch(\d+)\.mdx$/)![1]), body: readFileSync(f, 'utf8') }));

for (const [list, schema] of [
  [misconceptions, misconceptionSchema],
  [glossary, glossarySchema],
  [videos, videoSchema],
] as const) {
  for (const { file, ...e } of list as { file: string; id?: string }[]) schemaCheck(`${file} ${e.id ?? ''}`, schema, e);
}
for (const w of workbooks) schemaCheck(w.file, workbookSchema, w.data);

const texCheck = (where: string, text: unknown, field: string) => {
  if (typeof text !== 'string') return;
  try {
    tex(text, field);
  } catch (e) {
    fail(where, (e as Error).message);
  }
};

for (const m of misconceptions) {
  if (m.title?.includes('$')) fail(`${m.file} ${m.id}`, 'misconception title must be plain text');
  texCheck(`${m.file} ${m.id}`, m.belief, `${m.id}.belief`);
  texCheck(`${m.file} ${m.id}`, m.truth, `${m.id}.truth`);
}
for (const g of glossary) {
  texCheck(`${g.file} ${g.id}`, g.definition, `${g.id}.definition`);
  if (g.symbol) texCheck(`${g.file} ${g.id}`, `$${g.symbol}$`, `${g.id}.symbol`);
}

const lessonById = new Map(lessons.map((l) => [l.id, l]));
const planned = new Map(lessonOrder.map((l) => [l.id, l]));
const objectiveIds = new Set(allObjectives.map((o) => o.id));
const mcIds = new Set(misconceptions.map((m) => m.id));
const glossaryIds = new Set(glossary.map((g) => g.id));

const seenQ = new Set<string>();
const detectedMc = new Set<string>();
const TEXT_KEYS = new Set(['prompt', 'text', 'feedback', 'explanation', 'correctFeedback', 'wrongFeedback', 'reasonPrompt', 'title', 'help', 'label', 'answerTex']);
const texStrings = (x: unknown, path: string, out: [string, string][] = []): [string, string][] => {
  if (Array.isArray(x)) x.forEach((v, i) => texStrings(v, `${path}[${i}]`, out));
  else if (x && typeof x === 'object') {
    for (const [k, v] of Object.entries(x)) {
      if (typeof v === 'string' && TEXT_KEYS.has(k)) out.push([`${path}.${k}`, v]);
      else if (k === 'hints' && Array.isArray(v)) v.forEach((h, i) => out.push([`${path}.hints[${i}]`, String(h)]));
      else if (typeof v === 'object') texStrings(v, `${path}.${k}`, out);
    }
  }
  return out;
};

for (const { q, file } of questions) {
  const w = `${file} ${q.id}`;
  if (seenQ.has(q.id)) fail(w, 'duplicate question id');
  seenQ.add(q.id);
  for (const [where, text] of texStrings(q, q.id)) texCheck(w, text, where);

  const units = q.type === 'exam' ? (q.parts ?? []) : [q];
  for (const u of units) {
    for (const o of u.objectives ?? []) {
      if (!objectiveIds.has(o)) fail(w, `unknown objective ${o}`);
    }
    const choices = [...(u.choices ?? []), ...(u.reasons ?? [])];
    for (const c of choices) {
      if (c.misconception) {
        if (!mcIds.has(c.misconception)) fail(w, `unknown misconception ${c.misconception}`);
        detectedMc.add(c.misconception);
      }
      if (!c.feedback?.trim()) fail(w, `choice "${c.text}" has no feedback`);
    }
    if (u.type === 'mc' || u.type === 'twotier') {
      if ((u.choices ?? []).filter((c) => c.correct).length !== 1) fail(w, 'needs exactly one correct choice');
    }
    if (u.type === 'twotier') {
      if ((u.reasons ?? []).filter((c) => c.correct).length !== 1) fail(w, 'needs exactly one correct reason');
    }
  }
  if (q.type === 'exam') {
    const total = (q.parts ?? []).reduce((s, p) => s + p.points, 0);
    if (total !== 25) fail(w, `exam parts add up to ${total} (expected 25)`);
  }
}

for (const c of chapters) {
  for (const l of c.lessons) {
    const own = questions.filter(({ q }) => q.id.startsWith(`Q-${l.id}-`)).map(({ q }) => q);
    for (const { id: o } of l.objectives) {
      const qs = own.filter((q) => q.objectives.includes(o));
      if (qs.length < 3) fail(`ch${c.n}`, `objective ${o} has ${qs.length} questions (needs ≥ 3)`);
    }
  }
  const review = questions.filter(({ q }) => q.id.startsWith(`Q-${c.n}-review-`));
  if (review.length < 10) fail(`ch${c.n}`, `chapter ${c.n} has ${review.length} review questions (needs ≥ 10)`);
  const exams = questions.filter(({ q }) => q.type === 'exam' && q.id.startsWith(`Q-${c.n}-exam-`));
  if (exams.length < 2) fail(`ch${c.n}`, `chapter ${c.n} has ${exams.length} exam questions (needs ≥ 2)`);
}

for (const m of misconceptions) {
  if (!detectedMc.has(m.id)) fail(m.file, `${m.id} is not detected by any distractor`);
  const target = lessonById.get(m.remedy.lesson);
  if (!target) fail(m.file, `${m.id} points to missing lesson ${m.remedy.lesson}`);
  else if (m.remedy.anchor && !target.figures.includes(m.remedy.anchor) && !target.body.includes(`id="${m.remedy.anchor}"`)) {
    fail(m.file, `${m.id} anchor #${m.remedy.anchor} not found in lesson ${m.remedy.lesson}`);
  }
}

for (const l of lessons) {
  const plan = planned.get(l.id);
  if (!plan) fail(l.file, `lesson ${l.id} not in src/course.ts`);
  else {
    const want = plan.objectives.map((o) => `${o.id} ${o.text}`).join('\n');
    const have = l.objectives.map((o, i) => `${o} ${l.objectiveTexts[i]}`).join('\n');
    if (want !== have) fail(l.file, `objectives differ from src/course.ts`);
  }
  const spreadFigs = [...l.body.matchAll(/<Spread[\s\S]*?\bfig="([^"]+)"/g)].map((m) => m[1]);
  for (const f of spreadFigs) if (!l.figures.includes(f)) fail(l.file, `figure ${f} missing from frontmatter figures`);
  for (const m of l.body.matchAll(/<Step\s+fig="([^"]+)"/g)) {
    if (!spreadFigs.includes(m[1])) fail(l.file, `<Step fig="${m[1]}"> references unknown figure`);
  }
  for (const m of l.body.matchAll(/<Term\s+id="([^"]+)"/g)) {
    if (!glossaryIds.has(m[1])) fail(l.file, `<Term id="${m[1]}"> not in glossary`);
  }
  for (const m of l.body.matchAll(/<Check[\s\S]*?ids=\{\[([^\]]*)\]\}/g)) {
    for (const id of m[1].match(/'([^']+)'/g) ?? []) {
      const qid = id.slice(1, -1);
      if (!seenQ.has(qid)) fail(l.file, `<Check> asks for unknown question ${qid}`);
    }
  }
}

const SUMMARY_SECTIONS = ['הרעיון הגדול', 'מה חייבים לזכור', 'טעויות נפוצות', 'איך פותרים', 'רשימת בדיקה לפני מבחן'];
for (const sm of summaries) {
  const headings = [...sm.body.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
  for (const h of SUMMARY_SECTIONS) {
    if (!headings.includes(h)) fail(sm.file, `missing section "## ${h}"`);
  }
  for (const m of sm.body.matchAll(/<LessonLink\s+id="([^"]+)"(?:\s+anchor="([^"]+)")?/g)) {
    const target = lessonById.get(m[1]);
    if (!target) fail(sm.file, `<LessonLink id="${m[1]}"> not found`);
    else if (m[2] && !target.body.includes(`id="${m[2]}"`) && !target.figures.includes(m[2])) {
      fail(sm.file, `<LessonLink id="${m[1]}" anchor="${m[2]}"> anchor not found`);
    }
  }
}

// Verify root Jupyter notebook and public download copy exist, parse cleanly, and stay byte-identical.
const nbRoot = join(ROOT, 'linked_lists_csharp_notebook_he.ipynb');
const nbPublic = join(ROOT, 'public/notebooks/linked_lists_csharp_notebook_he.ipynb');
try {
  const rawRoot = readFileSync(nbRoot);
  const rawPublic = readFileSync(nbPublic);
  const parsed = JSON.parse(rawRoot.toString('utf8')) as { nbformat?: number; cells?: unknown[] };
  if (parsed.nbformat !== 4 || !Array.isArray(parsed.cells) || parsed.cells.length === 0) {
    fail('linked_lists_csharp_notebook_he.ipynb', 'invalid nbformat 4 notebook structure');
  }
  const h1 = createHash('sha256').update(rawRoot).digest('hex');
  const h2 = createHash('sha256').update(rawPublic).digest('hex');
  if (h1 !== h2) {
    fail('public/notebooks/linked_lists_csharp_notebook_he.ipynb', 'out of sync with root notebook (run npm run sync:notebook)');
  }
} catch (e) {
  fail('linked_lists_csharp_notebook_he.ipynb', `notebook check failed: ${(e as Error).message}`);
}

if (problems.length) {
  console.error(`lint-content: ${problems.length} problem(s)\n`);
  for (const p of problems) console.error(`  ✗ ${p}`);
  process.exit(1);
}
console.log(
  `lint-content: ok (${lessons.length} lessons, ${questions.length} questions, ${misconceptions.length} misconceptions, ${glossary.length} terms, ${summaries.length} summaries)`,
);
