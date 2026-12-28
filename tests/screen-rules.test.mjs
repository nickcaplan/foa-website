// The design rules (qa/design-rules.md) checked against the built site.
//
// Runs inside the existing verify job, after the build, so it needs no new
// workflow: the pages that pass today must keep passing. Routes with an open
// finding are not listed here yet; each one is added when it is fixed.

import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { audit } from '../qa/screen-rules.mjs';
import { serveDist, ROUTES } from '../qa/screen-rules-site.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');

test('the built site passes the design rules', async (t) => {
  if (!fs.existsSync(root)) {
    assert.fail(`no built site at ${root}; the build must run before this test`);
  }
  const server = await serveDist(root, 0, { basePath: process.env.BASE_PATH || '' });
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const { findings } = await audit({
      base,
      routes: ROUTES,
      widths: [390, 1440],
      executable: process.env.SCREEN_RULES_BROWSER_PATH || undefined,
    });
    const errors = findings
      .filter((f) => f.severity === 'error')
      .map((f) => `${f.check} ${f.route} @${f.width}: ${f.message}`);
    t.diagnostic(`${findings.length} finding(s), ${errors.length} at error level`);
    assert.deepEqual(errors, []);
  } finally {
    server.close();
  }
});
