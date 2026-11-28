import ky from "ky";
import {
  authState,
  isSandbox,
  logoutClick,
  refreshAccessToken,
  tokenNeedsRefresh,
} from "../auth";
import { RATE_LIMIT_KEY, rateLimitedUntil, setRateLimitedUntil } from "./state";

export const rateLimited = () => Date.now() < rateLimitedUntil();

const latchRateLimit = (response: Response) => {
  const seconds = Number(response.headers.get("Retry-After")) || 60;
  const until = Date.now() + seconds * 1000;
  setRateLimitedUntil(until);
  localStorage.setItem(RATE_LIMIT_KEY, String(until));
};

export const isSandboxMode = isSandbox;

export const api = ky.create({
  prefix: "https://api.spotify.com/v1",
  retry: {
    limit: 1,
    methods: ["get", "post", "put", "delete"],
    afterStatusCodes: [429],
  },
  hooks: {
    beforeRequest: [
      async ({ request }) => {
        let token = authState.token();

        if (token && token !== "mock_token" && tokenNeedsRefresh()) {
          token = (await refreshAccessToken()) ?? token;
        }

        if (token) {
          request.headers.set("Authorization", `Bearer ${token}`);
        }
      },
    ],

    afterResponse: [
      async ({ response }) => {
        if (response.status === 401) {
          const refreshed = await refreshAccessToken();
          if (!refreshed) logoutClick();
        }

        if (response.status === 403) {
          console.error("Wrong scope granted");
        }

        if (response.status === 429) {
          latchRateLimit(response);
        }

        return response;
      },
    ],
  },
});
