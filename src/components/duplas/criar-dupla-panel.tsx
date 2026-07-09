import { useEffect, useState } from "react";
import { Shuffle, Plus, Users } from "lucide-react";
import { getDb } from "../../lib/db";
import { calcularBois } from "../../lib/regras-bois";

interface CabeceiroOpcao {
  id: number;
  nome: string;
  hc: number;
}

interface PezeiroOpcao {
  id: number;
  nome: string;
  hc: number;
}

export interface CriarDuplaPanelProps {
  provaId: number;
  /** Chamado depois que as duplas são salvas com sucesso, pra a tela pai recarregar a lista. */
  onDuplasCriadas: () => void;
}

export default function CriarDuplaPanel({ provaId, onDuplasCriadas }: CriarDuplaPanelProps) {
  const [cabeceiros, setCabeceiros] = useState<CabeceiroOpcao[]>([]);
  const [pezeiros, setPezeiros] = useState<PezeiroOpcao[]>([]);
  const [cabeceiroId, setCabeceiroId] = useState<number | "">("");
  // Pezeiros que já formam dupla com o cabeceiro selecionado nesta prova (não podem repetir com o MESMO cabeceiro).
  const [pezeirosUsados, setPezeirosUsados] = useState<Set<number>>(new Set());
  const [selecionados, setSelecionados] = useState<Set<number>>(new Set());
  const [qtdSorteio, setQtdSorteio] = useState(1);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    async function carregarOpcoes() {
      const db = await getDb();
      const cabs = await db.select<CabeceiroOpcao[]>(
        "SELECT id, nome, hc FROM cabeceiros WHERE prova_id = $1 ORDER BY nome",
        [provaId]
      );
      const pezs = await db.select<PezeiroOpcao[]>(
        "SELECT id, nome, hc FROM pezeiros WHERE prova_id = $1 ORDER BY nome",
        [provaId]
      );
      setCabeceiros(cabs);
      setPezeiros(pezs);
    }
    carregarOpcoes();
  }, [provaId]);

  /** Toda vez que o cabeceiro muda, recarrega quais pezeiros já formam dupla com ele e limpa a seleção. */
  useEffect(() => {
    async function carregarUsados() {
      if (!cabeceiroId) {
        setPezeirosUsados(new Set());
        return;
      }
      const db = await getDb();
      const rows = await db.select<{ pezeiro_id: number }[]>(
        "SELECT pezeiro_id FROM duplas WHERE prova_id = $1 AND cabeceiro_id = $2",
        [provaId, cabeceiroId]
      );
      setPezeirosUsados(new Set(rows.map((r) => r.pezeiro_id)));
    }
    setSelecionados(new Set());
    carregarUsados();
  }, [cabeceiroId, provaId]);

  const pezeirosDisponiveis = pezeiros.filter((p) => !pezeirosUsados.has(p.id));

  function toggleSelecionado(id: number) {
    setSelecionados((prev) => {
      const novo = new Set(prev);
      if (novo.has(id)) {
        novo.delete(id);
      } else {
        novo.add(id);
      }
      return novo;
    });
  }

  /** Sorteia N pezeiros aleatórios dentre os disponíveis (exclui já usados com este cabeceiro e já selecionados). */
  function sortear() {
    const disponiveis = pezeirosDisponiveis
      .map((p) => p.id)
      .filter((id) => !selecionados.has(id));
    const embaralhados = [...disponiveis].sort(() => Math.random() - 0.5);
    const escolhidos = embaralhados.slice(0, qtdSorteio);
    setSelecionados((prev) => new Set([...prev, ...escolhidos]));
  }

  async function handleCriarDuplas() {
    setErro(null);

    if (!cabeceiroId) {
      setErro("Selecione um cabeceiro.");
      return;
    }
    if (selecionados.size === 0) {
      setErro("Selecione ou sorteie ao menos um pezeiro.");
      return;
    }

    setSalvando(true);
    try {
      const db = await getDb();
      const cabeceiro = cabeceiros.find((c) => c.id === cabeceiroId)!;

      const maxNumeroResult = await db.select<{ max: number | null }[]>(
        "SELECT MAX(numero) as max FROM duplas WHERE prova_id = $1",
        [provaId]
      );
      let proximoNumero = (maxNumeroResult[0]?.max ?? 0) + 1;

      for (const pezeiroId of selecionados) {
        const pezeiro = pezeiros.find((p) => p.id === pezeiroId)!;
        const hcDupla = cabeceiro.hc + pezeiro.hc;
        const bois = await calcularBois(db, provaId, hcDupla);

        await db.execute(
          `INSERT INTO duplas (prova_id, numero, cabeceiro_id, pezeiro_id, hc_dupla, bois, boi_final, para_ganhar)
           VALUES ($1, $2, $3, $4, $5, $6, 0, 0)`,
          [provaId, proximoNumero, cabeceiroId, pezeiroId, hcDupla, bois]
        );
        proximoNumero += 1;
      }

      // Atualiza a lista de "já usados" localmente, sem precisar esperar o próximo carregamento.
      setPezeirosUsados((prev) => new Set([...prev, ...selecionados]));
      setSelecionados(new Set());
      onDuplasCriadas();
    } catch (e) {
      console.error(e);
      setErro("Erro ao salvar as duplas. Tente novamente.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="w-full shrink-0 rounded-2xl bg-white p-5 shadow-sm lg:w-80">
      <div className="mb-4 flex items-center gap-2.5">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
          <Users size={15} />
        </span>
        <h2 className="font-bold text-slate-900">Criar Duplas</h2>
      </div>

      <div className="mb-4">
        <label className="mb-1.5 block text-xs text-slate-500">Cabeceiro</label>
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

      <div className="mb-4 flex items-end gap-2">
        <div className="flex-1">
          <label className="mb-1.5 block text-xs text-slate-500">Sortear quantos?</label>
          <input
            type="number"
            min={1}
            max={pezeirosDisponiveis.length || 1}
            value={qtdSorteio}
            onChange={(e) => setQtdSorteio(Number(e.target.value))}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
          />
        </div>
        <button
          type="button"
          onClick={sortear}
          disabled={!cabeceiroId || pezeirosDisponiveis.length === 0}
          className="flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Shuffle size={16} />
          Sortear
        </button>
      </div>

      <p className="mb-1.5 text-xs text-slate-500">Ou selecione manualmente:</p>
      <div className="mb-4 max-h-56 overflow-y-auto rounded-xl border border-slate-100">
        {!cabeceiroId ? (
          <p className="p-3 text-center text-xs text-slate-400">
            Selecione um cabeceiro primeiro.
          </p>
        ) : pezeirosDisponiveis.length === 0 ? (
          <p className="p-3 text-center text-xs text-slate-400">
            Todos os pezeiros já formam dupla com este cabeceiro.
          </p>
        ) : (
          pezeirosDisponiveis.map((p) => (
            <label
              key={p.id}
              className="flex cursor-pointer items-center gap-2 border-b border-slate-50 px-3 py-2 text-sm last:border-0 hover:bg-slate-50"
            >
              <input
                type="checkbox"
                checked={selecionados.has(p.id)}
                onChange={() => toggleSelecionado(p.id)}
              />
              {p.nome} — HC {p.hc.toFixed(1).replace(".", ",")}
            </label>
          ))
        )}
      </div>

      {pezeirosUsados.size > 0 && (
        <p className="mb-3 text-xs text-slate-400">
          {pezeirosUsados.size} pezeiro(s) já em dupla com este cabeceiro (ocultos da lista).
        </p>
      )}

      {erro && <p className="mb-3 text-xs font-medium text-red-500">{erro}</p>}

      <button
        type="button"
        onClick={handleCriarDuplas}
        disabled={salvando}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/30 transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Plus size={16} />
        {salvando ? "Salvando..." : `Criar ${selecionados.size || ""} dupla(s)`}
      </button>
    </div>
  );
}
