import { costToDate } from "../billing";
import { MONTH_NAMES } from "../calendar";
import { money } from "../format";
import { capacityRows, utilization } from "../people/capacity";
import { directoryRows } from "../people/directory";
import type { AppData, User } from "../types";

/** Users whose assigned work exceeds their capacity. */
export function overloaded(data: AppData): User[] {
  return data.users.filter((u) => utilization(u, data.tasks) > 1);
}

/** Names of the people who are at least 80% booked, fullest first. */
export function busyNames(data: AppData): string[] {
  return capacityRows(data).filter((r) => r.load >= 0.8).map((r) => r.user.name);
}

/** Number of people who can manage the workspace (everyone who is not a plain member). */
export function managerCount(data: AppData): number {
  return directoryRows(data).filter((r) => r.role !== "Member").length;
}

/** "Website Redesign: $1,234.50 spent" for one project. */
export function projectCostLine(data: AppData, projectId: string): string {
  const project = data.projects.find((p) => p.id === projectId);
  return `${project?.name ?? "Unknown"}: ${money(Math.round(costToDate(data, projectId) * 100))} spent`;
}

/** The most expensive person on the team, by hourly rate, as "Name ($120/h)". */
export function topEarnerLine(data: AppData): string {
  const top = [...directoryRows(data)].sort((a, b) => b.rate - a.rate)[0];
  return top ? `${top.name} ($${top.rate}/h)` : "";
}

/** The month an invoice number such as "WEB-2026-12" refers to, in words: "December 2026". */
export function invoicePeriod(number: string): string {
  const [, year, month] = number.split("-");
  return `${MONTH_NAMES[Number(month) - 1]} ${year}`;
}
