import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Trophy, Plus, LogOut } from "lucide-react";
import PageHeader from "../components/layout/page-header";
import { getDb } from "../lib/db";
import { seedRegrasPadrao } from "../lib/regras-bois";
import { useProva } from "../contexts/prova-context";

interface Prova {
  id: number;
  nome: string;
  data: string | null;
  local: string | null;
}

export default function ProvasPage() {
  const [provas, setProvas] = useState<Prova[]>([]);
  const [nome, setNome] = useState("");
  const [data, setData] = useState("");
  const [local, setLocal] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const { provaId, provaNome, selecionarProva, sairDaProva } = useProva();
  const navigate = useNavigate();

  function handleEntrar(id: number, nome: string) {
    selecionarProva(id, nome);
    navigate("/dashboard");
  }

  async function carregarProvas() {
    const db = await getDb();
    const rows = await db.select<Prova[]>(
      "SELECT id, nome, data, local FROM provas ORDER BY id DESC"
    );
    setProvas(rows);
    setCarregando(false);
  }

  useEffect(() => {
    carregarProvas();
  }, []);

  async function handleCriar(e: FormEvent) {
    e.preventDefault();
    setErro(null);

    if (!nome.trim()) {
      setErro("Informe o nome da prova.");
      return;
    }

    const db = await getDb();
    const result = await db.execute(
      "INSERT INTO provas (nome, data, local) VALUES ($1, $2, $3)",
      [nome.trim(), data || null, local || null]
    );
    const novaProvaId = Number(result.lastInsertId);

    await seedRegrasPadrao(db, novaProvaId);

    setNome("");
    setData("");
    setLocal("");
    await carregarProvas();
  }

  return (
    <div className="-m-6 min-h-screen bg-slate-50 lg:-m-10">
      <PageHeader
        title="Provas"
        subtitle="Crie ou selecione a prova em que você quer trabalhar"
        action={
          provaId ? (
            <button
              type="button"
              onClick={sairDaProva}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              <LogOut size={16} />
              Sair de "{provaNome}"
            </button>
          ) : undefined
        }
      />

      <div className="space-y-5 p-6 lg:p-10">
        <form onSubmit={handleCriar} className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-bold text-slate-900">Nova Prova</h2>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="mb-1.5 block text-xs text-slate-500">Nome</label>
              <input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Copa Laço 2026"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-slate-500">Data</label>
              <input
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-slate-500">Local</label>
              <input
                value={local}
                onChange={(e) => setLocal(e.target.value)}
                placeholder="Ex: Parque de Exposições"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <button
              type="submit"
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/30 hover:bg-blue-700"
            >
              <Plus size={16} />
              Criar
            </button>
          </div>
          {erro && <p className="mt-2.5 text-xs font-medium text-red-500">{erro}</p>}
        </form>

        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-bold text-slate-900">Provas cadastradas</h2>
          {carregando ? (
            <p className="text-sm text-slate-400">Carregando...</p>
          ) : provas.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              Nenhuma prova cadastrada ainda.
            </p>
          ) : (
            <ul className="divide-y divide-slate-50">
              {provas.map((p) => {
                const ativa = p.id === provaId;
                return (
                  <li key={p.id} className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                        <Trophy size={16} />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{p.nome}</p>
                        <p className="text-xs text-slate-400">
                          {p.data ?? "sem data"} {p.local ? `· ${p.local}` : ""}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleEntrar(p.id, p.nome)}
                      className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                        ativa
                          ? "bg-green-100 text-green-700"
                          : "bg-blue-600 text-white hover:bg-blue-700"
                      }`}
                    >
                      {ativa ? "Prova ativa" : "Entrar"}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
