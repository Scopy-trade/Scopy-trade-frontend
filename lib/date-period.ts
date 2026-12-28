export type DashboardPeriod = "today" | "yesterday" | "this-week" | "last-week" | "this-month" | "last-month" | "custom";

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function periodRange(period: DashboardPeriod, customFrom = "", customTo = "", now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start);
  if (period === "custom") return { dateFrom: customFrom, dateTo: customTo };
  if (period === "yesterday") { start.setDate(start.getDate() - 1); end.setTime(start.getTime()); }
  if (period === "this-week") start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  if (period === "last-week") { start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - 7); end.setTime(start.getTime()); end.setDate(end.getDate() + 6); }
  if (period === "this-month") start.setDate(1);
  if (period === "last-month") { start.setDate(1); start.setMonth(start.getMonth() - 1); end.setDate(0); }
  return { dateFrom: dateKey(start), dateTo: dateKey(end) };
}

export const periodOptions: Array<{ value: DashboardPeriod; label: string }> = [
  { value: "today", label: "Today" }, { value: "yesterday", label: "Yesterday" },
  { value: "this-week", label: "This week" }, { value: "last-week", label: "Last week" },
  { value: "this-month", label: "This month" }, { value: "last-month", label: "Last month" }, { value: "custom", label: "Custom" },
];
