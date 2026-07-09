import Avatar from "../ui/avatar";
import LiveBadge from "../ui/live-badge";
import { calcularBoiFinal } from "../../lib/duplas";

export interface DashboardDuplaRow {
  id: number;
  numero: number;
  pezeiroIniciais: string;
  pezeiroNome: string;
  hcPez: number;
  hcDupla: number;
  bois: number;
  tempos: (number | null)[];
}

export interface DashboardDuplasTableProps {
  cabeceiroNome: string;
  hcCabeceiro: number;
  duplas: DashboardDuplaRow[];
  /** Valor único, calculado para a prova inteira (menor Boi Final de todas as duplas, menos 0,01). */
  paraGanhar: number | null;
  aoVivo?: boolean;
  onTempoChange: (duplaId: number, tempoIndex: number, valor: number | null) => void;
}

function formatTempo(valor: number | null) {
  if (valor === null) return "–";
  return valor.toFixed(3).replace(".", ",");
}

function parseTempoInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed.replace(",", "."));
  return Number.isNaN(parsed) ? null : parsed;
}

export default function DashboardDuplasTable({
  cabeceiroNome,
  hcCabeceiro,
  duplas,
  paraGanhar,
  aoVivo = true,
  onTempoChange,
}: DashboardDuplasTableProps) {
  return (
    <div className="min-w-0 flex-1 rounded-2xl bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-bold text-slate-900">
            Duplas do Cabeceiro: <span className="text-blue-600">{cabeceiroNome}</span>
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            HC Cabeceiro:{" "}
            <span className="font-semibold text-blue-600">
              {hcCabeceiro.toFixed(1).replace(".", ",")}
            </span>{" "}
            · {duplas.length} duplas
          </p>
        </div>
        {aoVivo && <LiveBadge />}
      </div>

      {duplas.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-400">
          Nenhuma dupla encontrada para esse filtro.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="border-collapse table-fixed text-sm" style={{ width: 1016 }}>
            <colgroup>
              <col style={{ width: 40 }} />
              <col style={{ width: 160 }} />
              <col style={{ width: 70 }} />
              <col style={{ width: 70 }} />
              <col style={{ width: 56 }} />
              <col style={{ width: 64 }} />
              <col style={{ width: 64 }} />
              <col style={{ width: 64 }} />
              <col style={{ width: 64 }} />
              <col style={{ width: 64 }} />
              <col style={{ width: 70 }} />
              <col style={{ width: 70 }} />
              <col style={{ width: 70 }} />
              <col style={{ width: 90 }} />
            </colgroup>
            <thead>
              <tr>
                <th rowSpan={2} className="border-b border-slate-100 px-2 py-2 text-left text-xs font-semibold text-slate-500">#</th>
                <th rowSpan={2} className="border-b border-slate-100 px-2 py-2 text-left text-xs font-semibold text-slate-500">Pezeiro</th>
                <th rowSpan={2} className="border-b border-slate-100 px-2 py-2 text-left text-xs font-semibold text-slate-500">HC Pez.</th>
                <th rowSpan={2} className="border-b border-slate-100 px-2 py-2 text-left text-xs font-semibold text-slate-500">HC Dupla</th>
                <th rowSpan={2} className="border-b border-slate-100 px-2 py-2 text-left text-xs font-semibold text-slate-500">Bois</th>
                <th colSpan={5} className="border-b border-slate-100 bg-slate-50 px-2 py-1.5 text-center text-xs font-semibold text-slate-500">
                  Tempo de Cada Boi (seg.)
                </th>
                <th rowSpan={2} className="border-b border-slate-100 px-2 py-2 text-left text-xs font-semibold text-slate-500">Parcial</th>
                <th rowSpan={2} className="border-b border-slate-100 px-2 py-2 text-left text-xs font-semibold text-slate-500">Boi Final</th>
                <th rowSpan={2} className="border-b border-slate-100 px-2 py-2 text-left text-xs font-semibold text-slate-500">Média</th>
                <th rowSpan={2} className="border-b border-slate-100 px-2 py-2 text-left text-xs font-semibold text-slate-500">Para Ganhar</th>
              </tr>
              <tr>
                {["1º Boi", "2º Boi", "3º Boi", "4º Boi", "5º Boi"].map((label) => (
                  <th key={label} className="border-b border-slate-100 bg-slate-50 px-2 py-1.5 text-center text-xs font-medium text-slate-400">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {duplas.map((dupla) => {
                const boiFinal = calcularBoiFinal(dupla.tempos);
                const temposValidos = dupla.tempos.filter((t): t is number => t !== null);
                const parcial = temposValidos.reduce((s, t) => s + t, 0);
                const valoresMedia = temposValidos.length > 0 ? [...temposValidos, boiFinal] : [];
                const media =
                  valoresMedia.length > 0
                    ? valoresMedia.reduce((s, t) => s + t, 0) / valoresMedia.length
                    : 0;

                return (
                  <tr key={dupla.id} className="border-b border-slate-50 last:border-0">
                    <td className="px-2 py-3 text-slate-400">
                      {String(dupla.numero).padStart(2, "0")}
                    </td>
                    <td className="px-2 py-3">
                      <div className="flex items-center gap-2">
                        <Avatar initials={dupla.pezeiroIniciais} />
                        <span className="font-semibold text-slate-900">{dupla.pezeiroNome}</span>
                      </div>
                    </td>
                    <td className="px-2 py-3">
                      <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-600">
                        {dupla.hcPez.toFixed(1).replace(".", ",")}
                      </span>
                    </td>
                    <td className="px-2 py-3">
                      <span className="rounded-md bg-purple-50 px-2 py-0.5 text-xs font-semibold text-purple-600">
                        {dupla.hcDupla.toFixed(1).replace(".", ",")}
                      </span>
                    </td>
                    <td className="px-2 py-3 text-slate-700">{dupla.bois}</td>

                    {dupla.tempos.map((tempo, tempoIndex) => {
                      const habilitado = tempoIndex < dupla.bois;
                      const ehMenor = tempo !== null && tempo === boiFinal;
                      return (
                        <td key={tempoIndex} className="box-border px-1 py-2 text-center">
                          <input
                            type="text"
                            inputMode="decimal"
                            defaultValue={tempo !== null ? tempo.toString().replace(".", ",") : ""}
                            placeholder="–"
                            disabled={!habilitado}
                            aria-label={`Tempo do ${tempoIndex + 1}º boi — ${dupla.pezeiroNome}`}
                            onBlur={(e) =>
                              onTempoChange(dupla.id, tempoIndex, parseTempoInput(e.target.value))
                            }
                            className={`box-border w-full rounded-md border border-transparent bg-transparent px-1.5 py-1 text-center outline-none transition-colors placeholder:text-slate-300 ${
                              habilitado
                                ? "hover:bg-slate-50 focus:border-blue-300 focus:bg-white focus:ring-2 focus:ring-blue-100"
                                : "cursor-not-allowed opacity-40"
                            } ${ehMenor ? "font-semibold text-green-600" : "text-slate-700"}`}
                          />
                        </td>
                      );
                    })}

                    <td className="px-2 py-3 text-slate-700">{formatTempo(parcial || null)}</td>

                    <td className="px-2 py-3">
                      <span className="rounded-md bg-green-50 px-2 py-1 text-center font-semibold text-green-600">
                        {formatTempo(boiFinal || null)}
                      </span>
                    </td>

                    <td className="px-2 py-3 text-slate-700">{formatTempo(media || null)}</td>
                    <td className="px-2 py-3">
                      <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                        {paraGanhar !== null ? formatTempo(paraGanhar) : "–"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
