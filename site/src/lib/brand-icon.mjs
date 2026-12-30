const ICON_INNER_MARK = [
  '  <rect x="1" y="1" width="30" height="30" rx="7" fill="#111114" stroke="#27272a" stroke-width="1.5"/>',
  '  <path d="M13 10h6M22 13v6M10 13v9h9" stroke="#a1a1aa" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  '  <rect x="7" y="7" width="6" height="6" rx="1.6" fill="#2dd4bf"/>',
  '  <rect x="19" y="7" width="6" height="6" rx="1.6" fill="#2dd4bf"/>',
  '  <rect x="19" y="19" width="6" height="6" rx="1.6" fill="#fafafa"/>'
].join('\n');

export function renderBrandIconSvg({ width = 32, height = 32 } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 32 32" fill="none">\n${ICON_INNER_MARK}\n</svg>\n`;
}

export function renderInlineBrandMarkSvg({ size = 26 } = {}) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" aria-hidden="true">\n${ICON_INNER_MARK}\n</svg>`;
}

export function renderOgCardSvg({ stats } = {}) {
  const footerSummary = stats
    ? `${stats.skillCount} skills · ${stats.workflowCount} chains · ${stats.ideCount} IDEs &amp; CLIs · MIT`
    : 'Open Specification · Single Source of Truth · MIT';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" fill="none">
  <defs>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(255,255,255,0.045)" stroke-width="1"/>
    </pattern>
    <radialGradient id="glow" cx="50%" cy="22%" r="60%">
      <stop offset="0%" stop-color="rgba(45,212,191,0.16)"/>
      <stop offset="100%" stop-color="rgba(9,9,11,0)"/>
    </radialGradient>
  </defs>

  <rect width="1200" height="630" fill="#09090b"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>

  <rect x="64" y="64" width="1072" height="502" rx="24" fill="#111114" stroke="#232329" stroke-width="1.5"/>

  <g transform="translate(120, 134) scale(1.75)">
${ICON_INNER_MARK}
  </g>

  <text x="196" y="170" fill="#a1a1aa" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="22" font-weight="600" letter-spacing="0.02em">mcakar-dev/agent-skills</text>

  <text x="120" y="294" fill="#fafafa" font-family="Inter, ui-sans-serif, system-ui, -apple-system, sans-serif" font-size="76" font-weight="800" letter-spacing="-0.035em">Agent Skills</text>

  <text x="120" y="362" fill="#d4d4d8" font-family="Inter, ui-sans-serif, system-ui, -apple-system, sans-serif" font-size="34" font-weight="500" letter-spacing="-0.015em">Structured workflows for AI coding agents.</text>

  <line x1="120" y1="436" x2="1080" y2="436" stroke="#232329" stroke-width="1.5"/>

  <text x="120" y="492" fill="#2dd4bf" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="21" font-weight="600">${footerSummary}</text>
</svg>
`;
}
