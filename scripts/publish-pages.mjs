#!/usr/bin/env node
import { execFileSync } from 'node:child_process';

const SITE_URL = 'https://lobovit.github.io/org-editor/';

function git(args, options = {}) {
  return execFileSync('git', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    ...options,
  }).trim();
}

function fail(message) {
  throw new Error(message);
}

function validate() {
  if (git(['status', '--porcelain'])) {
    fail('The working tree is not clean. Commit or stash your changes before publishing.');
  }

  const branch = git(['rev-parse', '--abbrev-ref', 'HEAD']);
  if (branch !== 'main') {
    fail(`Publish from main, not ${branch}.`);
  }

  try {
    git(['fetch', 'origin', 'main']);
  } catch {
    fail('Could not fetch origin/main. Check the remote and network connection.');
  }

  const ahead = Number(git(['rev-list', '--count', 'origin/main..HEAD']));
  const behind = Number(git(['rev-list', '--count', 'HEAD..origin/main']));

  if (behind > 0) {
    fail('Local main is behind origin/main. Pull or rebase before publishing.');
  }
  if (ahead === 0) {
    fail(
      'No new commits to publish. Push a commit or run the Pages workflow manually from GitHub Actions.',
    );
  }

  return ahead;
}

try {
  const mode = process.argv[2];

  if (mode === '--check') {
    const ahead = validate();
    console.log(`Ready to publish ${ahead} commit(s) to ${SITE_URL}`);
  } else if (mode === '--push') {
    validate();
    execFileSync('git', ['push', 'origin', 'main'], { stdio: 'inherit' });
    console.log(`Pushed. CI runs first; Pages deploys to ${SITE_URL} after CI succeeds.`);
  } else {
    fail('Usage: node scripts/publish-pages.mjs --check|--push');
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
