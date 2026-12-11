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

/** A list the page cannot do without: an empty one is a type error. */
export type NonEmpty<T> = readonly [T, ...T[]];
