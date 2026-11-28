import { Show } from "solid-js";
import type { JSX } from "solid-js";

const SIZES = {
  sm: "px-2.5 py-1 text-xs",
  md: "px-3.5 py-1.5 text-sm",
};

const TONES = {
  primary: {
    surface: "border-accent/40 bg-accent",
    ink: "text-accent-ink",
    glow: "edge-highlight",
    hover: "enabled:hover:bg-accent/90",
  },
  ghost: {
    surface: "border-border bg-overlay",
    ink: "text-text",
    glow: "",
    hover: "enabled:hover:bg-raised",
  },
  danger: {
    surface: "border-danger bg-danger",
    ink: "text-accent-ink",
    glow: "edge-highlight",
    hover: "enabled:hover:bg-danger/90",
  },
  quiet: {
    surface: "border-transparent bg-transparent",
    ink: "text-muted",
    glow: "",
    hover: "enabled:hover:bg-overlay enabled:hover:text-text",
  },
};

export const Button = (props: {
  text?: string;
  tone?: "primary" | "ghost" | "danger" | "quiet";
  size?: "sm" | "md";
  disabled?: boolean;
  title?: string;
  type?: "button" | "submit";
  onClick?: (event: MouseEvent) => void;
  class?: string;
  children?: JSX.Element;
}) => {
  const classes = () => {
    const tone = TONES[props.tone ?? "ghost"];

    return [
      "inline-flex items-center justify-center gap-1.5 rounded-lg border font-sans",
      tone.surface,
      SIZES[props.size ?? "sm"],
      "font-medium whitespace-nowrap",
      tone.ink,
      tone.glow,
      "transition-colors select-none",
      tone.hover,
      "disabled:cursor-not-allowed disabled:opacity-45",
      props.class ?? "",
    ]
      .filter(Boolean)
      .join(" ");
  };

  return (
    <button
      type={props.type ?? "button"}
      title={props.title}
      disabled={props.disabled}
      onClick={props.onClick}
      class={classes()}
    >
      <Show when={props.children} fallback={props.text}>
        {props.children}
      </Show>
    </button>
  );
};

export default Button;
