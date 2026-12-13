export const ACTIONABLE_NOTIFICATION_TYPES = [
  "tournament_round",
  "tournament_report",
  "tournament_result",
  "tournament_conflict",
  "tournament_manual_review",
  "subscription",
  "pro_status",
  "duel_invite",
  "friend_request",
] as const;

export const isActionableNotification = (type: string) =>
  (ACTIONABLE_NOTIFICATION_TYPES as readonly string[]).includes(type);

export const safeNotificationUrl = (value: unknown): string | null => {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  return value;
};
