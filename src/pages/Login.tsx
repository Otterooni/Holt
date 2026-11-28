import { useNavigate } from "@solidjs/router";
import { faSpotify } from "@fortawesome/free-brands-svg-icons";
import { Button } from "../components/Button";
import { FaIcon } from "../components/FaIcon";
import { enterSandbox, loginWithSpotifyClick } from "../services/auth";

export const Login = () => {
  const navigate = useNavigate();

  const backToDemo = () => {
    enterSandbox();
    navigate("/");
  };

  return (
    <section class="flex grow items-center justify-center overflow-y-auto p-6">
      <div class="flex w-full max-w-sm flex-col gap-5 rounded-xl border border-border bg-surface p-6">
        <div class="flex flex-col gap-1.5">
          <span class="font-mono text-xs tracking-wider text-faint uppercase">
            Personal account
          </span>
          <h1 class="text-xl font-semibold tracking-tight text-text">Holt</h1>
        </div>

        <p class="text-sm/snug text-muted">
          Sign in to sort the songs you actually saved. Nothing is written to
          your library until you apply it.
        </p>

        <Button
          tone="primary"
          size="md"
          type="button"
          class="w-full"
          onClick={() => void loginWithSpotifyClick()}
        >
          <FaIcon icon={faSpotify} class="size-4 shrink-0" />
          <span>Continue with Spotify</span>
        </Button>

        <button
          type="button"
          onClick={backToDemo}
          class="rounded-md text-xs text-faint transition-colors hover:text-text"
        >
          Back to the demo
        </button>
      </div>
    </section>
  );
};

export default Login;
