import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import PageHeader from "../components/layout/page-header";
import DuplasResultadosTable, {
  type DuplaResultadoRow,
} from "../components/duplas-resultados/duplas-resultados-table";
import CriarDuplaPanel from "../components/duplas/criar-dupla-panel";
import { buscarDuplas, salvarTempo, salvarBoiFinal, removerDupla, type DuplaDb } from "../lib/duplas";
import { exportarDuplasPdf } from "../lib/pdf";
import { useProva } from "../contexts/prova-context";

function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/);
  const primeira = partes[0]?.[0] ?? "";
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : "";
  return (primeira + ultima).toUpperCase();
}

/** Recalcula Parcial e Média a partir dos tempos + boiFinal (mesma regra usada na tabela). */
function calcularParcialEMedia(tempos: (number | null)[], boiFinal: number) {
  const validos = tempos.filter((t): t is number => t !== null);
  const parcial = validos.reduce((s, t) => s + t, 0);
  const valoresMedia = [...validos, boiFinal];
  const media = valoresMedia.reduce((s, t) => s + t, 0) / valoresMedia.length;
  return { parcial, media };
}

function paraLinha(d: DuplaDb): DuplaResultadoRow {
  const tempos = [d.tempo_1, d.tempo_2, d.tempo_3, d.tempo_4, d.tempo_5];
  const { parcial, media } = calcularParcialEMedia(tempos, d.boi_final);
  return {
    id: d.id,
    numero: d.numero,
    cabeceiroNome: d.cabeceiro_nome,
    hcCabeceiro: d.hc_cabeceiro,
    pezeiroIniciais: iniciais(d.pezeiro_nome),
    pezeiroNome: d.pezeiro_nome,
    hcPez: d.hc_pez,
    hcDupla: d.hc_dupla,
    bois: d.bois,
    tempos,
    parcial,
    boiFinal: d.boi_final,
    media,
    paraGanhar: d.para_ganhar,
  };
}

export default function DuplasResultadosPage() {
  const { provaId, provaNome } = useProva();
  const [duplas, setDuplas] = useState<DuplaResultadoRow[]>([]);
  const [carregando, setCarregando] = useState(true);

  async function carregar() {
    if (!provaId) return;
    setCarregando(true);
    const rows = await buscarDuplas(provaId);
    setDuplas(rows.map(paraLinha));
    setCarregando(false);
  }

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provaId]);

  /**
   * A tabela nos devolve o array inteiro já recalculado a cada edição.
   * Aqui comparamos com o estado anterior pra persistir só o campo que mudou.
   */
  function handleDuplasChange(atualizado: DuplaResultadoRow[]) {
    atualizado.forEach((linha, index) => {
      const anterior = duplas[index];
      if (!anterior) return;

      anterior.tempos.forEach((tempoAntigo, tempoIndex) => {
        if (tempoAntigo !== linha.tempos[tempoIndex]) {
          salvarTempo(linha.id, tempoIndex, linha.tempos[tempoIndex]);
        }
      });

      if (anterior.boiFinal !== linha.boiFinal) {
        salvarBoiFinal(linha.id, linha.boiFinal);
      }
    });

    setDuplas(atualizado);
  }

  async function handleRemoverDupla(id: number) {
    const confirmar = window.confirm("Remover essa dupla? Essa ação não pode ser desfeita.");
    if (!confirmar) return;

    await removerDupla(id);
    setDuplas((prev) => prev.filter((d) => d.id !== id));
  }

  function handleExportarPdf() {
    exportarDuplasPdf(provaNome ?? "Prova", duplas);
  }

  if (!provaId) {
    return (
      <div className="-m-6 min-h-screen bg-slate-50 p-10 lg:-m-10">
        <p className="text-sm text-slate-500">
          Selecione uma prova em "Provas" para ver as duplas e resultados.
        </p>
      </div>
    );
  }

  return (
    <div className="-m-6 min-h-screen bg-slate-50 lg:-m-10">
      <PageHeader
        title="Duplas e Resultados"
        subtitle="Todas as duplas registradas, de todos os cabeceiros"
        action={
          <button
            onClick={handleExportarPdf}
            disabled={duplas.length === 0}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/30 transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={16} />
            Exportar PDF
          </button>
        }
      />

      <div className="flex flex-col gap-5 p-6 lg:flex-row lg:p-10">
        {carregando ? (
          <p className="text-sm text-slate-400">Carregando...</p>
        ) : (
          <DuplasResultadosTable
            duplas={duplas}
            onDuplasChange={handleDuplasChange}
            onRemoverDupla={handleRemoverDupla}
          />
        )}
        <CriarDuplaPanel provaId={provaId} onDuplasCriadas={carregar} />
      </div>
    </div>
  );
}
