import type { WhitelistInput } from "@/lib/whitelist";

export type MockApplicationStatus = "pending" | "approved" | "interview" | "admitted" | "rejected";
export type MockApplication = {
  real_name: string; real_age: string; adult_confirmed: boolean; character_name: string; character_age: string; character_lore: string; house_preference_1: string; house_preference_2: string; discord_username: string;
  id: string;
  created_at: string;
  status: MockApplicationStatus;
  staff_response: string | null;
  reviewed_at: string | null;
  reviewed_by_name: string | null;
  assigned_house: string | null;
};

export type WorkArea = "professor" | "moderacao" | "lore-maker";
export type WorkApplicationStatus = "pending" | "approved" | "rejected";
export type MockWorkApplication = {
  id: string;
  area: WorkArea;
  areaLabel: string;
  created_at: string;
  status: WorkApplicationStatus;
  applicant: string;
  discord: string;
  answers: Record<string, string>;
  staff_response: string | null;
};

const APP_KEY = "armada:mock:applications";
const WORK_KEY = "armada:mock:work-applications";

export const MOCK_USER = {
  id: "mock-user-muni",
  discordId: "151586375963698154",
  displayName: "Muni Caligari",
  handle: "muni_caligari",
  avatar: "https://api.dicebear.com/7.x/initials/svg?seed=Muni&backgroundColor=0b0a0e&textColor=c8a24a",
};

const seedApplications: MockApplication[] = [
  {
    id: "mock-001",
    real_name: "Muni Caligari",
    real_age: "25",
    adult_confirmed: true,
    character_name: "Muni Caligari",
    character_age: "16",
    character_lore: "Muni cresceu longe dos registros oficiais e descobriu a magia em manifestações espontâneas que a família tentou esconder. Ao chegar a Hogwarts, pretende descobrir por que seu nome foi esquecido pelo Livro de Admissão.",
    house_preference_1: "Sonserina",
    house_preference_2: "Corvinal",
    discord_username: MOCK_USER.handle,
    created_at: "2026-11-20T21:17:00.000Z",
    status: "admitted",
    staff_response: "Sua história foi ajustada e aprovada definitivamente. Bem-vinda ao programa extraordinário de Hogwarts.",
    reviewed_at: "2026-11-21T18:18:00.000Z",
    reviewed_by_name: "Helena Blackwood",
    assigned_house: "Sonserina",
  },
  {
    id: "mock-002",
    real_name: "Luna Martins",
    real_age: "23",
    adult_confirmed: true,
    character_name: "Lysandra Vale",
    character_age: "17",
    character_lore: "Lysandra descobriu que o próprio nome desaparecia de documentos mágicos sempre que alguém tentava registrá-lo. Sua família passou anos tentando descobrir a origem do fenômeno.",
    house_preference_1: "Corvinal",
    house_preference_2: "Lufa-Lufa",
    discord_username: "luna.martins",
    created_at: "2026-12-02T14:30:00.000Z",
    status: "pending",
    staff_response: null,
    reviewed_at: null,
    reviewed_by_name: null,
    assigned_house: null,
  },
  {
    id: "mock-003",
    real_name: "Arthur Souza",
    real_age: "28",
    adult_confirmed: true,
    character_name: "Cedric Rowe",
    character_age: "18",
    character_lore: "Cedric passou a infância entre famílias bruxas e trouxas, escondendo manifestações mágicas que ninguém conseguia explicar. Seu maior medo é ser apagado novamente.",
    house_preference_1: "Grifinória",
    house_preference_2: "Sonserina",
    discord_username: "arthur.rowe",
    created_at: "2026-12-01T10:10:00.000Z",
    status: "approved",
    staff_response: "Sua carta foi aprovada. Agora siga para a etapa de entrevista.",
    reviewed_at: "2026-12-01T18:22:00.000Z",
    reviewed_by_name: "Helena Blackwood",
    assigned_house: null,
  },
  {
    id: "mock-004",
    real_name: "Bianca Reis",
    real_age: "21",
    adult_confirmed: true,
    character_name: "Morgana Reed",
    character_age: "17",
    character_lore: "Morgana sempre acreditou que sua família escondia alguma coisa sobre sua origem, mas nunca conseguiu encontrar respostas suficientes nos arquivos antigos.",
    house_preference_1: "Lufa-Lufa",
    house_preference_2: "Corvinal",
    discord_username: "bianca.reis",
    created_at: "2026-11-29T09:45:00.000Z",
    status: "interview",
    staff_response: "Carta aprovada. A entrevista está pendente de conclusão.",
    reviewed_at: "2026-11-29T15:10:00.000Z",
    reviewed_by_name: "Rafael Dumbledore",
    assigned_house: null,
  },
  {
    id: "mock-005",
    real_name: "Caio Lima",
    real_age: "24",
    adult_confirmed: true,
    character_name: "Elias North",
    character_age: "16",
    character_lore: "Elias conhece pouco sobre a própria família e acredita que sua entrada em Hogwarts foi um erro que alguém poderoso tenta esconder.",
    house_preference_1: "Sonserina",
    house_preference_2: "Grifinória",
    discord_username: "caio.lima",
    created_at: "2026-11-28T17:05:00.000Z",
    status: "rejected",
    staff_response: "Precisamos de mais desenvolvimento na origem do personagem e uma relação mais clara com o conceito da geração esquecida.",
    reviewed_at: "2026-11-28T20:40:00.000Z",
    reviewed_by_name: "Helena Blackwood",
    assigned_house: null,
  },
  {
    id: "mock-006",
    real_name: "Isabela Costa",
    real_age: "27",
    adult_confirmed: true,
    character_name: "Elara Moon",
    character_age: "17",
    character_lore: "Elara nasceu em uma família de pesquisadores e cresceu cercada por livros, mapas e relatos de fenômenos mágicos que ninguém queria registrar.",
    house_preference_1: "Corvinal",
    house_preference_2: "Sonserina",
    discord_username: "elara.moon",
    created_at: "2026-11-25T12:00:00.000Z",
    status: "admitted",
    staff_response: "Admissão concluída com sucesso.",
    reviewed_at: "2026-11-26T19:00:00.000Z",
    reviewed_by_name: "Rafael Dumbledore",
    assigned_house: "Corvinal",
  },
  {
    id: "mock-007",
    real_name: "Marina Alves",
    real_age: "30",
    adult_confirmed: true,
    character_name: "Iris Wren",
    character_age: "18",
    character_lore: "Iris percebeu desde cedo que objetos mágicos pareciam esquecer que haviam pertencido a ela, deixando apenas pequenas pistas para serem encontradas.",
    house_preference_1: "Grifinória",
    house_preference_2: "Lufa-Lufa",
    discord_username: "marina.wren",
    created_at: "2026-11-24T08:30:00.000Z",
    status: "pending",
    staff_response: null,
    reviewed_at: null,
    reviewed_by_name: null,
    assigned_house: null,
  },
  {
    id: "mock-008",
    real_name: "João Prado",
    real_age: "26",
    adult_confirmed: true,
    character_name: "Noah Vane",
    character_age: "17",
    character_lore: "Noah cresceu acreditando que era apenas um bruxo comum, até perceber que seu nome desaparecia das listas oficiais poucos dias depois de ser escrito.",
    house_preference_1: "Lufa-Lufa",
    house_preference_2: "Sonserina",
    discord_username: "noah.vane",
    created_at: "2026-11-22T14:10:00.000Z",
    status: "rejected",
    staff_response: "A proposta é interessante, mas a lore precisa explicar melhor o motivo do esquecimento.",
    reviewed_at: "2026-11-22T19:30:00.000Z",
    reviewed_by_name: "Helena Blackwood",
    assigned_house: null,
  },
];

