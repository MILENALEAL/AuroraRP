export type MagicOption = {
  kind: "blood" | "trait";
  code: string;
  label: string;
  role_id: string;
  weight: number;
  description: string;
  sort_order: number;
};
export type MagicOrigin = {
  discord_id: string;
  bloodline: string;
  trait: string | null;
  rolled_at: string;
  trait_rolled_at: string | null;
  roles_applied_at: string | null;
  official_at: string | null;
  primary_character_id: string | null;
};
export const originNames: Record<string, string> = {
  half_blood: "Mestiço",
  muggleborn: "Nascido trouxa",
  pure_blood: "Sangue-puro",
  none: "Sem Característica",
  legilimens: "Legilimente",
  occlumens: "Oclumente",
  empath: "Empata",
  nonverbal: "Magia Não Verbal",
  seer: "Vidente",
  metamorphmagus: "Metamorfomago",
  parseltongue: "Ofidioglota",
};
export function originName(code: string | null | undefined) {
  return code ? (originNames[code] ?? code) : "Não revelada";
}
