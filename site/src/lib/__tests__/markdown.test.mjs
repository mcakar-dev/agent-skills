import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { escapeHtml, renderMarkdown, slugify } from '../markdown.mjs';

describe('markdown renderer', () => {
  it('givenUnsafeHtmlChars_whenEscapeHtml_thenEncodesEntities', () => {
    assert.equal(
      escapeHtml('<script>"test" & \'x\'</script>'),
      '&lt;script&gt;&quot;test&quot; &amp; &#39;x&#39;&lt;/script&gt;'
    );
  });

  it('givenDuplicateHeadings_whenRenderMarkdown_thenGeneratesUniqueAnchorIds', () => {
    const html = renderMarkdown('## Setup\n\nText\n\n## Setup\n');

    assert.match(html, /<h2 id="setup">Setup <a class="heading-anchor" href="#setup"/);
    assert.match(html, /<h2 id="setup-1">Setup <a class="heading-anchor" href="#setup-1"/);
  });

  it('givenFourBacktickNestedFence_whenRenderMarkdown_thenWrapsCodeBlockWithCopyButton', () => {
    const md = ['````markdown', '```java', 'class Demo {}', '```', '````'].join('\n');
    const html = renderMarkdown(md);

    assert.match(html, /data-lang="markdown"/);
    assert.match(html, /data-copy-code/);
    assert.match(html, /class Demo \{\}/);
  });

  it('givenGfmTableAndAlertBlockquote_whenRenderMarkdown_thenTransformsBothElements', () => {
    const md = [
      '| Col A | Col B |',
      '| --- | --- |',
      '| 1 | 2 |',
      '',
      '> [!CAUTION]',
      '> Stop before guessing.'
    ].join('\n');

    const html = renderMarkdown(md);

    assert.match(html, /<div class="table-wrap"><table>/);
    assert.match(html, /<aside class="callout callout-caution"/);
    assert.match(html, /Stop before guessing\./);
    assert.equal(slugify('Phase 1: Input & Context!'), 'phase-1-input-context');
  });

  it('givenStripFirstH1Option_whenRenderMarkdown_thenRemovesLeadingH1Only', () => {
    const md = '# Top Title\n\n## Sub Heading\n\nParagraph.';
    const html = renderMarkdown(md, { stripFirstH1: true });

    assert.doesNotMatch(html, /<h1/);
    assert.match(html, /<h2 id="sub-heading">/);
  });

  it('givenRelativeLinkAndBaseUrl_whenRenderMarkdown_thenRewritesRelativeAndPreservesExternalAndHash', () => {
    const md = [
      '[Checklist](references/CHECKLIST.md)',
      '[Local](./assets/template.md)',
      '[Anchor](#setup)',
      '[External](https://example.com)'
    ].join('\n');

    const html = renderMarkdown(md, {
      linkBaseUrl: 'https://github.com/mcakar-dev/agent-skills/blob/main/skills/demo'
    });

    assert.match(
      html,
      /href="https:\/\/github\.com\/mcakar-dev\/agent-skills\/blob\/main\/skills\/demo\/references\/CHECKLIST\.md" target="_blank"/
    );
    assert.match(
      html,
      /href="https:\/\/github\.com\/mcakar-dev\/agent-skills\/blob\/main\/skills\/demo\/assets\/template\.md" target="_blank"/
    );
    assert.match(html, /href="#setup">Anchor<\/a>/);
    assert.match(html, /href="https:\/\/example\.com" target="_blank"/);
  });
});
