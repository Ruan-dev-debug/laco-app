import { getDb } from "./db";

export interface DuplaDb {
  id: number;
  numero: number;
  cabeceiro_id: number;
  cabeceiro_nome: string;
  hc_cabeceiro: number;
  pezeiro_id: number;
  pezeiro_nome: string;
  hc_pez: number;
  hc_dupla: number;
  bois: number;
  tempo_1: number | null;
  tempo_2: number | null;
  tempo_3: number | null;
  tempo_4: number | null;
  tempo_5: number | null;
  boi_final: number;
  para_ganhar: number;
}

/** Busca todas as duplas de uma prova, já com nome/HC do cabeceiro e do pezeiro. */
export async function buscarDuplas(provaId: number): Promise<DuplaDb[]> {
  const db = await getDb();
  return db.select<DuplaDb[]>(
    `SELECT
       d.id, d.numero,
       c.id as cabeceiro_id, c.nome as cabeceiro_nome, c.hc as hc_cabeceiro,
       p.id as pezeiro_id, p.nome as pezeiro_nome, p.hc as hc_pez,
       d.hc_dupla, d.bois,
       d.tempo_1, d.tempo_2, d.tempo_3, d.tempo_4, d.tempo_5,
       d.boi_final, d.para_ganhar
     FROM duplas d
     JOIN cabeceiros c ON c.id = d.cabeceiro_id
     JOIN pezeiros p ON p.id = d.pezeiro_id
     WHERE d.prova_id = $1
     ORDER BY d.numero`,
    [provaId]
  );
}

type CampoEditavel = "tempo_1" | "tempo_2" | "tempo_3" | "tempo_4" | "tempo_5" | "boi_final";

const CAMPO_POR_INDICE: CampoEditavel[] = ["tempo_1", "tempo_2", "tempo_3", "tempo_4", "tempo_5"];

/** Persiste a edição de um tempo (índice 0-4) de uma dupla específica. */
export async function salvarTempo(duplaId: number, tempoIndex: number, valor: number | null) {
  const db = await getDb();
  const campo = CAMPO_POR_INDICE[tempoIndex];
  await db.execute(`UPDATE duplas SET ${campo} = $1 WHERE id = $2`, [valor, duplaId]);
}

/** Persiste a edição do Boi Final de uma dupla específica. */
export async function salvarBoiFinal(duplaId: number, valor: number) {
  const db = await getDb();
  await db.execute("UPDATE duplas SET boi_final = $1 WHERE id = $2", [valor, duplaId]);
}

/** Remove uma dupla. */
export async function removerDupla(duplaId: number) {
  const db = await getDb();
  await db.execute("DELETE FROM duplas WHERE id = $1", [duplaId]);
}

/** Busca as duplas de um cabeceiro específico dentro da prova. */
export async function buscarDuplasPorCabeceiro(
  provaId: number,
  cabeceiroId: number
): Promise<DuplaDb[]> {
  const db = await getDb();
  return db.select<DuplaDb[]>(
    `SELECT
       d.id, d.numero,
       c.id as cabeceiro_id, c.nome as cabeceiro_nome, c.hc as hc_cabeceiro,
       p.id as pezeiro_id, p.nome as pezeiro_nome, p.hc as hc_pez,
       d.hc_dupla, d.bois,
       d.tempo_1, d.tempo_2, d.tempo_3, d.tempo_4, d.tempo_5,
       d.boi_final, d.para_ganhar
     FROM duplas d
     JOIN cabeceiros c ON c.id = d.cabeceiro_id
     JOIN pezeiros p ON p.id = d.pezeiro_id
     WHERE d.prova_id = $1 AND d.cabeceiro_id = $2
     ORDER BY d.numero`,
    [provaId, cabeceiroId]
  );
}

/** Boi Final = o menor tempo entre os tempos preenchidos da dupla (ou 0 se nenhum tempo ainda). */
export function calcularBoiFinal(tempos: (number | null)[]): number {
  const validos = tempos.filter((t): t is number => t !== null);
  if (validos.length === 0) return 0;
  return Math.min(...validos);
}

/** Persiste o Boi Final recalculado (chamar sempre depois de editar um tempo). */
export async function salvarBoiFinalCalculado(duplaId: number, tempos: (number | null)[]) {
  const novoBoiFinal = calcularBoiFinal(tempos);
  await salvarBoiFinal(duplaId, novoBoiFinal);
  return novoBoiFinal;
}

/**
 * "Para Ganhar" da prova inteira: o menor Boi Final entre TODAS as duplas de
 * TODOS os cabeceiros da prova, menos 0,01 (um centésimo). É o mesmo valor
 * exibido em todas as duplas, de qualquer cabeceiro.
 */
export async function buscarParaGanharDaProva(provaId: number): Promise<number | null> {
  const db = await getDb();
  const rows = await db.select<{ menor: number | null }[]>(
    "SELECT MIN(boi_final) as menor FROM duplas WHERE prova_id = $1 AND boi_final > 0",
    [provaId]
  );
  const menor = rows[0]?.menor;
  if (menor === null || menor === undefined) return null;
  return menor - 0.01;
}

export interface ResumoProva {
  totalPezeiros: number;
  totalDuplas: number;
  totalBois: number;
}

/** Estatísticas gerais da prova (usadas nos cards de resumo do Dashboard). */
export async function buscarResumoProva(provaId: number): Promise<ResumoProva> {
  const db = await getDb();
  const [pezeirosRow] = await db.select<{ total: number }[]>(
    "SELECT COUNT(*) as total FROM pezeiros WHERE prova_id = $1",
    [provaId]
  );
  const [duplasRow] = await db.select<{ total: number; bois: number | null }[]>(
    "SELECT COUNT(*) as total, SUM(bois) as bois FROM duplas WHERE prova_id = $1",
    [provaId]
  );
  return {
    totalPezeiros: pezeirosRow?.total ?? 0,
    totalDuplas: duplasRow?.total ?? 0,
    totalBois: duplasRow?.bois ?? 0,
  };
}
