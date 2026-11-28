import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";

// Renders Font Awesome path data directly; the core renderer costs ~23 kB gzipped for two icons.
export const FaIcon = (props: { icon: IconDefinition; class?: string }) => (
  <svg
    class={props.class}
    viewBox={`0 0 ${props.icon.icon[0]} ${props.icon.icon[1]}`}
    fill="currentColor"
    aria-hidden="true"
  >
    <path d={props.icon.icon[4] as string} />
  </svg>
);

export default FaIcon;
