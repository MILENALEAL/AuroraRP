export const coreSubjects = [
  "Astronomia",
  "Defesa Contra as Artes das Trevas (D.C.A.T.)",
  "Feitiços",
  "Herbologia",
  "História da Magia",
  "Poções",
  "Transfiguração",
];
export const electiveSubjects = [
  "Adivinhação",
  "Alquimia",
  "Aritmância",
  "Runas Antigas",
  "Estudos Trouxas",
  "Trato com Criaturas Mágicas",
  "Teoria Mágica",
];
export const careers = [
  "Auror",
  "Medi-bruxo",
  "Magizoologista",
  "Desfazedor de Feitiços",
  "Alquimista",
  "Obliviador",
  "Pesquisador Mágico",
  "Professor",
];
export const curriculum = [
  {
    year: 1,
    title: "Fundamentos",
    subjects: [...coreSubjects, "Voo"].join(", "),
    criteria: "Frequência mínima, atividades e aprovação com nota ≥ 6 em todas as disciplinas.",
  },
  {
    year: 2,
    title: "Exploração",
    subjects: `7 obrigatórias: ${coreSubjects.join(", ")}. 2 optativas entre: ${electiveSubjects.join(", ")}.`,
    criteria: "N.O.M.s: somente matérias com nota ≥ 8 habilitam para o nível avançado no 3º ano.",
  },
  {
    year: 3,
    title: "Domínio",
    subjects:
      "Matérias avançadas qualificadas nos N.O.M.s + possíveis especializações (Aparatação, Legilimência, Oclumência) com requisitos próprios.",
    criteria:
      "N.I.E.M.s: pelo menos cinco aprovações com nota ≥ 8, incluindo todas as obrigatórias da carreira pretendida.",
  },
  {
    year: 4,
    title: "Estágio",
    subjects: `Estágio profissional obrigatório: ${careers.join(", ")}.`,
    criteria:
      "Avaliação prática sob supervisão. Diploma concedido somente após aprovação no estágio.",
  },
];
export const gradeScale = [
  ["O", "Ótimo", "10"],
  ["E", "Excede Expectativas", "8–9"],
  ["A", "Aceitável", "6–7"],
  ["I", "Insatisfatório", "4–5"],
  ["D", "Deplorável", "2–3"],
  ["T", "Trasgo", "0–1"],
] as const;
export function gradeForScore(score: number) {
  if (!Number.isInteger(score) || score < 0 || score > 10)
    throw new Error("Nota inteira de 0 a 10.");
  return score === 10
    ? "O"
    : score >= 8
      ? "E"
      : score >= 6
        ? "A"
        : score >= 4
          ? "I"
          : score >= 2
            ? "D"
            : "T";
}
