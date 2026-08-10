export const POLL_QUESTION = "Which confusing item should we explain next?";

export const POLL_OPTIONS = [
  "Takeout containers",
  "Plastic packaging",
  "Small electronics",
  "Clothing & textiles",
] as const;

export type PollOption = (typeof POLL_OPTIONS)[number];

export function isPollOption(value: unknown): value is PollOption {
  return typeof value === "string" && POLL_OPTIONS.includes(value as PollOption);
}
