import Database from "@tauri-apps/plugin-sql";

let dbInstance: Database | null = null;

/** Retorna a instância única do banco (SQLite), abrindo a conexão na primeira chamada. */
export async function getDb(): Promise<Database> {
  if (!dbInstance) {
    dbInstance = await Database.load("sqlite:laco.db");
  }
  return dbInstance;
}