const seedWorkApplications: MockWorkApplication[] = [
  { id: "work-001", area: "professor", areaLabel: "Professor", created_at: "2026-12-02T09:30:00.000Z", status: "pending", applicant: "Luna Martins", discord: "luna.martins", answers: { "Matéria": "Poções", "Experiência": "Dois anos de RP e experiência com aulas narrativas.", "Disponibilidade": "Noites e finais de semana." }, staff_response: null },
  { id: "work-002", area: "moderacao", areaLabel: "Moderação", created_at: "2026-12-01T16:00:00.000Z", status: "approved", applicant: "Arthur Souza", discord: "arthur.souza", answers: { "Experiência": "Moderação em comunidades de RP.", "Conflitos": "Escutaria as partes, verificaria as regras e registraria a decisão." }, staff_response: "Aprovado pela equipe." },
  { id: "work-003", area: "lore-maker", areaLabel: "Lore Maker", created_at: "2026-11-30T11:15:00.000Z", status: "rejected", applicant: "Bianca Reis", discord: "bianca.reis", answers: { "Experiência": "Escrita de fantasia e criação de personagens.", "Proposta": "Criar eventos ligados à história da geração esquecida." }, staff_response: "A proposta é boa, mas precisamos de mais detalhes neste momento." },
  { id: "work-004", area: "professor", areaLabel: "Professor", created_at: "2026-11-28T18:20:00.000Z", status: "pending", applicant: "Isabela Costa", discord: "isabela.costa", answers: { "Matéria": "História da Magia", "Experiência": "Professora em RP por três anos.", "Disponibilidade": "Finais de semana." }, staff_response: null },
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

export function getApplications(): MockApplication[] { return read(APP_KEY, seedApplications); }
export function getMyApplications(): MockApplication[] { return getApplications().filter((a) => a.discord_username === MOCK_USER.handle); }
export function createApplication(input: WhitelistInput): MockApplication {
  const app: MockApplication = { ...input, real_age: String(input.real_age), character_age: String(input.character_age), house_preference_1: input.house_preference_1, house_preference_2: input.house_preference_2, id: crypto.randomUUID(), created_at: new Date().toISOString(), status: "pending", staff_response: null, reviewed_at: null, reviewed_by_name: null, assigned_house: null };
  write(APP_KEY, [app, ...getApplications()]);
  return app;
}

export function updateApplication(id: string, patch: Partial<MockApplication>) {
  write(APP_KEY, getApplications().map((a) => a.id === id ? { ...a, ...patch } : a));
}

export function getWorkApplications(): MockWorkApplication[] { return read(WORK_KEY, seedWorkApplications); }
export function hasWorkApplication(area: WorkArea): boolean { return getWorkApplications().some((a) => a.area === area && a.discord === MOCK_USER.handle && a.status !== "rejected"); }
export function createWorkApplication(app: Omit<MockWorkApplication, "id" | "created_at" | "status" | "staff_response">) {
  const next: MockWorkApplication = { ...app, id: crypto.randomUUID(), created_at: new Date().toISOString(), status: "pending", staff_response: null };
  write(WORK_KEY, [next, ...getWorkApplications()]);
  return next;
}
export function updateWorkApplication(id: string, patch: Partial<MockWorkApplication>) {
  write(WORK_KEY, getWorkApplications().map((a) => a.id === id ? { ...a, ...patch } : a));
}

export function clearMockData() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(APP_KEY);
  localStorage.removeItem(WORK_KEY);
  window.dispatchEvent(new Event("armada:mock:update"));
}
