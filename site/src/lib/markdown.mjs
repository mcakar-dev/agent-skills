import { Marked } from 'marked';
import { ALERT_TYPES } from './constants.mjs';

const HTML_ESCAPE_MAP = Object.freeze({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
});

const ALERT_PREFIX_PATTERN = /^<p>\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(?:<br\s*\/?>|\r?\n)?/i;
const LEADING_H1_PATTERN = /^\s*#\s+[^\r\n]+(?:\r?\n)+/;
const EXTERNAL_URL_PATTERN = /^https?:\/\//i;
const NON_RELATIVE_HREF_PATTERN = /^(?:https?:\/\/|mailto:|#|\/)/i;

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPE_MAP[char]);
}

export function slugify(value) {
  const plainText = String(value)
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z0-9#]+;/gi, '')
    .trim()
    .toLowerCase();

  const slug = plainText
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  return slug || 'section';
}

function createUniqueSlugger() {
  const seen = new Map();

  return function nextSlug(text) {
    const base = slugify(text);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}-${count}`;
  };
}

function resolveHref(rawHref, linkBaseUrl) {
  const href = String(rawHref || '').trim();
  if (!href) {
    return { href: '#', external: false };
  }

  if (EXTERNAL_URL_PATTERN.test(href)) {
    return { href, external: true };
  }

  if (NON_RELATIVE_HREF_PATTERN.test(href)) {
    return { href, external: false };
  }

  if (linkBaseUrl) {
    const base = String(linkBaseUrl).replace(/\/+$/, '');
    const relative = href.replace(/^\.\//, '');
    return { href: `${base}/${relative}`, external: true };
  }

  return { href, external: false };
}

export function createMarkdownRenderer(options = {}) {
  const nextSlug = createUniqueSlugger();
  const markedInstance = new Marked({ gfm: true, breaks: false });
  const linkBaseUrl = options.linkBaseUrl || '';

  markedInstance.use({
    renderer: {
      heading(token) {
        const renderedText = this.parser.parseInline(token.tokens);
        const id = nextSlug(renderedText);
        const depth = token.depth;
        return `<h${depth} id="${escapeHtml(id)}">${renderedText} <a class="heading-anchor" href="#${escapeHtml(id)}" aria-label="Link to section">#</a></h${depth}>\n`;
      },

      link(token) {
        const label = this.parser.parseInline(token.tokens);
        const { href, external } = resolveHref(token.href, linkBaseUrl);
        const titleAttr = token.title ? ` title="${escapeHtml(token.title)}"` : '';
        const externalAttrs = external ? ' target="_blank" rel="noopener noreferrer"' : '';
        return `<a href="${escapeHtml(href)}"${titleAttr}${externalAttrs}>${label}</a>`;
      },

      code(token) {
        const lang = (token.lang || 'text').trim().split(/\s+/)[0].toLowerCase();
        const escapedLang = escapeHtml(lang);
        const escapedCode = escapeHtml(token.text);
        return [
          `<div class="code-block" data-lang="${escapedLang}">`,
          '<div class="code-block__header">',
          `<span class="code-block__lang">${escapedLang}</span>`,
          '<button type="button" class="code-block__copy" data-copy-code>Copy</button>',
          '</div>',
          `<pre><code class="language-${escapedLang}">${escapedCode}</code></pre>`,
          '</div>\n'
        ].join('');
      },

      table(token) {
        const headerCells = token.header
          .map((cell) => {
            const align = cell.align ? ` style="text-align:${escapeHtml(cell.align)}"` : '';
            return `<th${align}>${this.parser.parseInline(cell.tokens)}</th>`;
          })
          .join('');

        const bodyRows = token.rows
          .map((row) => {
            const cells = row
              .map((cell) => {
                const align = cell.align ? ` style="text-align:${escapeHtml(cell.align)}"` : '';
                return `<td${align}>${this.parser.parseInline(cell.tokens)}</td>`;
              })
              .join('');
            return `<tr>${cells}</tr>`;
          })
          .join('');

        return `<div class="table-wrap"><table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table></div>\n`;
      },

      blockquote(token) {
        const innerHtml = this.parser.parse(token.tokens).trim();
        const alertMatch = innerHtml.match(ALERT_PREFIX_PATTERN);

        if (alertMatch) {
          const typeKey = alertMatch[1].toUpperCase();
          const alertMeta = ALERT_TYPES[typeKey];
          const cleanedInner = innerHtml.replace(ALERT_PREFIX_PATTERN, '<p>').replace(/<p>\s*<\/p>/, '');
          return `<aside class="callout callout-${alertMeta.className}" role="note"><p class="callout__title">${alertMeta.label}</p>${cleanedInner}</aside>\n`;
        }

        return `<blockquote>${innerHtml}</blockquote>\n`;
      }
    }
  });

  return markedInstance;
}

export function renderMarkdown(markdown, options = {}) {
  if (typeof markdown !== 'string') {
    throw new TypeError('Expected markdown input to be a string.');
  }
  const source = options.stripFirstH1 ? markdown.replace(LEADING_H1_PATTERN, '') : markdown;
  return createMarkdownRenderer(options).parse(source);
}
