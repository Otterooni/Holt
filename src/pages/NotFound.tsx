import { A } from "@solidjs/router";

export const NotFound = () => {
  return (
    <div class="flex grow flex-col items-center justify-center gap-3">
      <p class="font-mono text-xs tracking-widest text-faint uppercase">404</p>
      <h1 class="text-lg font-semibold text-text">Nothing here</h1>
      <A
        href="/"
        class="rounded-lg border border-border bg-overlay px-3 py-1.5 text-xs font-medium text-text transition-colors hover:bg-raised"
      >
        Back to Holt
      </A>
    </div>
  );
};

export default NotFound;
