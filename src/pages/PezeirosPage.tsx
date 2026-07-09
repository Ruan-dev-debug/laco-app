import { useEffect, useState } from "react";
import PageHeader from "../components/layout/page-header";
import StatBox from "../components/ui/stat-box";
import PezeiroForm, { type NovoPezeiro } from "../components/pezeiros/pezeiro-form";
import PezeirosList, { type Pezeiro } from "../components/pezeiros/pezeiros-list";
import { getDb } from "../lib/db";
import { useProva } from "../contexts/prova-context";

export default function PezeirosPage() {
  const { provaId } = useProva();
  const [pezeiros, setPezeiros] = useState<Pezeiro[]>([]);
  const [carregando, setCarregando] = useState(true);

  async function carregar() {
    if (!provaId) return;
    setCarregando(true);
    const db = await getDb();
    const rows = await db.select<{ id: number; nome: string; hc: number }[]>(
      "SELECT id, nome, hc FROM pezeiros WHERE prova_id = $1 ORDER BY nome",
      [provaId]
    );
    setPezeiros(rows.map((r) => ({ id: String(r.id), nome: r.nome, hc: r.hc })));
    setCarregando(false);
  }

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provaId]);

  async function handleAdd({ nome, hc }: NovoPezeiro) {
    if (!provaId) return;
    const db = await getDb();
    await db.execute(
      "INSERT INTO pezeiros (prova_id, nome, hc) VALUES ($1, $2, $3)",
      [provaId, nome, hc]
    );
    await carregar();
  }

  async function handleRemove(id: string) {
    const db = await getDb();
    await db.execute("DELETE FROM pezeiros WHERE id = $1", [Number(id)]);
    await carregar();
  }

  return (
    <div className="-m-6 min-h-screen bg-slate-50 lg:-m-10">
      <PageHeader
        title="Pezeiros"
        subtitle="Cadastre e gerencie os pezeiros do sistema"
      />

      <div className="space-y-5 p-6 lg:p-10">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <PezeiroForm onAdd={handleAdd} />
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
              Resumo
            </p>
            <StatBox value={pezeiros.length} label="Pezeiros" tone="blue" />
          </div>
        </div>

        {carregando ? (
          <p className="text-sm text-slate-400">Carregando...</p>
        ) : (
          <PezeirosList pezeiros={pezeiros} onRemove={handleRemove} />
        )}
      </div>
    </div>
  );
}
