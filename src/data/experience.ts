import type { Experience, NonEmpty } from './types';

export const experience = [
  {
    role: 'Algorithm Engineer Intern',
    organisation: 'Factorem',
    period: 'Jun to Nov 2026',
    points: [
      [
        'Owned the automated Design for Manufacturability (DFM) service for CNC machining: geometric analysis of 3D CAD models that finds holes, cutouts, sharp internal geometry and thin walls, and explains what each one means for machining.',
      ],
      [
        'Built the Manufacturability Review end to end, from the detection algorithms through the backend to the internal portal, with a faster 3D viewer that marks each finding on the part as a face, edge or point, alongside tooling advice and lower-cost redesign options.',
      ],
      [
        'Rebuilt the thin-wall and hole-to-edge checks to be over 90% accurate on labelled test parts while running in under half the time of the checks they replaced, and hardened the service with runtime limits, result caching and safe recovery of incomplete CAD models.',
      ],
      [
        'Laid the foundation for an internal natural-language-to-SQL analytics tool, and automated the quarterly business review deck.',
      ],
    ],
    stack: [
      'Python',
      'FastAPI',
      'pythonOCC',
      'FreeCAD',
      'Docker',
      'GitHub Actions',
      'Google Cloud Platform',
      'TypeScript',
      'React',
      'SQL',
      'MySQL',
      'MongoDB',
      'Redis',
      'OpenAI API',
    ],
  },
  {
    role: 'Undergraduate Teaching Assistant',
    organisation: 'NUS School of Computing',
    period: 'Aug 2025 to Apr 2026',
    points: [
      ['Taught a tutorial class of 15 for CS2109S, Introduction to AI and Machine Learning.'],
      [
        'Built the graded agentic-AI assessment on the Grid Adventure framework and wrote its API guide; forum troubleshooting questions fell by about 60%.',
      ],
      ['Wrote practical labs for ML2, Intermediate Machine Learning.'],
    ],
    stack: ['Python', 'NumPy', 'SciPy', 'PyTorch'],
  },
  {
    role: 'Student Developer',
    organisation: 'Source Academy, NUS',
    period: 'Jan to Apr 2025',
    points: [
      [
        'Co-built the Leaderboard feature for a platform used by several hundred CS1101S students: XP and contest rankings that a coordinator sets per course. Merged as ',
        { label: 'frontend #3113', href: 'https://github.com/source-academy/frontend/pull/3113' },
        ' and ',
        { label: 'backend #1238', href: 'https://github.com/source-academy/backend/pull/1238' },
        '.',
      ],
    ],
    stack: ['TypeScript', 'React', 'Elixir'],
  },
  {
    role: 'Bachelor of Computing (Honours)',
    organisation: 'National University of Singapore',
    period: 'Aug 2024 to Apr 2028',
    points: [
      ['Computer Science with a second major in Mathematics. GPA 4.94 of 5.0.'],
      ['Kwan Im Thong Hood Cho Computing Scholarship (2024).'],
    ],
  },
] as const satisfies NonEmpty<Experience>;
