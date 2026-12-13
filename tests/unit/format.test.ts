import { describe, expect, it } from 'vitest';
import { dateRange, escapeHtml, plain, rich } from '@/lib/format';
import { monthLabel } from '@/config/i18n';

describe('rich', () => {
  it('escapes HTML before adding markup', () => {
    expect(rich('<b>oi</b> & "x"', 'pt')).toBe('&lt;b&gt;oi&lt;/b&gt; &amp; &quot;x&quot;');
  });

  it('turns **bold** into <strong>', () => {
    expect(rich('um **dois** três', 'pt')).toBe('um <strong>dois</strong> três');
  });

  it('turns https links into safe new-tab links with a localized hint', () => {
    expect(rich('[NoShorts](https://noshorts.app)', 'en')).toBe(
      '<a href="https://noshorts.app" target="_blank" rel="noopener" class="link">NoShorts<span class="sr-only"> (opens in a new tab)</span></a>',
    );
  });

  it('never links anything but https', () => {
    expect(rich('[x](javascript:alert(1))', 'pt')).not.toContain('<a');
    expect(rich('[x](http://a.com)', 'pt')).not.toContain('<a');
  });
});

describe('plain', () => {
  it('drops the markup and keeps the words', () => {
    expect(plain('Hoje no [Chat Jurídico](https://chatjuridico.com.br), **com IA**')).toBe('Hoje no Chat Jurídico, com IA');
  });
});

describe('dates', () => {
  it('labels months per language and accepts a bare year', () => {
    expect(monthLabel('pt', '2023-11')).toBe('nov 2023');
    expect(monthLabel('en', '2023-11')).toBe('Nov 2023');
    expect(monthLabel('es', '2021-09')).toBe('sept 2021');
    expect(monthLabel('pt', '2024')).toBe('2024');
  });

  it('shows the current job as ongoing', () => {
    expect(dateRange('pt', '2026-01')).toBe('jan 2026 → atual');
    expect(dateRange('en', '2023-11', '2025-08')).toBe('Nov 2023 → Aug 2025');
  });
});

it('escapeHtml covers the characters that matter in text and attributes', () => {
  expect(escapeHtml(`<a href="x">&</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');
});
