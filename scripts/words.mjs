// Lists every sentence the app can show, in English and Hindi. `node scripts/words.mjs` prints them, tests use collect().
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { parse } = createRequire(import.meta.url)('next/dist/compiled/babel/parser');

/** `${n} days` becomes "{0} days", so one entry fits every number. */
const pattern = (n) => (n.type === 'StringLiteral' ? n.value : n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? `{${i}}` : '')).join(''));
const isText = (n) => n?.type === 'StringLiteral' || n?.type === 'TemplateLiteral';
/** The text or, for `one ? 'day' : 'days'`, both texts. */
const texts = (n) => (isText(n) ? [pattern(n)] : n?.type === 'ConditionalExpression' ? [...texts(n.consequent), ...texts(n.alternate)] : n?.type === 'LogicalExpression' ? [...texts(n.left), ...texts(n.right)] : []);

export function collect(root = '.') {
  const found = new Map();
  const files = [...readdirSync(`${root}/app/ui`).filter((f) => f.endsWith('.tsx')).map((f) => `app/ui/${f}`), 'lib/explain.ts', 'lib/reply.ts', 'lib/client.ts', 'lib/phone.ts'];
  const add = (en, hi, where) => en.forEach((e, i) => { if (/\p{L}/u.test(e.replace(/\{\d\}/g, '')) && !found.has(e)) found.set(e, { en: e, hi: hi[i] ?? hi[0] ?? '', where }); });
  for (const file of files) {
    const walk = (n) => {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) return n.forEach(walk);
      if (n.type === 'CallExpression' && n.callee.name === 't' && n.arguments.length === 2) add(texts(n.arguments[1]), texts(n.arguments[0]), file);
      if (n.type === 'CallExpression' && n.callee.name === 'say' && n.arguments.length === 1) add(texts(n.arguments[0]), [''], file);
      if (n.type === 'ObjectExpression') {
        const at = (k) => n.properties.find((p) => p.key?.name === k)?.value;
        if (at('hi') && at('en')) add(texts(at('en')), texts(at('hi')), file);
      }
      for (const k in n) if (k !== 'loc') walk(n[k]);
    };
    walk(parse(readFileSync(`${root}/${file}`, 'utf8'), { sourceType: 'module', plugins: ['typescript', 'jsx'] }).program);
  }
  for (const s of JSON.parse(readFileSync(`${root}/lib/samples.json`, 'utf8'))) for (const k of ['headline', 'todo', 'item', 'question']) add([s.info[k].en], [s.info[k].hi], 'samples');
  // Questions about a real letter are translated whole, because the word order changes.
  return [...found.values()].filter((x) => x.en !== 'Do you have {0}{1}?');
}
if (/[\\/]words\.mjs$/.test(process.argv[1] ?? '')) for (const x of collect()) console.log(x.where.replace('app/ui/', ''), '|', x.en, '|', x.hi);
