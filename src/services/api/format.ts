export const formatDuration = (ms?: number) => {
  if (ms === undefined || !Number.isFinite(ms) || ms < 0) return "";

  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
};
