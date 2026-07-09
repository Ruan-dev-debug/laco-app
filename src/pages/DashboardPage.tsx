import { useEffect, useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import PageHeader from "../components/layout/page-header";
import StatBox from "../components/ui/stat-box";
import DashboardDuplasTable, {
  type DashboardDuplaRow,
} from "../components/dashboard/dashboard-duplas-table";
import { getDb } from "../lib/db";
import {
  buscarDuplasPorCabeceiro,
  buscarParaGanharDaProva,
  buscarResumoProva,
  salvarTempo,
  salvarBoiFinalCalculado,
  type ResumoProva,
} from "../lib/duplas";
import { useProva } from "../contexts/prova-context";

interface CabeceiroOpcao {
  id: number;
  nome: string;
  hc: number;
}

function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/);
  const primeira = partes[0]?.[0] ?? "";
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : "";
  return (primeira + ultima).toUpperCase();
}

export default function DashboardPage() {
  const { provaId } = useProva();

  const [cabeceiros, setCabeceiros] = useState<CabeceiroOpcao[]>([]);
  const [cabeceiroId, setCabeceiroId] = useState<number | "">("");
  const [duplas, setDuplas] = useState<DashboardDuplaRow[]>([]);
  const [filtroPezeiro, setFiltroPezeiro] = useState("");
  const [paraGanhar, setParaGanhar] = useState<number | null>(null);
  const [resumo, setResumo] = useState<ResumoProva>({
    totalPezeiros: 0,
    totalDuplas: 0,
    totalBois: 0,
  });
  const [carregando, setCarregando] = useState(true);

  async function carregarCabeceiros() {
    if (!provaId) return;
    const db = await getDb();
    const rows = await db.select<CabeceiroOpcao[]>(
      "SELECT id, nome, hc FROM cabeceiros WHERE prova_id = $1 ORDER BY nome",
      [provaId]
    );
    setCabeceiros(rows);
    if (rows.length > 0 && cabeceiroId === "") {
      setCabeceiroId(rows[0].id);
    }
  }

  async function carregarResumoEParaGanhar() {
    if (!provaId) return;
    const [r, pg] = await Promise.all([
      buscarResumoProva(provaId),
      buscarParaGanharDaProva(provaId),
    ]);
    setResumo(r);
    setParaGanhar(pg);
  }

  async function carregarDuplasDoCabeceiro() {
    if (!provaId || !cabeceiroId) {
      setDuplas([]);
      return;
    }
    setCarregando(true);
    const rows = await buscarDuplasPorCabeceiro(provaId, cabeceiroId);
    setDuplas(
      rows.map((d) => ({
        id: d.id,
        numero: d.numero,
        pezeiroIniciais: iniciais(d.pezeiro_nome),
        pezeiroNome: d.pezeiro_nome,
        hcPez: d.hc_pez,
        hcDupla: d.hc_dupla,
        bois: d.bois,
        tempos: [d.tempo_1, d.tempo_2, d.tempo_3, d.tempo_4, d.tempo_5],
      }))
    );
    setCarregando(false);
  }

  useEffect(() => {
    carregarCabeceiros();
    carregarResumoEParaGanhar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provaId]);

  useEffect(() => {
    carregarDuplasDoCabeceiro();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provaId, cabeceiroId]);

  async function handleTempoChange(duplaId: number, tempoIndex: number, valor: number | null) {
    await salvarTempo(duplaId, tempoIndex, valor);

    // Recalcula e persiste o novo Boi Final (menor tempo) dessa dupla.
    setDuplas((prev) => {
      const atualizado = prev.map((d) => {
        if (d.id !== duplaId) return d;
        const novosTempos = [...d.tempos];
        novosTempos[tempoIndex] = valor;
        salvarBoiFinalCalculado(duplaId, novosTempos);
        return { ...d, tempos: novosTempos };
      });
      return atualizado;
    });

    // O "Para Ganhar" é global (prova inteira), então qualquer edição pode mudar o menor tempo geral.
    const novoParaGanhar = await buscarParaGanharDaProva(provaId!);
    setParaGanhar(novoParaGanhar);
  }

  const cabeceiroSelecionado = cabeceiros.find((c) => c.id === cabeceiroId);

  const duplasFiltradas = useMemo(() => {
    if (!filtroPezeiro.trim()) return duplas;
    const termo = filtroPezeiro.trim().toLowerCase();
    return duplas.filter((d) => d.pezeiroNome.toLowerCase().includes(termo));
  }, [duplas, filtroPezeiro]);

  if (!provaId) {
    return (
      <div className="-m-6 min-h-screen bg-slate-50 p-10 lg:-m-10">
        <p className="text-sm text-slate-500">
          Selecione uma prova em "Provas" para ver o Dashboard.
        </p>
      </div>
    );
  }

  return (
    <div className="-m-6 min-h-screen bg-slate-50 lg:-m-10">
      <PageHeader
        title="Dashboard"
        subtitle="Selecione um cabeceiro para ver as duplas com todos os pezeiros"
        action={
          <button className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/30 transition-colors hover:bg-blue-700">
            <Download size={16} />
            Exportar PDF
          </button>
        }
      />

      <div className="space-y-5 p-6 lg:p-10">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
              1 · Selecionar Cabeceiro
            </p>
            <select
              value={cabeceiroId}
              onChange={(e) => setCabeceiroId(e.target.value ? Number(e.target.value) : "")}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Selecione...</option>
              {cabeceiros.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome} (HC {c.hc.toFixed(1).replace(".", ",")})
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
              2 · Selecionar Pezeiro (opcional)
            </p>
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={filtroPezeiro}
                onChange={(e) => setFiltroPezeiro(e.target.value)}
                placeholder="Buscar pezeiro pelo nome..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
              Resumo da Prova
            </p>
            <div className="grid grid-cols-3 gap-2">
              <StatBox value={resumo.totalPezeiros} label="Pezeiros" tone="blue" />
              <StatBox value={resumo.totalDuplas} label="Duplas" tone="purple" />
              <StatBox value={resumo.totalBois} label="Total Bois" tone="green" />
            </div>
          </div>
        </div>

        {carregando ? (
          <p className="text-sm text-slate-400">Carregando...</p>
        ) : !cabeceiroSelecionado ? (
          <p className="text-sm text-slate-400">Selecione um cabeceiro para ver as duplas.</p>
        ) : (
          <DashboardDuplasTable
            cabeceiroNome={cabeceiroSelecionado.nome}
            hcCabeceiro={cabeceiroSelecionado.hc}
            duplas={duplasFiltradas}
            paraGanhar={paraGanhar}
            onTempoChange={handleTempoChange}
          />
        )}
      </div>
    </div>
  );
}
