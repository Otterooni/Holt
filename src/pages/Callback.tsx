import { onMount } from "solid-js";
import { useNavigate, useSearchParams } from "@solidjs/router";
import { getToken } from "../services/auth";

export const Callback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  onMount(async () => {
    const code = searchParams.code;

    if (!code) {
      return navigate("/login", { replace: true });
    }

    try {
      await getToken(code as string);
      navigate("/", { replace: true });
    } catch (err) {
      console.error("Failed to complete Spotify authorization:", err);
      navigate("/login", { replace: true });
    }
  });

  return (
    <div class="flex grow flex-col items-center justify-center gap-3">
      <div class="size-8 animate-spin rounded-full border-2 border-overlay border-t-accent" />
      <p class="font-mono text-xs tracking-wider text-muted uppercase">
        Connecting to Spotify
      </p>
    </div>
  );
};

export default Callback;
