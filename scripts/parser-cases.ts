import { renderOrg } from '../src/org/index';
import { welcomeEn, welcomePt } from '../src/data/welcome';
import { cheatsheetEn, cheatsheetPt } from '../src/data/cheatsheet';
import { orgExamples } from '../src/data/examples';
import { cvOrg } from '../e2e/fixtures/cv';

const cases: [string, string][] = [
  ['unterminated src block', '#+BEGIN_SRC js\nconst x = 1;\n'],
  ['dangling property drawer', ':PROPERTIES:\n:FOO: bar\n'],
  ['name keyword without node', '#+NAME: x\n'],
  ['results keyword at EOF', '#+RESULTS:\n'],
  ['unterminated latex block', '\\begin{equation}\nx + y\n'],
  ['begin/end mismatch', '#+BEGIN_QUOTE\nhello\n#+END_EXAMPLE\n'],
  ['nested list', '- a\n  - b\n    - c\n'],
  ['table', '| a | b |\n|---+---|\n| 1 | 2 |\n'],
  ['headline with todo/tags', '* TODO Foo [#A] :a:b:\nbody\n'],
  ['footnote inline', 'text[fn::note]\n'],
  ['welcome sample (en)', welcomeEn],
  ['welcome sample (pt)', welcomePt],
  ['cheatsheet sample (en)', cheatsheetEn],
  ['cheatsheet sample (pt)', cheatsheetPt],
  ['moderncv resume', cvOrg],
];

for (const example of orgExamples) {
  cases.push([`example ${example.id}`, example.content]);
}

let failed = 0;

for (const [name, input] of cases) {
  const start = Date.now();
  try {
    const { html, doc } = renderOrg(input);
    const ms = Date.now() - start;
    if (doc.error) {
      failed += 1;
      console.log(`FAIL (error) ${name}: ${doc.error.message}`);
    } else if (ms > 2000) {
      failed += 1;
      console.log(`FAIL (slow) ${name}: ${ms}ms`);
    } else {
      console.log(`ok ${name} — ${ms}ms, ${html.length} bytes`);
    }
  } catch (err) {
    failed += 1;
    console.log(`FAIL (threw) ${name}: ${(err as Error).message}`);
  }
}

if (failed > 0) {
  throw new Error(`${failed} parser case(s) failed`);
}
console.log('\nAll parser cases passed');
