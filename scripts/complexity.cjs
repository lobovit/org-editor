#!/usr/bin/env node
/*
 * Cognitive-complexity heuristic (SonarSource-inspired) for the TypeScript
 * code in src/. It is intentionally lightweight: it counts decision points,
 * nesting and logical operators so we can spot functions that are getting
 * hard to reason about. It is not a replacement for a full linter.
 *
 * Usage:
 *   node scripts/complexity.cjs                 # report top functions
 *   node scripts/complexity.cjs --top=40        # more rows
 *   node scripts/complexity.cjs --max=15 --check # fail if anything exceeds 15
 */
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'src');
const DEFAULT_MAX = 15;
const DEFAULT_TOP = 25;

const args = process.argv.slice(2);
const check = args.includes('--check');
const maxArg = args.find((arg) => arg.startsWith('--max='));
const topArg = args.find((arg) => arg.startsWith('--top='));
const maxScore = maxArg ? Number.parseInt(maxArg.split('=')[1], 10) : DEFAULT_MAX;
const top = topArg ? Number.parseInt(topArg.split('=')[1], 10) : DEFAULT_TOP;

function collectFiles(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, out);
    } else if (entry.isFile() && (full.endsWith('.ts') || full.endsWith('.vue'))) {
      if (!full.endsWith('.d.ts')) {
        out.push(full);
      }
    }
  }
  return out;
}

function sourceBlocks(file) {
  const content = fs.readFileSync(file, 'utf8');
  if (!file.endsWith('.vue')) {
    return [
      {
        sourceFile: ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS),
        lineOffset: 0,
      },
    ];
  }

  const blocks = [];
  const scriptRegex = /<script\b[^>]*\blang="ts"[^>]*>([\s\S]*?)<\/script>/g;
  let match;
  while ((match = scriptRegex.exec(content)) !== null) {
    const script = match[1];
    const startIndex = content.indexOf(script, match.index);
    const lineOffset = (content.slice(0, startIndex).match(/\n/g) || []).length;
    blocks.push({
      sourceFile: ts.createSourceFile(file, script, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS),
      lineOffset,
    });
  }
  return blocks;
}

function complexityOf(node, nesting, root, stats) {
  let score = 0;
  if (node !== root && ts.isFunctionLike(node)) {
    return 0;
  }
  if (ts.isIfStatement(node)) {
    score += 1 + nesting;
    score += complexityOf(node.expression, nesting, root, stats);
    score += complexityOf(node.thenStatement, nesting + 1, root, stats);
    if (node.elseStatement) {
      const elseNesting = ts.isIfStatement(node.elseStatement) ? nesting : nesting + 1;
      score += complexityOf(node.elseStatement, elseNesting, root, stats);
    }
    return score;
  }
  if (
    ts.isForStatement(node) ||
    ts.isForInStatement(node) ||
    ts.isForOfStatement(node) ||
    ts.isWhileStatement(node) ||
    ts.isDoStatement(node)
  ) {
    score += 1 + nesting;
    ts.forEachChild(node, (child) => {
      score += complexityOf(child, nesting + 1, root, stats);
    });
    return score;
  }
  if (ts.isSwitchStatement(node)) {
    score += 1 + nesting;
    ts.forEachChild(node, (child) => {
      if (ts.isCaseClause(child) || ts.isDefaultClause(child)) {
        stats.cases += 1;
        ts.forEachChild(child, (statement) => {
          score += complexityOf(statement, nesting + 1, root, stats);
        });
      } else {
        score += complexityOf(child, nesting, root, stats);
      }
    });
    return score;
  }
  if (ts.isCatchClause(node)) {
    score += 1 + nesting;
    ts.forEachChild(node, (child) => {
      score += complexityOf(child, nesting + 1, root, stats);
    });
    return score;
  }
  if (ts.isConditionalExpression(node)) {
    score += 1 + nesting;
    ts.forEachChild(node, (child) => {
      score += complexityOf(child, nesting + 1, root, stats);
    });
    return score;
  }
  if (ts.isBinaryExpression(node)) {
    const operator = node.operatorToken.kind;
    if (
      operator === ts.SyntaxKind.AmpersandAmpersandToken ||
      operator === ts.SyntaxKind.BarBarToken ||
      operator === ts.SyntaxKind.QuestionQuestionToken
    ) {
      score += 1;
    }
  }
  ts.forEachChild(node, (child) => {
    score += complexityOf(child, nesting, root, stats);
  });
  return score;
}

function functionName(node, sourceFile) {
  if (node.name) {
    return node.name.getText(sourceFile);
  }
  const parent = node.parent;
  if (parent) {
    if (ts.isVariableDeclaration(parent) && ts.isIdentifier(parent.name)) {
      return parent.name.text;
    }
    if (ts.isPropertyAssignment(parent)) {
      return `${parent.name.getText(sourceFile)}()`;
    }
    if (ts.isPropertyDeclaration(parent)) {
      return parent.name.getText(sourceFile);
    }
  }
  if (node.kind === ts.SyntaxKind.Constructor) {
    return 'constructor';
  }
  return `<${ts.SyntaxKind[node.kind]}>`;
}

const results = [];
for (const file of collectFiles(SRC_DIR, [])) {
  for (const { sourceFile, lineOffset } of sourceBlocks(file)) {
    const functions = [];
    const visit = (node) => {
      if (ts.isFunctionLike(node)) {
        functions.push(node);
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);

    for (const fn of functions) {
      if (!fn.body) {
        continue;
      }
      const stats = { cases: 0 };
      const score = complexityOf(fn.body, 0, fn.body, stats);
      const startLine =
        sourceFile.getLineAndCharacterOfPosition(fn.getStart(sourceFile)).line + 1 + lineOffset;
      const endLine = sourceFile.getLineAndCharacterOfPosition(fn.getEnd()).line + 1 + lineOffset;
      results.push({
        file: path.relative(ROOT, file).replace(/\\/g, '/'),
        name: functionName(fn, sourceFile),
        line: startLine,
        lines: endLine - startLine + 1,
        score,
      });
    }
  }
}

results.sort((a, b) => b.score - a.score || b.lines - a.lines);
const rows = results.slice(0, top);
const width = Math.max(...rows.map((row) => row.score.toString().length), 3);
for (const row of rows) {
  console.log(
    `${row.score.toString().padStart(width)}  ${`${row.lines}L`.padStart(5)}  ${`${row.file}:${row.line}`.padEnd(42)} ${row.name}`,
  );
}

const worst = results[0];
if (worst) {
  console.log(
    `\nHighest cognitive complexity: ${worst.score} (${worst.name}, ${worst.file}:${worst.line})`,
  );
}

if (check) {
  const offenders = results.filter((row) => row.score > maxScore);
  if (offenders.length > 0) {
    console.error(`\n${offenders.length} function(s) exceed the maximum of ${maxScore}:`);
    for (const row of offenders) {
      console.error(`  ${row.score}  ${row.file}:${row.line}  ${row.name}`);
    }
    process.exit(1);
  }
  console.log(`\nAll functions are at or below the maximum complexity of ${maxScore}.`);
}
