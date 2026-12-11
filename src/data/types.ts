import type { ImageMetadata } from 'astro';

/** Every link leaves the site, so `href` is an absolute https address. */
export interface LinkItem {
  readonly label: string;
  readonly href: `https://${string}`;
}

/** `role` is the job title the resume targets; `file` is a path inside `public/`. */
export interface ResumeLink {
  readonly role: string;
  readonly file: string;
}

export interface Section {
  readonly id: string;
  /** Short name in the navigation bar. */
  readonly label: string;
  /** Full heading text. */
  readonly title: string;
}

export interface NumberedSection extends Section {
  /** Shown after "§" in the navigation bar and the heading; the section's position in the list. */
  readonly number: number;
}

export interface Profile {
  readonly name: string;
  readonly headline: string;
  /** The university named in the structured data. */
  readonly affiliation: string;
  /** Shown in the footer. */
  readonly location: string;
  readonly goal: string;
  /** What the owner is looking for, completing "I'm looking for ..." in the contact section. */
  readonly lookingFor: string;
  readonly photoAlt: string;
  readonly email: string;
  readonly links: readonly LinkItem[];
  /** Every resume has equal standing; the order is the display order. */
  readonly resumes: NonEmpty<ResumeLink>;
  /** The three values the introduction listing shows; the rest of the listing is fixed in its component. */
  readonly introduce: {
    /** Course and university, after "study ←". */
    readonly study: string;
    /** The enrolment years, in the comment beside the study line. */
    readonly studyYears: string;
    /** What the owner has done, after "work ←". */
    readonly work: string;
  };
}

/** Text and links in reading order, so a link can sit in the middle of a sentence. */
export type Point = readonly (string | LinkItem)[];

export interface Experience {
  readonly role: string;
  readonly organisation: string;
  readonly period: string;
  readonly points: readonly Point[];
  readonly stack?: readonly string[];
}

interface ProjectBase {
  readonly name: string;
  /** The line above the name, for example "hackathon · LifeHack 2025". */
  readonly kind: string;
  readonly summary: string;
  /** The owner's role on the project, for example "Full-stack developer". */
  readonly role: string;
  /** What the owner built, when the role alone does not say. */
  readonly built?: string;
  readonly stack: NonEmpty<string>;
  /** Shown beside the name; a card without one shows the name's initials. */
  readonly logo?: ImageMetadata;
}

/** A card shows either links or a note in their place, never neither and never both. */
export type Project = ProjectBase &
  (
    | { readonly links: NonEmpty<LinkItem>; readonly note?: never }
    | { readonly note: string; readonly links?: never }
  );

export interface Award {
  readonly name: string;
  readonly result: string;
  readonly year: number;
}

export interface SkillGroup {
  readonly label: string;
  readonly items: NonEmpty<string>;
}

/** A list the page cannot do without: an empty one is a type error. */
export type NonEmpty<T> = readonly [T, ...T[]];

export interface About {
  readonly paragraphs: readonly string[];
  readonly awards: NonEmpty<Award>;
  readonly skills: NonEmpty<SkillGroup>;
}
