import type { Profile } from './types';

export const profile: Profile = {
  name: 'Terry Si',
  headline:
    'Computer Science undergraduate with a second major in Mathematics at the National University of Singapore (NUS), graduating 2028.',
  affiliation: 'National University of Singapore',
  location: 'Singapore',
  goal: 'I am interested in applied research and algorithm engineering, where computer science and mathematics are applied to a concrete real-world problem. Most of my work so far bridges complex algorithms and AI systems with software that people can use and rely on.',
  lookingFor: 'software or AI engineering internships from May to August 2027, in Singapore or remote',
  photoAlt: 'Portrait of Terry Si',
  email: 'terrysi237@gmail.com',
  links: [
    { label: 'GitHub', href: 'https://github.com/Blerargh' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/terry-si/' },
  ],
  resumes: [
    { role: 'Software Engineer', file: 'terry-si-software-engineer-resume.pdf' },
    { role: 'AI Engineer', file: 'terry-si-ai-engineer-resume.pdf' },
  ],
  introduce: {
    study: 'Computer Science, second major in Mathematics, NUS',
    studyYears: '2024 to 2028',
    work: 'internship, teaching, open-source features',
  },
};
