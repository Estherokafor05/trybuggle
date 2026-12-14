export const reminders = {
  posting: "Publish a post",
  reconnect: "Reconnect with two people",
  ai_test: "Repeat the search test",
  check_in: "Record this month’s progress",
  quarterly: "Review the quarter",
};
export type Reminder = keyof typeof reminders;
export function nextDue(kind: Reminder, today: string, start: string, second: string) {
  if (!/^\d{4}-\d\d-\d\d$/.test(start) || !Number.isFinite(Date.parse(start))) return null;
  const extra = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].indexOf(second);
  const interval = kind === "posting" || kind === "reconnect" ? 7 : kind === "check_in" ? 30 : 90;
  const first = new Date(start).getTime();
  const elapsed = Math.max(0, Math.round((Date.parse(today) - first) / 86400000));
  for (let n = elapsed; n <= elapsed + interval; n++) {
    const d = new Date(first + 86400000 * n);
    if ((interval === 7 || n > 0) && (n % interval === 0 || (kind === "posting" && d.getUTCDay() === extra)))
      return d.toISOString().slice(0, 10);
  }
  return null;
}
