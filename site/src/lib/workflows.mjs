export const SKILL_WORKFLOWS = Object.freeze([
  {
    id: 'java-feature',
    label: 'Java Feature Delivery',
    shortLabel: 'Java',
    accent: '#c2410c',
    summary:
      'End-to-end Spring Boot delivery from backlog slicing and TDD document authoring through review, 100% delta-coverage tests, and Conventional Commits.',
    steps: [
      {
        stage: 'Split',
        skill: 'story-splitter',
        outcome: 'INVEST-compliant vertical user stories',
        trigger: 'Large requirement or epic',
        produces: 'stories_<KEY>.md (INVEST vertical slices)',
        outputDir: 'ai/<ISSUE_KEY>/document/'
      },
      {
        stage: 'Design',
        skill: 'document-generator',
        outcome: 'Technical Design Document (EN/TR) & optional SQL',
        trigger: 'Jira/GitHub issue or slug',
        produces: 'doc_<KEY>_ENG.md / _TR.md + optional SQL scripts',
        outputDir: 'ai/<ISSUE_KEY>/document/ & sql/'
      },
      {
        stage: 'Implement',
        skill: 'java-code-generator',
        outcome: 'Clean Architecture Spring Boot code & starter tests',
        trigger: 'Approved TDD document or clear prompt',
        produces: 'Clean Architecture classes + initial tests',
        outputDir: 'src/main/java/ & src/test/java/'
      },
      {
        stage: 'Review',
        skill: 'java-code-reviewer',
        outcome: 'Severity-tiered security, performance & SOLID audit',
        trigger: 'Staged Java changes',
        produces: 'review-<timestamp>.md (severity-tiered audit)',
        outputDir: 'ai/<ISSUE_KEY>/review/'
      },
      {
        stage: 'Test',
        skill: 'java-unit-test-writer',
        outcome: 'JUnit 5 & Mockito unit tests with 100% delta coverage',
        trigger: 'Reviewed Java implementation',
        produces: '*Test.java with 100% delta coverage',
        outputDir: 'src/test/java/'
      },
      {
        stage: 'Commit',
        skill: 'commit-message-generator',
        outcome: 'Conventional Commit message from staged diff',
        trigger: 'Verified staged git diff',
        produces: 'Conventional Commit message',
        outputDir: 'git commit'
      }
    ]
  },
  {
    id: 'react-feature',
    label: 'React UI Feature',
    shortLabel: 'React',
    accent: '#0284c7',
    summary:
      'Full frontend feature flow covering vertical slicing, Technical Design Documents, React/TypeScript components, hook audits, Testing Library suites, and commit hygiene.',
    steps: [
      {
        stage: 'Split',
        skill: 'story-splitter',
        outcome: 'INVEST-compliant vertical user stories',
        trigger: 'Large frontend/product requirement',
        produces: 'stories_<KEY>.md',
        outputDir: 'ai/<ISSUE_KEY>/document/'
      },
      {
        stage: 'Design',
        skill: 'document-generator',
        outcome: 'Technical Design Document (EN/TR)',
        trigger: 'Issue key or feature slug',
        produces: 'doc_<KEY>_ENG.md / _TR.md',
        outputDir: 'ai/<ISSUE_KEY>/document/'
      },
      {
        stage: 'Implement',
        skill: 'react-code-generator',
        outcome: 'Typed React components, hooks, adapters & tests',
        trigger: 'Feature brief or approved TDD',
        produces: 'Components, hooks, adapters + tests',
        outputDir: 'src/'
      },
      {
        stage: 'Review',
        skill: 'react-code-reviewer',
        outcome: 'Security, hooks correctness & performance audit',
        trigger: 'Staged React/TypeScript diff',
        produces: 'review-<timestamp>.md (security, hooks, perf)',
        outputDir: 'ai/<ISSUE_KEY>/review/'
      },
      {
        stage: 'Test',
        skill: 'react-unit-test-writer',
        outcome: 'Vitest / Jest & React Testing Library test suite',
        trigger: 'Reviewed frontend changes',
        produces: '*.test.tsx / *.test.ts (Vitest/Jest + RTL)',
        outputDir: 'src/'
      },
      {
        stage: 'Commit',
        skill: 'commit-message-generator',
        outcome: 'Conventional Commit message from staged diff',
        trigger: 'Verified staged git diff',
        produces: 'Conventional Commit message',
        outputDir: 'git commit'
      }
    ]
  },
  {
    id: 'api-qa',
    label: 'API Integration & Postman QA',
    shortLabel: 'API & QA',
    accent: '#0d9488',
    summary:
      'Code-first API handoff pipeline producing Confluence-ready consumer integration guides and validated Postman Collection v2.1 suites with Ajv schemas.',
    steps: [
      {
        stage: 'Design',
        skill: 'document-generator',
        outcome: 'Technical Design Document & API change spec',
        trigger: 'API change or new service endpoint',
        produces: 'doc_<KEY>_ENG.md / _TR.md',
        outputDir: 'ai/<ISSUE_KEY>/document/'
      },
      {
        stage: 'Document',
        skill: 'api-integration-doc-generator',
        outcome: 'Consumer-facing REST & async API integration guide',
        trigger: 'Partner or consumer API docs needed',
        produces: '<slug>-integration-guide_ENG.md / _TR.md',
        outputDir: 'ai/<ISSUE_KEY>/integration/'
      },
      {
        stage: 'Test API',
        skill: 'postman-collection-generator',
        outcome: 'Validated Postman v2.1 test suite & secret-safe env',
        trigger: 'Contract tests or regression promotion',
        produces: '*.postman_collection.json, env template, PLAN.md',
        outputDir: 'ai/<ISSUE_KEY>/postman/'
      },
      {
        stage: 'Commit',
        skill: 'commit-message-generator',
        outcome: 'Conventional Commit message from staged diff',
        trigger: 'Validated docs and collections staged',
        produces: 'Conventional Commit message',
        outputDir: 'git commit'
      }
    ]
  },
  {
    id: 'bash-automation',
    label: 'Bash Script Automation',
    shortLabel: 'Bash',
    accent: '#15803d',
    summary:
      'Safe, portable shell automation workflow enforcing Bash 3.2+ compatibility, clean modular functions, ShellCheck verification, and Conventional Commits.',
    steps: [
      {
        stage: 'Script',
        skill: 'bash-script-generator',
        outcome: 'Portable Bash 3.2+ script & isolated test suite',
        trigger: 'Automation or CLI script requested',
        produces: '<script>.sh + isolated tests',
        outputDir: 'scripts/'
      },
      {
        stage: 'Review',
        skill: 'bash-script-reviewer',
        outcome: 'Clean Code, SOLID & ShellCheck audit report',
        trigger: 'Staged shell script changes',
        produces: 'review-<timestamp>.md (SOLID, DRY, ShellCheck)',
        outputDir: 'ai/<ISSUE_KEY>/review/'
      },
      {
        stage: 'Commit',
        skill: 'commit-message-generator',
        outcome: 'Conventional Commit message from staged diff',
        trigger: 'Verified staged git diff',
        produces: 'Conventional Commit message',
        outputDir: 'git commit'
      }
    ]
  },
  {
    id: 'sprint-demo',
    label: 'Sprint Review Demo',
    shortLabel: 'Demo',
    accent: '#b45309',
    summary:
      'Turns technical design docs into zero-install, silent-first 16:9 animated 3D diorama presentations with optional voiceover narration splitting.',
    steps: [
      {
        stage: 'Design',
        skill: 'document-generator',
        outcome: 'Technical Design Document & change summary',
        trigger: 'Completed feature or fix ticket',
        produces: 'doc_<KEY>_ENG.md / _TR.md',
        outputDir: 'ai/<ISSUE_KEY>/document/'
      },
      {
        stage: 'Present',
        skill: 'demo-generator',
        outcome: '16:9 animated 3D diorama sprint presentation & voiceover script',
        trigger: 'Sprint review approaching',
        produces: 'index.html, style.css, app.js, voiceover-script.md, assets/*.png',
        outputDir: 'ai/<ISSUE_KEY>/demo/'
      }
    ]
  },
  {
    id: 'technical-writing',
    label: 'Technical Blog Pipeline',
    shortLabel: 'Blog',
    accent: '#4f46e5',
    summary:
      'Drafts Jekyll-compatible engineering articles and audits every snippet and explanation for OOP/SOLID accuracy and Clean Code rigor.',
    steps: [
      {
        stage: 'Draft',
        skill: 'blog-post-writer',
        outcome: 'Jekyll-ready technical engineering article',
        trigger: 'Technical article or deep-dive requested',
        produces: '_posts/<YYYY-MM-DD>-<slug>.md',
        outputDir: '_posts/'
      },
      {
        stage: 'Review',
        skill: 'blog-post-reviewer',
        outcome: 'OOP/SOLID, Clean Code & technical accuracy review',
        trigger: 'Draft ready for editorial audit',
        produces: 'Technical accuracy & SOLID review report',
        outputDir: 'ai/<ISSUE_KEY>/review/'
      }
    ]
  }
]);

export function validateWorkflows(workflows, skills) {
  if (!Array.isArray(workflows) || workflows.length === 0) {
    throw new Error('Workflow catalog must be a non-empty array.');
  }

  const knownSkills = new Set(skills.map((skill) => skill.name));
  const seenIds = new Set();

  for (const workflow of workflows) {
    if (!workflow.id || seenIds.has(workflow.id)) {
      throw new Error(`Invalid or duplicate workflow id "${workflow.id ?? ''}".`);
    }
    seenIds.add(workflow.id);

    if (!Array.isArray(workflow.steps) || workflow.steps.length === 0) {
      throw new Error(`Workflow "${workflow.id}" must declare at least one step.`);
    }

    for (const step of workflow.steps) {
      if (!knownSkills.has(step.skill)) {
        throw new Error(
          `Workflow "${workflow.id}" references unknown skill "${step.skill}".`
        );
      }
    }
  }
}
