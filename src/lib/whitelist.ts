import { z } from "zod";

export const LORE_MAX = 20000;
export const LORE_MIN = 50;

const int = (min: number, max: number, msg: string) =>
  z.coerce.number({ message: msg }).int(msg).min(min, msg).max(max, msg);

export const whitelistSchema = z.object({
  character_name: z
    .string()
    .trim()
    .min(2, "Informe o nome do personagem")
    .max(100, "Máximo 100 caracteres"),
  character_age: int(1, 200, "Idade do personagem inválida"),
  real_name: z.string().trim().min(2, "Informe seu nome real").max(100, "Máximo 100 caracteres"),
  real_age: int(18, 120, "Este servidor é exclusivo para maiores de 18 anos"),
  adult_confirmed: z.literal(true, { message: "Você precisa confirmar que tem mais de 18 anos" }),
  character_lore: z
    .string()
    .trim()
    .min(LORE_MIN, `A lore precisa ter pelo menos ${LORE_MIN} caracteres`)
    .max(LORE_MAX, `A lore pode ter no máximo ${LORE_MAX.toLocaleString("pt-BR")} caracteres`),
});

export type WhitelistInput = z.infer<typeof whitelistSchema>;
