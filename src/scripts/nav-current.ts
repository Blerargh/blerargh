// Marks the section in view in the navigation bar. At the bottom of the page the last
// section wins, because it is too short to reach the reading line.
const links = new Map(
  [...document.querySelectorAll<HTMLAnchorElement>('nav[aria-label="Sections"] li a[href^="#"]')].map(
    (link) => [link.hash.slice(1), link] as const,
  ),
);
const sections = [...document.querySelectorAll('main section[aria-labelledby]')];
let marked: HTMLAnchorElement | undefined;

function markCurrent(): void {
  const readingLine = innerHeight * 0.35;
  // A page that cannot scroll has no bottom to reach.
  const atBottom = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const passed = sections.filter((section) => section.getBoundingClientRect().top <= readingLine);
  const current = atBottom ? sections.at(-1) : passed.at(-1);

  const id = current?.getAttribute('aria-labelledby');
  const next = id ? links.get(id) : undefined;
  if (next === marked) return;
  marked?.removeAttribute('aria-current');
  next?.setAttribute('aria-current', 'true');
  marked = next;
}

addEventListener('scroll', markCurrent, { passive: true });
addEventListener('resize', markCurrent);
markCurrent();
