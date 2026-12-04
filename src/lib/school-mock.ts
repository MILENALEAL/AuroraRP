export type SchoolSubject = {
  id: string;
  name: string;
  professor: string;
  description: string;
};

export type SchoolClass = {
  id: string;
  subjectId: string;
  subject: string;
  professor: string;
  date: string;
  time: string;
  room: string;
  type: "Aula" | "Prova" | "Evento";
  description: string;
};

export type SchoolNotice = {
  id: string;
  title: string;
  body: string;
  author: string;
  createdAt: string;
};

const SUBJECTS_KEY = "armada:mock:school:subjects";
const CLASSES_KEY = "armada:mock:school:classes";
const NOTICES_KEY = "armada:mock:school:notices";

const seedSubjects: SchoolSubject[] = [
  { id: "sub-01", name: "Defesa Contra as Artes das Trevas", professor: "Helena Blackwood", description: "Defesa, proteção e leitura de ameaças mágicas." },
  { id: "sub-02", name: "Poções", professor: "Luna Martins", description: "Preparação, propriedades e aplicação de poções." },
  { id: "sub-03", name: "Transfiguração", professor: "Arthur Souza", description: "Transformação de objetos, criaturas e matéria." },
  { id: "sub-04", name: "Feitiços", professor: "Isabela Costa", description: "Encantamentos, precisão e controle mágico." },
  { id: "sub-05", name: "Herbologia", professor: "Marina Alves", description: "Plantas mágicas e seus usos." },
  { id: "sub-06", name: "História da Magia", professor: "Rafael Dumbledore", description: "Eventos, conflitos e sociedade bruxa." },
  { id: "sub-07", name: "Astronomia", professor: "Helena Blackwood", description: "Observação celeste e influência dos astros." },
  { id: "sub-08", name: "Trato das Criaturas Mágicas", professor: "Arthur Souza", description: "Comportamento e cuidado com criaturas mágicas." },
  { id: "sub-09", name: "Aritmancia", professor: "Isabela Costa", description: "Números, padrões e interpretação mágica." },
  { id: "sub-10", name: "Runas Antigas", professor: "Rafael Dumbledore", description: "Leitura e aplicação de runas mágicas." },
  { id: "sub-11", name: "Voo", professor: "Marina Alves", description: "Prática de voo e segurança." },
  { id: "sub-12", name: "Estudos dos Trouxas", professor: "Luna Martins", description: "Cultura e costumes do mundo não mágico." },
  { id: "sub-13", name: "Adivinhação", professor: "Helena Blackwood", description: "Métodos de interpretação e presságios." },
];

const seedClasses: SchoolClass[] = [
  { id: "class-01", subjectId: "sub-01", subject: "Defesa Contra as Artes das Trevas", professor: "Helena Blackwood", date: "2026-12-05", time: "19:00", room: "Sala 3", type: "Aula", description: "Introdução às proteções básicas." },
  { id: "class-02", subjectId: "sub-02", subject: "Poções", professor: "Luna Martins", date: "2026-12-07", time: "20:00", room: "Mas­morras", type: "Aula", description: "Poções de cura e seus ingredientes." },
  { id: "class-03", subjectId: "sub-06", subject: "História da Magia", professor: "Rafael Dumbledore", date: "2026-12-10", time: "19:30", room: "Sala 12", type: "Aula", description: "A geração esquecida e os registros de Hogwarts." },
  { id: "class-04", subjectId: "sub-04", subject: "Feitiços", professor: "Isabela Costa", date: "2026-12-12", time: "18:30", room: "Sala de Feitiços", type: "Prova", description: "Avaliação prática do primeiro ciclo." },
];

const seedNotices: SchoolNotice[] = [
  { id: "notice-01", title: "Calendário do primeiro ciclo", body: "O cronograma de aulas já está disponível no pergaminho estudantil. Confira horários e salas antes de cada aula.", author: "Administração de Hogwarts", createdAt: "2026-12-03T12:00:00.000Z" },
  { id: "notice-02", title: "Boas-vindas aos alunos", body: "Leiam os comunicados dos professores e acompanhem o calendário. Novas atividades serão adicionadas ao longo do ciclo.", author: "Equipe Escolar", createdAt: "2026-12-02T18:30:00.000Z" },
];

function read<T>(key: string, seed: T): T {
  if (typeof window === "undefined") return seed;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as T;
  } catch {
    return seed;
  }
}

function write<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event("armada:mock:update"));
}

export function getSubjects() { return read(SUBJECTS_KEY, seedSubjects); }
export function getClasses() { return read(CLASSES_KEY, seedClasses); }
export function getNotices() { return read(NOTICES_KEY, seedNotices); }

export function createSubject(input: Omit<SchoolSubject, "id">) {
  const next = { ...input, id: crypto.randomUUID() };
  write(SUBJECTS_KEY, [next, ...getSubjects()]);
  return next;
}

export function deleteSubject(id: string) {
  write(SUBJECTS_KEY, getSubjects().filter((item) => item.id !== id));
  write(CLASSES_KEY, getClasses().filter((item) => item.subjectId !== id));
}

export function createClass(input: Omit<SchoolClass, "id">) {
  const next = { ...input, id: crypto.randomUUID() };
  write(CLASSES_KEY, [next, ...getClasses()]);
  return next;
}

export function deleteClass(id: string) { write(CLASSES_KEY, getClasses().filter((item) => item.id !== id)); }

export function createNotice(input: Omit<SchoolNotice, "id" | "createdAt">) {
  const next = { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
  write(NOTICES_KEY, [next, ...getNotices()]);
  return next;
}

export function deleteNotice(id: string) { write(NOTICES_KEY, getNotices().filter((item) => item.id !== id)); }
