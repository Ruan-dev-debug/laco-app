import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { DuplaResultadoRow } from "../components/duplas-resultados/duplas-resultados-table";

function fmt(valor: number | null) {
  if (valor === null) return "–";
  return valor.toFixed(3).replace(".", ",");
}

/** Gera e baixa um PDF com a lista de duplas e resultados da prova. */
export function exportarDuplasPdf(provaNome: string, duplas: DuplaResultadoRow[]) {
  const doc = new jsPDF({ orientation: "landscape" });

  doc.setFontSize(14);
  doc.text(`Duplas e Resultados — ${provaNome}`, 14, 15);
  doc.setFontSize(9);
  doc.setTextColor(120);
  doc.text(`Gerado em ${new Date().toLocaleDateString("pt-BR")}`, 14, 21);
  doc.setTextColor(0);

  const linhas = duplas.map((d) => [
    String(d.numero).padStart(2, "0"),
    d.cabeceiroNome,
    d.hcCabeceiro.toFixed(1).replace(".", ","),
    d.pezeiroNome,
    d.hcPez.toFixed(1).replace(".", ","),
    d.hcDupla.toFixed(1).replace(".", ","),
    String(d.bois),
    fmt(d.tempos[0]),
    fmt(d.tempos[1]),
    fmt(d.tempos[2]),
    fmt(d.tempos[3]),
    fmt(d.tempos[4]),
    fmt(d.parcial),
    fmt(d.boiFinal),
    fmt(d.media),
    fmt(d.paraGanhar),
  ]);

  autoTable(doc, {
    startY: 26,
    head: [
      [
        "#",
        "Cabeceiro",
        "HC Cab.",
        "Pezeiro",
        "HC Pez.",
        "HC Dupla",
        "Bois",
        "1º",
        "2º",
        "3º",
        "4º",
        "5º",
        "Parcial",
        "Boi Final",
        "Média",
        "Para Ganhar",
      ],
    ],
    body: linhas,
    styles: { fontSize: 7.5, cellPadding: 1.8 },
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  const nomeArquivo = `duplas-${provaNome.trim().replace(/\s+/g, "-").toLowerCase()}.pdf`;
  doc.save(nomeArquivo);
}
