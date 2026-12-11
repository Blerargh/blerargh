import type { About } from './types';

export const about = {
  paragraphs: [
    'I started with competitive programming and olympiads at Hwa Chong Institution, and came to university with a background in algorithms rather than software.',
    'Outside of work I play rhythm games, which is where SlopGen came from.',
  ],
  awards: [
    { name: 'National Olympiad in Informatics', result: 'Silver', year: 2021 },
    { name: 'DSTA BrainHack AI Hackathon', result: 'Champion and Best Presentation', year: 2020 },
    { name: 'Singapore Mathematical Olympiad', result: 'Gold', year: 2020 },
  ],
  skills: [
    { label: 'Languages', items: ['Python', 'TypeScript', 'JavaScript', 'C++', 'SQL', 'Java'] },
    {
      label: 'AI and data',
      items: ['PyTorch', 'Hugging Face Transformers', 'OpenAI API', 'NumPy', 'pandas', 'SciPy'],
    },
    {
      label: 'Backend and web',
      items: ['FastAPI', 'React', 'Node.js', 'Express', 'MySQL', 'MongoDB', 'Redis'],
    },
    { label: 'CAD and geometry', items: ['pythonOCC', 'FreeCAD'] },
    {
      label: 'Tooling',
      items: ['Docker', 'Google Cloud Platform', 'GitHub Actions', 'Git', 'pytest', 'Vitest'],
    },
  ],
} as const satisfies About;
