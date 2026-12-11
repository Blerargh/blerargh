import classroomPlusPlus from '../assets/projects/classroom-plus-plus.png';
import ecolens from '../assets/projects/ecolens.png';
import rizzQuiz from '../assets/projects/rizz-quiz.png';
import type { NonEmpty, Project } from './types';

export const projects = [
  {
    name: 'EcoLens',
    logo: ecolens,
    kind: 'hackathon · LifeHack 2025 · team of three',
    summary: "Chrome extension that rates a product's sustainability while you shop.",
    role: 'Backend and AI developer',
    built: 'LLM scoring and chat API, product scrapers',
    stack: ['TypeScript', 'React', 'JavaScript', 'Express', 'Gemini via OpenRouter'],
    links: [
      { label: 'Source', href: 'https://github.com/Blerargh/LifeHack25' },
      { label: 'Release 1.0.0', href: 'https://github.com/Blerargh/LifeHack25/releases/tag/1.0.0' },
    ],
  },
  {
    name: 'The Rizz Quiz',
    logo: rizzQuiz,
    kind: 'team project · 2025 · team of two',
    summary: 'Multiplayer trivia web app.',
    role: 'Full-stack developer',
    built: 'Solo mode, leaderboard, game history, moderation tools',
    stack: ['TypeScript', 'React', 'Express', 'MongoDB', 'socket.io'],
    links: [
      { label: 'Source', href: 'https://github.com/tohyzhong/trivia-app' },
      { label: 'Play', href: 'https://rizz-quiz-464112.as.r.appspot.com/' },
    ],
  },
  {
    name: 'Classroom Plus Plus',
    logo: classroomPlusPlus,
    kind: 'coursework · CS2103T · 2026 · team of five',
    summary: 'Desktop app for tutors to manage contacts, classes and assignments.',
    role: 'Developer and code reviewer',
    built: 'Class-group feature; reviewed 47 pull requests',
    stack: ['Java', 'JavaFX', 'JUnit'],
    links: [
      { label: 'Source', href: 'https://github.com/AY2526S2-CS2103T-T10-1/tp' },
      { label: 'Releases', href: 'https://github.com/AY2526S2-CS2103T-T10-1/tp/releases' },
    ],
  },
  {
    name: 'SlopGen',
    kind: 'personal · Nov 2025 to Jan 2026',
    summary: 'Generates rhythm-game charts from audio with a sequence-to-sequence model.',
    role: 'Sole developer',
    built: 'Tokeniser, decoder, pre-training',
    stack: ['PyTorch', 'Hugging Face Transformers'],
    note: 'Code not public yet',
  },
  {
    name: 'ConvSense',
    kind: 'coursework · CS2108 · 2026',
    summary: '2D convolution visualiser for teaching signal processing.',
    role: 'Sole developer',
    stack: ['Python', 'Streamlit', 'NumPy', 'SciPy'],
    note: 'Code not public yet',
  },
] as const satisfies NonEmpty<Project>;
