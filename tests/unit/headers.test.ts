import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('safety headers', () => {
  // the policy names each inline script by its fingerprint, so changing one without the other would silently switch it off
  it.each([['public/_headers', 'index.html'], ['admin/public/_headers', 'admin/index.html']])('%s lets the script in %s run', (headers, page) => {
    const policy = /Content-Security-Policy: (.*)/.exec(readFileSync(headers, 'utf8'))![1];
    const scripts = [...readFileSync(page, 'utf8').replace(/\r\n/g, '\n').matchAll(/<script>([\s\S]*?)<\/script>/g)];
    expect(scripts.length).toBeGreaterThan(0);
    for (const [, code] of scripts) expect(policy).toContain(`'sha256-${createHash('sha256').update(code).digest('base64')}'`);
    expect(policy).not.toMatch(/script-src[^;]*'unsafe-(inline|eval)'/);
  });
});
