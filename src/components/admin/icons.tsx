// Line icons for the admin area, drawn in one style (24px grid, 1.8 stroke).
// They take the text colour, so they work in light and dark mode.
import type { SVGProps } from "react";

const PATHS = {
  overview: "M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z",
  support: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6",
  activity: "M3 12h4l3-8 4 16 3-8h4",
  report: "M4 20h16M6 16v-5M10 16V8M14 16v-3M18 16V5",
  feedback: "M7 11v9H4v-9h3ZM7 11l4-8a2 2 0 0 1 2 2v4h5.5a2 2 0 0 1 2 2.3l-1.2 6.9A2 2 0 0 1 17.3 20H7",
  learners: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2.5 20a6.5 6.5 0 0 1 13 0M16 3.5a4 4 0 0 1 0 7.5M18 14a6.5 6.5 0 0 1 3.5 6",
  organisations: "M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 9h4a1 1 0 0 1 1 1v11M2 21h20M8 8h3M8 12h3M8 16h3",
  team: "M12 3 5 6v5c0 4.4 3 8.4 7 10 4-1.6 7-5.6 7-10V6l-7-3ZM12 8.5a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4ZM8.6 16.5a3.8 3.8 0 0 1 6.8 0",
  course: "M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5v13c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5v-13ZM12 6v13",
  builder: "M4 4h7v7H4zM13 13h7v7h-7zM16.5 4v6M13.5 7h6M4 16.5h7",
  certificates: "M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12ZM8.5 13.5 7 21l5-2.5 5 2.5-1.5-7.5",
  forum: "M4 5h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H9l-4 3.5V15H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM17 9h3a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-1v2.5L16 19h-5",
  pricing: "M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9-9-9ZM8 7.5a.5.5 0 1 0 0 1 .5.5 0 0 0 0-1Z",
  payments: "M3 6h18a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1ZM2 10h20M6 15h4",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM20 20l-4-4",
  bell: "M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16ZM10 20.5a2 2 0 0 0 4 0",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6 6 18",
  signOut: "M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10",
  external: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  board: "M4 4h4v16H4zM10 4h4v11h-4zM16 4h4v7h-4z",
  list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  up: "M7 14l5-5 5 5",
  down: "M7 10l5 5 5-5",
  filter: "M4 5h16l-6 7.5V19l-4 1.5v-8L4 5Z",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "size-5", ...rest }: { name: IconName } & SVGProps<SVGSVGElement>) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} {...rest}>
      <path d={PATHS[name]} />
    </svg>
  );
}
