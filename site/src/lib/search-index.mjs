import { DOCS_NAV } from './docs-data.mjs';
import { withBasePath } from './paths.mjs';

export function buildSearchIndex(catalog, basePath = '') {
  const entries = [];

  for (const skill of catalog.skills) {
    entries.push({
      type: 'skill',
      title: skill.name,
      subtitle: `${skill.categoryLabel} · ${skill.phases.length} phases`,
      url: withBasePath(basePath, `/skills/${skill.name}/`),
      keywords: [
        skill.title,
        skill.description,
        skill.category,
        skill.categoryLabel,
        skill.compatibility,
        ...skill.sharedStandards.map((std) => std.id),
        ...skill.phases
      ]
        .filter(Boolean)
        .join(' ')
    });
  }

  for (const doc of DOCS_NAV) {
    entries.push({
      type: 'doc',
      title: doc.title,
      subtitle: doc.summary,
      url: withBasePath(basePath, `/docs/${doc.slug}/`),
      keywords: `${doc.slug} documentation guide reference ${doc.summary}`
    });
  }

  for (const standard of catalog.sharedStandards) {
    entries.push({
      type: 'standard',
      title: standard.title,
      subtitle: `shared/${standard.filename} · ${standard.usedBySkills.length} skills`,
      url: withBasePath(basePath, `/docs/shared-standards/#${standard.id}`),
      keywords: `${standard.id} ${standard.filename} ssot shared standard ${standard.usedBySkills.join(' ')}`
    });
  }

  for (const workflow of catalog.workflows) {
    entries.push({
      type: 'chain',
      title: workflow.label,
      subtitle: `${workflow.steps.length}-step skill chain`,
      url: withBasePath(basePath, '/#chains'),
      keywords: `${workflow.shortLabel} chain pipeline workflow ${workflow.summary} ${workflow.steps.map((s) => s.skill).join(' ')}`
    });
  }

  return entries;
}
