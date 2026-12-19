import type { WhitelistInput } from "./whitelist";
export type ApplicationStatus = "pending" | "approved" | "interview" | "admitted" | "rejected";
export type Application = WhitelistInput & {
  adjustment_note?: string | null;
  revision_no?: number;
  reviewed_by?: string | null;
  id: string;
  applicant_id: string;
  created_at: string;
  status: ApplicationStatus;
  staff_response: string | null;
  reviewed_at: string | null;
  discord_username: string;
  magic_bloodline?: string | null;
  magic_trait?: string | null;
};
export type WorkArea = "professor" | "moderacao" | "lore-maker" | "streamer";
export type WorkApplication = {
  id: string;
  area_id: string;
  applicant_id: string;
  created_at: string;
  status: "pending" | "approved" | "rejected";
  answers: Record<string, string>;
  staff_response: string | null;
};
export type SchoolSubject = {
  school_years?: number[];
  requires_enrollment?: boolean;
  id: string;
  name: string;
  description: string;
  is_active: boolean;
  created_by: string | null;
  professor: string;
  teacherIds: string[];
  teacherCharacterIds: string[];
};
export type SchoolClass = {
  years?: number[];
  gradeOnly?: boolean;
  cancelledAt?: string | null;
  id: string;
  subjectId: string | null;
  subject: string;
  professor: string;
  teacherId: string | null;
  teacherCharacterId: string | null;
  title: string;
  discipline: string;
  date: string;
  time: string;
  room: string;
  type: "Aula" | "Prova" | "Evento";
  description: string;
  duration: number;
  maxStudents: number | null;
  examKind?: "regular" | "nom" | "niem" | null;
  registeredCount: number;
  startsAt: string;
};
export type SchoolNotice = {
  id: string;
  title: string;
  body: string;
  author: string;
  authorId: string | null;
  createdAt: string;
};
export type SchoolPerson = { id: string; display_name: string; roles: string[] };
export type TeacherCharacter = { id: string; user_id: string; name: string; active: boolean };
export type LessonPlan = {
  id: string;
  teacher_id: string;
  teacher_character_id: string | null;
  subject_id: string | null;
  title: string;
  objectives: string;
  content: string;
  materials: string;
  notes: string;
  updated_at: string;
};
export const appLabel: Record<ApplicationStatus, string> = {
  pending: "Em análise",
  approved: "Carta aprovada",
  interview: "Entrevista",
  admitted: "Admissão Concluída",
  rejected: "Reprovada",
};
