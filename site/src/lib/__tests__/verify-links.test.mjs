import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { verifyInternalLinks } from '../verify-links.mjs';

describe('verifyInternalLinks', () => {
  it('givenValidDistTree_whenVerify_thenReportsZeroBrokenLinks', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'links-ok-'));
    try {
      fs.mkdirSync(path.join(tmp, 'skills', 'demo'), { recursive: true });
      fs.writeFileSync(
        path.join(tmp, 'index.html'),
        '<a href="/agent-skills/skills/demo/">Demo</a>',
        'utf8'
      );
      fs.writeFileSync(path.join(tmp, 'skills', 'demo', 'index.html'), '<h1>Demo</h1>', 'utf8');

      const report = verifyInternalLinks(tmp, '/agent-skills', { throwOnError: true });
      assert.equal(report.pageCount, 2);
      assert.equal(report.checkedCount, 1);
      assert.equal(report.brokenLinks.length, 0);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('givenBrokenInternalLink_whenVerifyWithThrow_thenThrowsDescriptiveError', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'links-bad-'));
    try {
      fs.writeFileSync(
        path.join(tmp, 'index.html'),
        '<a href="/agent-skills/missing-page/">Broken</a>',
        'utf8'
      );

      assert.throws(
        () => verifyInternalLinks(tmp, '/agent-skills', { throwOnError: true }),
        /broken internal link/i
      );
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
