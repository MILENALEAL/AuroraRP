import {
  createClass,
  createNotice,
  createSubject,
  deleteClass,
  deleteNotice,
  deleteSubject,
  getClasses,
  getNotices,
  getSubjects,
  type SchoolClass,
  type SchoolNotice,
  type SchoolSubject,
} from "@/lib/school-mock";

/**
 * Boundary between the UI and school persistence.
 *
 * Current adapter: localStorage mock.
 * Future adapter: replace these methods with Supabase queries without changing
 * School UI components.
 */
export interface SchoolRepository {
  listSubjects(): SchoolSubject[];
  createSubject(input: Omit<SchoolSubject, "id">): SchoolSubject;
  deleteSubject(id: string): void;
  listClasses(): SchoolClass[];
  createClass(input: Omit<SchoolClass, "id">): SchoolClass;
  deleteClass(id: string): void;
  listNotices(): SchoolNotice[];
  createNotice(input: Omit<SchoolNotice, "id" | "createdAt">): SchoolNotice;
  deleteNotice(id: string): void;
}

export const schoolRepository: SchoolRepository = {
  listSubjects: getSubjects,
  createSubject,
  deleteSubject,
  listClasses: getClasses,
  createClass,
  deleteClass,
  listNotices: getNotices,
  createNotice,
  deleteNotice,
};
