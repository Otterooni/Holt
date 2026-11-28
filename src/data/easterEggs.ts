export const LOGIN_EASTER_EGG_PHRASES: readonly string[] = [
  "login",
  "log in",
  "log me in",
  "let me in",
];

const LOGIN_PHRASE_SET = new Set(
  LOGIN_EASTER_EGG_PHRASES.map((phrase) => phrase.trim().toLowerCase()),
);

export const matchesLoginEasterEgg = (query: string) =>
  LOGIN_PHRASE_SET.has(query.trim().toLowerCase());
