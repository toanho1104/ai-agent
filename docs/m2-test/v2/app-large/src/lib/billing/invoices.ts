import { workdaysBetween } from "../dates/workdays";
import type { AppData, ISODate, Project } from "../types";
import { roundTo } from "../util/num";
import { hourlyRate as rateOf } from "./rates";

export interface InvoiceLine { userId: string; name: string; hours: number; amount: number }

/** One line per person who logged time on the project: hours and amount in cents. */
export function invoiceLines(data: AppData, projectId: string): InvoiceLine[] {
  const minutes = new Map<string, number>();
  for (const t of data.tasks) {
    if (t.projectId !== projectId) continue;
    for (const e of t.timeEntries) minutes.set(e.userId, (minutes.get(e.userId) ?? 0) + e.minutes);
  }
  return data.users.filter((u) => minutes.has(u.id)).map((u) => {
    const hours = roundTo(minutes.get(u.id)! / 60);
    return { userId: u.id, name: u.name, hours, amount: Math.round(hours * rateOf(u) * 100) };
  });
}

/** Sum of the line amounts, in cents. */
export function invoiceTotal(lines: InvoiceLine[]): number {
  return lines.reduce((s, l) => s + l.amount, 0);
}

/** Invoice number for a project and month: "WEB-2026-12". */
export function invoiceNumber(project: Project, month: ISODate): string {
  return `${project.key}-${month.slice(0, 7)}`;
}

/** Number of billable days in an invoice period: every working day from the first to the last day of the period, both included. */
export function billableDays(from: ISODate, to: ISODate): number {
  return workdaysBetween(from, to);
}
