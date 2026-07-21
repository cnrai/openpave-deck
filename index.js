#!/usr/bin/env node
/**
 * openpave-deck — PAVE Design System HTML slide deck generator.
 *
 * Thin proxy that delegates to the deck CLI in the C&R repo.
 * The actual generator lives at src/cli/deck.js (which routes to deck-pave.js).
 *
 * Usage:
 *   node index.js generate -i content.json -o deck.html --open
 *   node index.js sample -o sample.json
 *   node index.js list-bg
 *   node index.js light generate -i content.json -o deck.html --open
 */

const { execSync } = require('child_process');
const path = require('path');

// Resolve the deck CLI in the C&R repo
const REPO_ROOT = path.resolve(__dirname, '../../../git');
const DECK_CLI = path.join(REPO_ROOT, 'src/cli/deck.js');

const args = process.argv.slice(2);
const command = args[0];

function run(cmdArgs) {
  try {
    const result = execSync(`node "${DECK_CLI}" ${cmdArgs.join(' ')}`, {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      maxBuffer: 50 * 1024 * 1024,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    process.stdout.write(result);
  } catch (err) {
    if (err.stdout) process.stdout.write(err.stdout);
    if (err.stderr) process.stderr.write(err.stderr);
    process.exit(err.status || 1);
  }
}

// Route commands to the CLI
if (!command || command === '--help' || command === '-h') {
  console.log(`openpave-deck — PAVE Design System slide deck generator

Usage:
  node index.js generate -i content.json -o deck.html --open
  node index.js sample -o sample.json
  node index.js list-bg
  node index.js light generate -i content.json -o deck.html --open

Commands:
  generate    Generate an HTML slide deck from a content JSON file (PAVE theme)
  sample      Output a sample content JSON to get started
  list-bg     List available background images
  light       Generate an HTML slide deck using the C&R light theme

Options:
  -i, --input <file>       Content JSON file (required for generate)
  -o, --output <file>      Output HTML path
  --pave-logo <path>       PAVE logo override
  --cnr-logo <path>        C&R logo override
  --client-logo <path>     Client logo for logo bar
  --open                   Open in browser after generation
`);
} else {
  run(args);
}
