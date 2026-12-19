import type { SchoolClass } from "@/lib/models";
import { schoolDateTime } from "./schedule";

export type ScheduleStatus = "upcoming" | "past" | "cancelled";
export function scheduleStatus(lesson: SchoolClass, now = Date.now()): ScheduleStatus {
  if (lesson.cancelledAt) return "cancelled";
  return Date.parse(lesson.startsAt) + lesson.duration * 60000 <= now ? "past" : "upcoming";
}
export function batchTimes(date: string, extra: string[], time: string) {
  const dates = [...new Set([date, ...extra.filter(Boolean)])].sort();
  if (dates.length > 12) throw new Error("Escolha até 12 datas por publicação.");
  return dates.map((d) => schoolDateTime(d, time));
}
