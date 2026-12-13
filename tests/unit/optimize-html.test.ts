import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { inlineScriptHashes, optimizeHtml, scriptSrc, withScriptSrc } from '@/integrations/optimize-html';

describe('optimizeHtml', () => {
  it('minifies inline scripts', () => {
    const html = '<script>\n  (function () {\n    var message = "oi";\n    console.log(message);\n  })();\n</script>';
    const out = optimizeHtml(html);
    expect(out.length).toBeLessThan(html.length);
    expect(out).toMatch(/console\.log\(["'`]oi["'`]\)/);
  });

  it('keeps top-level names of classic scripts (they are globals) even with a .html file name', () => {
    const html = '<script>function gtag(){dataLayer.push(arguments)} gtag("js"); function openMenu(){ return 1 }</script>';
    const out = optimizeHtml(html, '/dist/blog/x.html');
    expect(out).toContain('function gtag(');
    expect(out).toContain('openMenu');
  });

  it('targets ES2015 (keeps the catch binding for older browsers)', () => {
    const out = optimizeHtml('<script>try { a() } catch (e) { b() }</script>');
    expect(out).toMatch(/catch\s*\(\w+\)/);
  });

  it('compacts JSON blocks and escapes "<"', () => {
    const html = '<script type="application/ld+json">{\n  "name": "a<b"\n}</script>';
    expect(optimizeHtml(html)).toBe('<script type="application/ld+json">{"name":"a\\u003cb"}</script>');
  });

  it('compacts speculation rules', () => {
    const html = '<script type="speculationrules">\n  { "prefetch": [] }\n</script>';
    expect(optimizeHtml(html)).toBe('<script type="speculationrules">{"prefetch":[]}</script>');
  });

  it('strips HTML comments but not "<!--" inside scripts', () => {
    const html = '<p>a</p><!-- dev note --><script>var s = "<!-- keep -->";console.log(s)</script><!-- another -->';
    const out = optimizeHtml(html);
    expect(out).not.toContain('dev note');
    expect(out).not.toContain('another');
    expect(out).toContain('<!-- keep -->');
  });

  it('leaves external scripts and unknown types untouched, and ignores data-type', () => {
    const html = '<script src="/a.js"></script><script type="text/template"> <b> x </b> </script>';
    expect(optimizeHtml(html)).toBe(html);
    expect(optimizeHtml('<script data-type="x">var a = 1;  console.log(a)</script>')).toBe('<script data-type="x">var a=1;console.log(a);</script>');
  });

  it('reports invalid JSON with the file name', () => {
    expect(() => optimizeHtml('<script type="application/ld+json">{oops</script>', 'page.html')).toThrow(/page\.html/);
  });
});

describe('strict CSP', () => {
  const sha = (body: string) => `'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`;

  it('hashes executable inline scripts only (not JSON-LD, not external scripts)', () => {
    const html =
      '<script>a()</script><script type="module">b()</script><script type="speculationrules">{"prefetch":[]}</script>' +
      '<script type="application/ld+json">{"x":1}</script><script src="/x.js"></script>';
    expect(inlineScriptHashes(html)).toEqual([sha('a()'), sha('b()'), sha('{"prefetch":[]}')]);
  });

  it('builds a deduplicated, sorted script-src with strict-dynamic and old-browser fallbacks', () => {
    const directive = scriptSrc([sha('b'), sha('a'), sha('a')]);
    expect(directive.startsWith("script-src 'strict-dynamic' ")).toBe(true);
    expect(directive.match(/'sha256-/g)).toHaveLength(2);
    expect(directive.endsWith("'inline-speculation-rules' 'unsafe-inline' https:")).toBe(true);
  });

  it('prepends script-src to the CSP line of _headers and fails without one', () => {
    const headers = "/*\n  X-Frame-Options: DENY\n  Content-Security-Policy: object-src 'none'\n";
    expect(withScriptSrc(headers, "script-src 'self'")).toContain("Content-Security-Policy: script-src 'self'; object-src 'none'");
    expect(() => withScriptSrc('/*\n  X-Frame-Options: DENY\n', "script-src 'self'")).toThrow();
  });
});
