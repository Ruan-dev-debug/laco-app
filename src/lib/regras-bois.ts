import type Database from "@tauri-apps/plugin-sql";

export interface RegraBoiDb {
  id: number;
  hc_min: number;
  hc_max: number;
  bois: number;
  ordem: number;
}

/** Regras padrão inseridas automaticamente ao criar uma nova prova. */
export const REGRAS_PADRAO: Omit<RegraBoiDb, "id">[] = [
  { hc_min: 2.0, hc_max: 3.3, bois: 1, ordem: 0 },
  { hc_min: 3.4, hc_max: 5.5, bois: 2, ordem: 1 },
  { hc_min: 5.6, hc_max: 7.5, bois: 3, ordem: 2 },
  { hc_min: 7.6, hc_max: 9.5, bois: 4, ordem: 3 },
  { hc_min: 9.6, hc_max: 11.5, bois: 5, ordem: 4 },
  { hc_min: 12.0, hc_max: 14.5, bois: 6, ordem: 5 },
];

/** Busca, na tabela regras_bois da prova, a faixa em que o hcDupla se encaixa e retorna a qtd. de bois. */
export async function calcularBois(
  db: Database,
  provaId: number,
  hcDupla: number
): Promise<number> {
  const rows = await db.select<{ bois: number }[]>(
    `SELECT bois FROM regras_bois
     WHERE prova_id = $1 AND $2 >= hc_min AND $2 <= hc_max
     ORDER BY ordem LIMIT 1`,
    [provaId, hcDupla]
  );
  // Se o HC não cair em nenhuma faixa cadastrada, assume 1 boi como padrão de segurança.
  return rows[0]?.bois ?? 1;
}

/** Insere as regras padrão para uma prova recém-criada. */
export async function seedRegrasPadrao(db: Database, provaId: number) {
  for (const r of REGRAS_PADRAO) {
    await db.execute(
      "INSERT INTO regras_bois (prova_id, hc_min, hc_max, bois, ordem) VALUES ($1, $2, $3, $4, $5)",
      [provaId, r.hc_min, r.hc_max, r.bois, r.ordem]
    );
  }
}
