import type { LessonPlan } from "@/lib/models";

type ExportOptions = { discipline: string; teacher: string; student: boolean };
// Standard PDF fonts with WinAnsi encoding support Portuguese and Western European text.
// Hex strings keep user content separate from PDF syntax and ensure ASCII byte offsets.
const cp1252 = "€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ";
function hex(text: string) {
  return Array.from(text.normalize("NFC"), (c) => {
    const n = c.codePointAt(0)!;
    const ext = cp1252.indexOf(c);
    return ((n >= 32 && n <= 126) || (n >= 160 && n <= 255) ? n : ext >= 0 ? 128 + ext : 63)
      .toString(16)
      .padStart(2, "0");
  }).join("");
}
function wrap(text: string, width = 78) {
  const lines: string[] = [];
  for (const paragraph of text.replace(/\r\n?/g, "\n").split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/)) {
      if (line && line.length + word.length + 1 > width) {
        lines.push(line);
        line = "";
      }
      if (word.length > width) {
        if (line) {
          lines.push(line);
          line = "";
        }
        for (let i = 0; i < word.length; i += width) {
          const part = word.slice(i, i + width);
          if (part.length === width) lines.push(part);
          else line = part;
        }
      } else line += (line ? " " : "") + word;
    }
    lines.push(line);
  }
  return lines;
}
export function makeLessonPlanPdf(plan: LessonPlan, options: ExportOptions) {
  const pages: string[] = [];
  let commands = "",
    y = 0;
  const text = (
    value: string,
    size: number,
    x: number,
    pos: number,
    bold = false,
    color = "0.15 0.12 0.17",
  ) => {
    commands += `BT /${bold ? "F2" : "F1"} ${size} Tf ${color} rg 1 0 0 1 ${x} ${pos} Tm <${hex(value)}> Tj ET\n`;
  };
  const start = () => {
    if (commands) pages.push(commands);
    commands = "0.75 0.59 0.26 RG 0.7 w 50 783 m 545 783 l S\n";
    text("AURORA RP  |  ACADEMIA MAGICA", 12, 50, 804, true, "0.36 0.20 0.35");
    text(options.student ? "MATERIAL DE AULA" : "PLANEJAMENTO DOCENTE - PRIVADO", 9, 50, 768, true);
    y = 744;
  };
  const line = (value: string, size = 10, bold = false) => {
    if (y < 64) start();
    text(value, size, 50, y, bold);
    y -= size + 5;
  };
  const block = (label: string, value: string) => {
    if (!value.trim()) return;
    if (y < 100) start();
    y -= 8;
    line(label, 11, true);
    for (const l of wrap(value)) line(l);
  };
  start();
  for (const l of wrap(plan.title, 43)) line(l, 18, true);
  block("Disciplina", options.discipline);
  block("Professor", options.teacher);
  block("Objetivos", plan.objectives);
  block("Conteúdo e roteiro", plan.content);
  block("Materiais", plan.materials);
  if (!options.student) block("Anotações privadas", plan.notes);
  pages.push(commands);
  const objs: string[] = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>",
  ];
  const ids: number[] = [];
  pages.forEach((content, i) => {
    const pageId = objs.length + 1,
      streamId = pageId + 1;
    ids.push(pageId);
    const footer = `BT /F1 9 Tf 0.36 0.20 0.35 rg 1 0 0 1 50 38 Tm <${hex(`Aurora RP  |  ${i + 1}/${pages.length}`)}> Tj ET\n`;
    const stream = content + footer;
    objs.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${streamId} 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}endstream`,
    );
  });
  objs[1] = `<< /Type /Pages /Count ${ids.length} /Kids [${ids.map((id) => `${id} 0 R`).join(" ")}] >>`;
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objs.forEach((obj, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets
    .slice(1)
    .map((x) => `${String(x).padStart(10, "0")} 00000 n \n`)
    .join("")}trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return pdf;
}
export function downloadLessonPlan(plan: LessonPlan, options: ExportOptions) {
  const blob = new Blob([makeLessonPlanPdf(plan, options)], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${options.student ? "material" : "planejamento"}-${
    plan.title
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 90) || "aula"
  }.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
