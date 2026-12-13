import { ACTIVE_RUN_STATUSES, BACKGROUND_RUN_TRIGGERS, plainTextFromMarkdown } from "@rakazo/core";

export const activeRunStatuses = [...ACTIVE_RUN_STATUSES];
const backgroundRunTriggers = [...BACKGROUND_RUN_TRIGGERS];
const userVisibleBotRunTriggers = ["bot_message", ...BACKGROUND_RUN_TRIGGERS];
const latestBotRunOrderBy = [{ createdAt: "desc" as const }, { id: "desc" as const }];

/**
 * Active conversational/foreground runs for a bot's sidebar status, newest first.
 * Background ticket runs keep working silently, so they must not make the avatar spin.
 * Callers select the display run via `pickActiveRun` instead of truncating in SQL so
 * newer `queued` turns cannot hide an already executing or waiting run.
 */
export const activeRunSelection = {
  where: {
    status: { in: activeRunStatuses },
    trigger: { notIn: backgroundRunTriggers },
  },
  orderBy: { createdAt: "desc" as const },
  select: { status: true },
} as const;

const ACTIVE_RUN_PRIORITY: Readonly<Record<string, number>> = {
  waiting_takeover: 5,
  waiting_input: 4,
  running: 3,
  leased: 2,
  queued: 1,
};

/** Selects the highest-priority active run so queued turns behind an active run stay secondary. */
export function pickActiveRun<T extends { status: string }>(runs: readonly T[]): T | undefined {
  let best: T | undefined;
  let bestRank = 0;
  for (const run of runs) {
    const rank = ACTIVE_RUN_PRIORITY[run.status] ?? 0;
    if (rank > bestRank) {
      best = run;
      bestRank = rank;
    }
  }
  return best;
}

/** Latest user-visible run for a bot roster error signal; later success clears an older failure. */
export const latestBotRunSelection = {
  where: { trigger: { notIn: userVisibleBotRunTriggers } },
  orderBy: latestBotRunOrderBy,
  take: 1,
  select: { id: true, status: true },
} as const;

export function previewFromBlocks(blocks: unknown): string {
  const rows = Array.isArray(blocks) ? blocks : [];
  for (const block of rows) {
    if (
      block &&
      typeof block === "object" &&
      "text" in block &&
      typeof (block as { text?: unknown }).text === "string"
    ) {
      return plainTextFromMarkdown((block as { text: string }).text);
    }
  }
  return "";
}
