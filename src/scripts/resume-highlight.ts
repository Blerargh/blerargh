// Replays the highlight on the resume buttons each time the bar's Resume link is used. The
// link itself only scrolls to the top; waiting for the scroll to end lets the visitor see the
// highlight instead of missing it while the page is still moving.
const resume = document.getElementById('resume');
const trigger = document.querySelector('[data-resume-highlight]');
const destination = document.getElementById('top');

function highlight(): void {
  if (!resume) return;
  resume.classList.remove('highlight');
  // Reading the layout makes the browser restart the animation when the class returns.
  resume.getBoundingClientRect();
  resume.classList.add('highlight');
}

// The jump only scrolls when the destination is not already where the scroll padding puts it
// (the page cannot scroll above its top); otherwise no scrollend event ever comes.
function jumpWillScroll(): boolean {
  if (!destination) return false;
  const padding = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const target = Math.max(0, scrollY + destination.getBoundingClientRect().top - padding);
  return Math.abs(target - scrollY) > 1;
}

trigger?.addEventListener('click', (event) => {
  // A modified click opens the link elsewhere, so this page does not scroll.
  if (event instanceof MouseEvent && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
  // shortcut: without scrollend support the highlight starts during the scroll; fine while the
  // browsers that lack it are a small share of visitors.
  if (jumpWillScroll() && 'onscrollend' in window) addEventListener('scrollend', highlight, { once: true });
  else highlight();
});
