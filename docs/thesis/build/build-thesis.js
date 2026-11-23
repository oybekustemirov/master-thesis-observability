// Builds the thesis .docx from the Markdown chapters (Polozhenie formatting: TNR 14, A4, margins 30/20/20/20 mm,
// justified, first-line indent 1.25 cm, line 1.15, 6 pt after; headings H1 caps bold, H2 bold, H3 bold italic; APA 7).
const fs = require("fs");
const path = require("path");
const { marked } = require("marked");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType, AlignmentType,
  HeadingLevel, BorderStyle, LevelFormat, PageBreak, TableOfContents, StyleLevel, Footer, PageNumber,
  ImageRun, NumberFormat, SectionType, VerticalAlign, TableLayoutType,
} = require("docx");

const ROOT = path.join(__dirname, "..", "..", "..");
const DOCS = path.join(ROOT, "docs");
const TH = path.join(DOCS, "thesis");
const OUT = process.argv[2] || path.join(TH, "Master_Thesis_Ustemirov_draft_v1.docx");
const FONT = "Times New Roman";
const BODY = process.env.PAPER ? 24 : 28; // 14 pt thesis, 12 pt paper
const TBL = process.env.PAPER ? 20 : 24; // 12 pt thesis, 10 pt paper
const CONTENT_W = 11906 - 1701 - 1134; // A4 minus 30 mm left, 20 mm right = 9071 DXA
const MD = (f) => fs.readFileSync(path.join(TH, f), "utf8").replace(/PAGES_TOTAL/g, process.env.PAGES_TOTAL || "[pages]");
const readDocs = (f) => fs.readFileSync(path.join(DOCS, f), "utf8");

// ------------------------------------------------------------------ bibliography (APA 7) ----------------------------
const BIB = {};
(function parseBib() {
  const s = fs.readFileSync(path.join(DOCS, "references.bib"), "utf8");
  for (const e of s.split(/\n(?=@)/)) {
    const k = e.match(/^@(\w+)\{([^,]+),/);
    if (!k) continue;
    const f = (n) => {
      const m = e.match(new RegExp("\\b" + n + "\\s*=\\s*[{\"]([\\s\\S]*?)[}\"],?\\s*\\n"));
      return m ? m[1].replace(/\\c\{c\}/g, "\u00e7").replace(/\\~a/g, "\u00e3").replace(/[{}]/g, "").replace(/\s+/g, " ").replace(/&apos;/g, "'").replace(/&amp;/g, "&").trim() : "";
    };
    BIB[k[2]] = {
      key: k[2], type: k[1], corporate: /author\s*=\s*\{\{/.test(e), edition: f("edition"), author: f("author"), title: f("title"), journal: f("journal"), booktitle: f("booktitle"),
      year: f("year"), eprint: f("eprint"), volume: f("volume"), number: f("number"), pages: f("pages"), doi: f("doi"), url: f("url"), publisher: f("publisher"),
    };
  }
})();
const cited = new Set();
const authorsOf = (e) => e.corporate ? [e.author] : e.author.split(/\s+and\s+/).map((a) => a.trim()).filter(Boolean);
const CORP = new Set(Object.values(BIB).filter((e) => e.corporate).map((e) => e.author));
const lastName = (a) => (CORP.has(a) ? a : a.includes(",") ? a.split(",")[0] : a.split(/\s+/).slice(-1)[0]);
function citeText(keys) {
  return "(" + keys.map((key) => {
    const e = BIB[key]; if (!e) return "?" + key;
    cited.add(key);
    const A = authorsOf(e).map(lastName);
    const who = A.length === 1 ? A[0] : A.length === 2 ? A[0] + " & " + A[1] : A[0] + " et al.";
    return who + ", " + e.year;
  }).join("; ") + ")";
}
function initials(a) {
  if (CORP.has(a)) return a;
  if (a.includes(",")) { const [l, f] = a.split(","); return l.trim() + ", " + f.trim().split(/\s+/).map((x) => x[0] + ".").join(" "); }
  const p = a.split(/\s+/); const l = p.pop();
  return l + ", " + p.map((x) => (x.endsWith(".") ? x : x[0] + ".")).join(" ");
}
function apaRef(e) {
  const A = authorsOf(e).map(initials);
  const au = A.length === 1 ? A[0] : A.slice(0, -1).join(", ") + ", & " + A[A.length - 1];
  const title = e.title.replace(/\.$/, "");
  if (e.type === "book") {
    const runs = [R(`${au} (${e.year}). `), R(title, { italics: true })];
    if (e.edition) runs.push(R(` (${e.edition} ed.)`));
    runs.push(R(". " + (e.publisher && e.publisher !== au ? e.publisher + "." : "")));
    if (e.doi) runs.push(R(" https://doi.org/" + e.doi)); else if (e.url) runs.push(R(" " + e.url));
    return runs;
  }
  const runs = [R(`${au} (${e.year}). ${title}. `)];
  if (e.type === "article") {
    runs.push(R(e.journal, { italics: true }));
    if (e.volume) runs.push(R(", "), R(e.volume, { italics: true }));
    if (e.number) runs.push(R(`(${e.number})`));
    if (e.pages) runs.push(R(", " + e.pages.replace(/--/g, "\u2013")));
    runs.push(R("."));
  } else if (e.type === "misc") {
    runs.push(R("arXiv preprint arXiv:" + e.eprint + "."));
  } else {
    runs.push(R("In "), R(e.booktitle, { italics: true }));
    if (e.pages) runs.push(R(" (pp. " + e.pages.replace(/--/g, "\u2013") + ")"));
    runs.push(R(e.publisher ? ". " + e.publisher + "." : "."));
  }
  if (e.doi) runs.push(R(" https://doi.org/" + e.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//, "")));
  else if (e.url) runs.push(R(" " + e.url));
  return runs;
}

// ------------------------------------------------------------------ inline rendering ---------------------------------
function R(text, o = {}) { return new TextRun({ text, font: FONT, size: o.size || BODY, ...o }); }
const FLAG = /(\[(?:CONFIRM|VERIFY|ADD|CITE|OPTIONAL|FIGURE|FILL|SIGN|CHOOSE)[^\]]*\]|\[_{3,}\]|\[tanlang\]|\[dastur[^\]]*\]|\[choose\])/g;
function textRuns(text, o) {
  text = text.replace(/\[(@[^\]]+)\]/g, (_, ks) => citeText(ks.split(";").map((x) => x.trim().replace(/^@/, "").replace(/\s.*$/, ""))));
  const out = [];
  for (const part of text.split(FLAG)) {
    if (!part) continue;
    if (FLAG.test(part)) { FLAG.lastIndex = 0; out.push(R(part, { ...o, highlight: "yellow" })); } else out.push(R(part, o));
    FLAG.lastIndex = 0;
  }
  return out;
}
function inline(tokens, o = {}) {
  const out = [];
  for (const t of tokens || []) {
    if (t.type === "strong") out.push(...inline(t.tokens, { ...o, bold: true }));
    else if (t.type === "em") out.push(...inline(t.tokens, { ...o, italics: true }));
    else if (t.type === "codespan") out.push(R(unesc(t.text), { ...o, font: "Courier New", size: (o.size || BODY) - 4 }));
    else if (t.type === "link") out.push(...inline(t.tokens, o));
    else if (t.type === "br") out.push(new TextRun({ break: 1 }));
    else if (t.type === "text" && t.tokens) out.push(...inline(t.tokens, o));
    else if (t.type === "text" || t.type === "escape") out.push(...textRuns(unesc(t.text), o));
    else if (t.type === "html") continue;
    else if (t.raw) out.push(...textRuns(t.raw, o));
  }
  return out;
}
const unesc = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

// ------------------------------------------------------------------ block rendering ----------------------------------
let listInstance = 100;
const FIGS = [
  { match: /^\[FIGURE 2\.1/, file: "fig-2-1-transaction-boundary.png", w: 600, h: 330, cap: "Figure 2.1. Where each mechanism acts relative to the business transaction boundary", replace: true },
  { match: /^\[FIGURE 2\.2/, file: "fig-2-2-topology.png", w: 600, h: 330, cap: "Figure 2.2. Topology of the experimental system", replace: true },
  { match: /^The ordering follows from where each mechanism/, file: "fig-3-1-latency.png", w: 520, h: 273, cap: "Figure 3.1. End-to-end latency by mechanism (log scale)" },
  { match: /^With five repetitions per group the smallest/, file: "fig-3-2-redo.png", w: 440, h: 244, cap: "Figure 3.2. Redo amplification against the control mode" },
  { match: /^Two fifths of the test payment requests failed/, file: "fig-3-3-faults.png", w: 560, h: 224, cap: "Figure 3.3. Loss when a writer bypasses the application (F11) and failures when the capture path is broken (F8)" },
  { match: /^The fitted slope is 13\.01/, file: "fig-3-4-c2.png", w: 440, h: 257, cap: "Figure 3.4. Mining cost against discarded redo (experiment C2a)" },
  { match: /^In the model, 1\.9 % of the elapsed time/, file: "fig-4-1-holders.png", w: 520, h: 234, cap: "Figure 4.1. Share of elapsed calendar time by holder (synthetic model)" },
  { match: /^Staff worked 5\.3 hours of 432\.8/, file: "fig-4-2-traced-case.png", w: 580, h: 213, cap: "Figure 4.2. Application APP-20260910-0001655 along the calendar (synthetic model)" },
];
const figPara = (f) => [
  new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 60 },
    children: [new ImageRun({ type: "png", data: fs.readFileSync(path.join(TH, "figures", f.file)), transformation: { width: f.w, height: f.h },
      altText: { title: f.cap, description: f.cap, name: f.file } })] }),
  new Paragraph({ style: "FigureCaption", children: [R(f.cap, { size: TBL })] }),
];

function bodyP(tokens, extra = {}) {
  return new Paragraph({ style: "Body", ...extra, children: inline(tokens) });
}
function codeBlock(text) {
  return text.split("\n").map((ln) => new Paragraph({ spacing: { after: 0, line: 240 }, indent: { left: 360 }, alignment: AlignmentType.LEFT,
    shading: { type: ShadingType.CLEAR, fill: "F2F2F2", color: "auto" },
    children: [new TextRun({ text: ln === "" ? " " : ln, font: "Courier New", size: 18 })] }));
}
const border = { style: BorderStyle.SINGLE, size: 4, color: "808080" };
const borders = { top: border, bottom: border, left: border, right: border };
function mdTable(t) {
  const n = t.header.length;
  const plain = (c) => (c.tokens || []).map((x) => x.raw || x.text || "").join("");
  const lens = t.header.map((h, i) => Math.max(8, Math.min(40, Math.max(plain(h).length, ...t.rows.map((r) => plain(r[i]).length)))));
  const sum = lens.reduce((a, b) => a + b, 0);
  let w = lens.map((l) => Math.floor((l / sum) * CONTENT_W));
  w[n - 1] += CONTENT_W - w.reduce((a, b) => a + b, 0);
  const cell = (c, i, head) => new TableCell({
    width: { size: w[i], type: WidthType.DXA }, borders, margins: { top: 50, bottom: 50, left: 80, right: 80 },
    shading: head ? { fill: "D9E2EC", type: ShadingType.CLEAR, color: "auto" } : undefined, verticalAlign: VerticalAlign.TOP,
    children: [new Paragraph({ alignment: t.align && t.align[i] === "right" ? AlignmentType.RIGHT : AlignmentType.LEFT, spacing: { after: 0, line: 240 },
      children: inline(c.tokens, { size: TBL, bold: head }) })],
  });
  return new Table({ width: { size: CONTENT_W, type: WidthType.DXA }, columnWidths: w, layout: TableLayoutType.FIXED,
    rows: [new TableRow({ tableHeader: true, cantSplit: true, children: t.header.map((c, i) => cell(c, i, true)) }),
      ...t.rows.map((r) => new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, i, false)) }))] });
}
function listBlock(list, level = 0, inst = null) {
  const out = []; const instance = list.ordered ? (inst ?? ++listInstance) : 0;
  for (const item of list.items) {
    const kids = item.tokens || [];
    const txt = kids.filter((k) => k.type === "text" || k.type === "paragraph");
    out.push(new Paragraph({ style: "ListP", numbering: { reference: list.ordered ? "num" : "bul", level, instance },
      children: txt.flatMap((k) => inline(k.tokens || [{ type: "text", text: k.text }])) }));
    for (const k of kids) if (k.type === "list") out.push(...listBlock(k, Math.min(level + 1, 2)));
  }
  return out;
}

function renderBlocks(md, opt = {}) {
  const toks = marked.lexer(md);
  const out = [];
  for (let idx = 0; idx < toks.length; idx++) {
    const t = toks[idx];
    if (t.type === "space" || t.type === "hr") continue;
    if (t.type === "heading") {
      const lvl = Math.max(1, Math.min(3, t.depth + (opt.demote || 0)));
      let text = unesc(t.text).replace(/`/g, "");
      if (opt.renumber) text = opt.renumber(text, t.depth);
      if (text === null) { opt.skipUntilHeading = true; continue; }
      opt.skipUntilHeading = false;
      const style = ["Heading1", "Heading2", "Heading3"][lvl - 1];
      out.push(new Paragraph({ style, children: [R(lvl === 1 ? text.toUpperCase() : text, { bold: true, italics: lvl === 3, size: BODY })] }));
      continue;
    }
    if (opt.skipUntilHeading) continue;
    if (t.type === "blockquote") {
      const raw = t.raw;
      if (/Draft v\d|Qoralama v\d/.test(raw)) continue;
      out.push(new Paragraph({ style: "Body", indent: { left: 567, firstLine: 0 }, children: inline(t.tokens.flatMap((k) => k.tokens || []), { italics: true, size: 26 }) }));
      continue;
    }
    if (t.type === "paragraph") {
      const txt = t.text.trim();
      const fig = FIGS.find((f) => f.match.test(txt));
      if (fig && fig.replace) { out.push(...figPara(fig)); continue; }
      if (t.tokens.length === 1 && t.tokens[0].type === "image") {
        const im = t.tokens[0]; const buf = fs.readFileSync(path.join(TH, "figures", im.href));
        const w0 = buf.readUInt32BE(16), h0 = buf.readUInt32BE(20); const w = opt.figWidth || 520;
        out.push(...figPara({ file: im.href, w, h: Math.round((w * h0) / w0), cap: unesc(im.text) }));
        continue;
      }
      if (/^Table \d+(\.\d+)?\.\s/.test(txt)) { out.push(new Paragraph({ style: "TableCaption", keepNext: true, children: inline(t.tokens, { size: TBL, bold: false }) })); continue; }
      if (/^`?\s*queue time =/.test(txt)) { out.push(...codeBlock(txt)); continue; }
      out.push(bodyP(t.tokens));
      if (fig) out.push(...figPara(fig));
      continue;
    }
    if (t.type === "list") { out.push(...listBlock(t)); continue; }
    if (t.type === "table") { out.push(mdTable(t)); out.push(new Paragraph({ spacing: { after: 120 }, children: [] })); continue; }
    if (t.type === "code") { out.push(...codeBlock(t.text.replace(/\t/g, "  "))); out.push(new Paragraph({ spacing: { after: 120 }, children: [] })); continue; }
  }
  return out;
}

if (process.env.PAPER) {
  require("./build-paper.js")({ renderBlocks, R, BIB, cited, apaRef, authorsOf, lastName, textRuns, FONT, BODY, TBL, MD, OUT });
  return;
}
// ------------------------------------------------------------------ assembling ---------------------------------------
const H1 = (text) => new Paragraph({ style: "Heading1", children: [R(text.toUpperCase(), { bold: true })] });
const H1np = (text) => new Paragraph({ style: "Heading1", children: [R(text.toUpperCase(), { bold: true })] });
const center = (text, o = {}) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: o.after ?? 200 }, children: [R(text, { bold: o.bold, size: o.size || BODY })] });

// Student and program details (as in the submitted first version, 2026-11-23)
function detailsTable(head, rows) {
  const w = [5900, 3171];
  const cell = (t, i) => new TableCell({ width: { size: w[i], type: WidthType.DXA }, borders, verticalAlign: VerticalAlign.CENTER,
    margins: { top: 50, bottom: 50, left: 80, right: 80 },
    children: [new Paragraph({ alignment: AlignmentType.LEFT, spacing: { before: 0, after: 0, line: 240 }, children: [R(t)] })] });
  return [new Paragraph({ keepNext: true, spacing: { before: 0, after: 120 }, children: [R(head)] }),
    new Table({ width: { size: CONTENT_W, type: WidthType.DXA }, columnWidths: w, layout: TableLayoutType.FIXED,
      rows: rows.map((r) => new TableRow({ cantSplit: true, children: r.map(cell) })) }),
    new Paragraph({ spacing: { after: 240 }, children: [] })];
}
// Title page + task sheet
const titlePage = [
  center("", { after: 1400 }),
  center("EVENT-BASED OBSERVABILITY OF TRANSACTION PROCESSING IN BANK OPERATIONS", { bold: true, size: 32, after: 600 }),
  center("by", { after: 200 }),
  center("OYBEK USTEMIROV", { bold: true, size: 30, after: 1000 }),
  center("A thesis submitted in partial fulfilment of", { after: 60 }),
  center("the requirements for the degree of", { after: 300 }),
  center("MASTER OF SCIENCE", { bold: true, after: 60 }),
  center("in", { after: 60 }),
  center("SOFTWARE ENGINEERING", { bold: true, after: 1600 }),
  center("IT PARK UNIVERSITY", { bold: true, after: 60 }),
  center("November 2026", { after: 0 }),
  new Paragraph({ children: [new PageBreak()] }),
  ...detailsTable("STUDENT DETAILS:", [["Student name", "Ustemirov, Oybek"], ["Enrolment year", "2025"], ["Planned year of graduation", "2026"]]),
  ...detailsTable("PROGRAM DETAILS:", [["Program code and title", "70610401\u2014Software engineering"], ["Field of education", "Software engineering"],
    ["Specialization", "Solution Architecture"], ["Program type", "University major (UP)"], ["Qualification level", "Master\u2019s (II)"],
    ["Form of studies", "Distance education"], ["Program duration", "1.5 years"]]),
  center("TASK FOR THE MASTER\u2019S QUALIFICATION WORK", { bold: true, after: 400 }),
  new Paragraph({ style: "Body", children: [R("[FILL: task sheet on the university template (Appendix 2 of the regulation); issued and signed by the university. Insert here before submission.]", { highlight: "yellow" })] }),
];

// Abstract / summary EN
function summaryParts(file, headingText) {
  const md = MD(file);
  const [main, stmt] = md.split(/\n---\n/);
  const heads = renderBlocks(main.replace(/^# .*\n/, ""), {});
  return { heads, stmt: stmt ? renderBlocks(stmt, {}) : [], title: headingText };
}
const sumEn = summaryParts("00-summary-en.md", "ABSTRACT");
const sumUz = summaryParts("00-summary-uz.md", "QISQA MAZMUN (REFERAT)");

const front = [
  H1("Abstract"), ...sumEn.heads,
  new Paragraph({ children: [new PageBreak()] }),
  ...sumEn.stmt,
  new Paragraph({ children: [new PageBreak()] }),
  new Paragraph({ style: "NoTocTitle", alignment: AlignmentType.CENTER, children: [R("TABLE OF CONTENTS", { bold: true })] }),
  new TableOfContents("Table of Contents", { hyperlink: true, headingStyleRange: "1-3" }),
  H1("Acknowledgments"),
  ...MD("00-acknowledgments.md").split(/\n\s*\n/).filter((t) => t.trim() && !t.startsWith("#") && !t.startsWith(">"))
    .map((t) => new Paragraph({ style: "Body", children: textRuns(t.replace(/\s*\n\s*/g, " ").trim(), {}) })),
  H1("List of abbreviations"),
];
// abbreviations table from md
{
  const toks = marked.lexer(MD("00-abbreviations.md")).filter((t) => t.type === "table");
  if (toks.length) front.push(mdTable(toks[0]));
}
front.push(
  H1("List of figures"),
  new TableOfContents("List of Figures", { hyperlink: true, stylesWithLevels: [new StyleLevel("FigureCaption", 1)] }),
  H1("List of tables"),
  new TableOfContents("List of Tables", { hyperlink: true, stylesWithLevels: [new StyleLevel("TableCaption", 1)] }),
);

// Main part
const mainFiles = ["01-introduction.md", "02-literature-review.md", "03-methodology-architecture.md", "04-experimental-results.md", "05-credit-process.md", "06-conclusions.md"];
const main = [];
for (const f of mainFiles) main.push(...renderBlocks(MD(f), {}));

// Bibliography
const bibKeys = [...cited].filter((k) => BIB[k]).sort((a, b) => {
  const x = lastName(authorsOf(BIB[a])[0]).toLowerCase(); const y = lastName(authorsOf(BIB[b])[0]).toLowerCase();
  return x < y ? -1 : x > y ? 1 : BIB[a].year - BIB[b].year;
});
const bibliography = [H1("Bibliography"),
  ...bibKeys.map((k) => new Paragraph({ style: "BibEntry", children: apaRef(BIB[k]) }))];

// Annexes
const annexA = (() => {
  const md = readDocs("empirical_comparison_results.md");
  const i = md.indexOf("## 6. Appendix");
  let body = md.slice(i);
  body = body.replace(/^## 6\. Appendix[^\n]*\n/, "");
  const ren = (t, d) => t.replace(/^6\.(\d)/, "A.$1");
  body = body.replace(/^Requested detail: /m, "").replace(/§1's numbers/g, "the numbers of Chapter 3").replace(/ \(the run that produced §1\)/g, "").replace(/§2\.2/g, "Section 3.4");
  const blocks = renderBlocks(body.replace(/§6\.(\d)/g, "\u00a7A.$1").replace(/Section 6\.(\d)/g, "Section A.$1"), { demote: 0, renumber: ren });
  // sections were ### (depth 3) -> make them level 2
  return blocks;
})();
const annexB = (() => {
  let md = readDocs("code-tour.md");
  md = md.replace(/^# Code Tour[^\n]*\n/, "").replace(/\n## Suggested 20-minute order[\s\S]*$/, "\n");
  md = md.replace(/^A guided walk[\s\S]*?\n---\n/, "");
  let n = 0;
  return renderBlocks(md, { demote: 1, renumber: (t) => `B.${++n}. ` + t.replace(/^\d+\.\s*/, "") });
})();
const H2 = (t) => new Paragraph({ style: "Heading2", children: [R(t, { bold: true })] });
const annexC = [new Paragraph({ style: "Heading2", pageBreakBefore: true, children: [R("Annex C: Summary in Uzbek (Qisqa mazmun)", { bold: true })] }),
  ...sumUz.heads, new Paragraph({ children: [new PageBreak()] }), ...sumUz.stmt];

const annexes = [
  H1("Annexes"),
  H2("Annex A: Experimental setup and configuration"), ...annexA,
  new Paragraph({ style: "Heading2", pageBreakBefore: true, children: [R("Annex B: Software description \u2014 what each file implements", { bold: true })] }), ...annexB,
  ...annexC,
];
function fixAnnexLevels(b) { return b; }

// ------------------------------------------------------------------ document -----------------------------------------
const footer = new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: TBL })] })] });
const pageProps = (fmt, start) => ({ page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1701, right: 1134 },
  pageNumbers: { start, formatType: fmt } } });
const doc = new Document({
  creator: "Oybek Ustemirov",
  title: "Event-Based Observability of Transaction Processing in Bank Operations",
  features: { updateFields: true },
  styles: {
    default: { document: { run: { font: FONT, size: BODY } } },
    paragraphStyles: [
      { id: "Body", name: "Body", basedOn: "Normal", quickFormat: true, run: { font: FONT, size: BODY },
        paragraph: { alignment: AlignmentType.JUSTIFIED, indent: { firstLine: 709 }, spacing: { line: 276, before: 0, after: 120 } } },
      { id: "ListP", name: "ListP", basedOn: "Normal", run: { font: FONT, size: BODY }, paragraph: { alignment: AlignmentType.JUSTIFIED, spacing: { line: 276, after: 60 } } },
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Body", quickFormat: true, run: { font: FONT, size: BODY, bold: true, allCaps: true },
        paragraph: { alignment: AlignmentType.JUSTIFIED, spacing: { line: 276, before: 240, after: 240 }, keepNext: true, pageBreakBefore: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Body", quickFormat: true, run: { font: FONT, size: BODY, bold: true },
        paragraph: { alignment: AlignmentType.JUSTIFIED, spacing: { line: 276, before: 240, after: 240 }, keepNext: true, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Body", quickFormat: true, run: { font: FONT, size: BODY, bold: true, italics: true },
        paragraph: { alignment: AlignmentType.JUSTIFIED, spacing: { line: 276, before: 240, after: 240 }, keepNext: true, outlineLevel: 2 } },
      { id: "NoTocTitle", name: "NoTocTitle", basedOn: "Normal", run: { font: FONT, size: BODY, bold: true }, paragraph: { spacing: { before: 240, after: 240 }, keepNext: true } },
      { id: "TableCaption", name: "TableCaption", basedOn: "Normal", run: { font: FONT, size: TBL }, paragraph: { alignment: AlignmentType.LEFT, spacing: { before: 120, after: 60 }, keepNext: true } },
      { id: "FigureCaption", name: "FigureCaption", basedOn: "Normal", run: { font: FONT, size: TBL }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 60, after: 160 } } },
      { id: "BibEntry", name: "BibEntry", basedOn: "Normal", run: { font: FONT, size: BODY }, paragraph: { alignment: AlignmentType.LEFT, indent: { left: 709, hanging: 709 }, spacing: { line: 276, after: 120 } } },
    ],
  },
  numbering: { config: [
    { reference: "bul", levels: [0, 1, 2].map((l) => ({ level: l, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 709 + l * 360, hanging: 360 } } } })) },
    { reference: "num", levels: [0, 1, 2].map((l) => ({ level: l, format: l === 1 ? LevelFormat.DECIMAL : LevelFormat.DECIMAL, text: l === 1 ? "%2)" : "%" + (l + 1) + ".", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 709 + l * 360, hanging: 360 } } } })) },
  ] },
  sections: [
    { properties: { ...pageProps(NumberFormat.DECIMAL, 1), titlePage: true }, children: titlePage },
    { properties: { ...pageProps(NumberFormat.LOWER_ROMAN, 1), type: SectionType.NEXT_PAGE }, footers: { default: footer }, children: front },
    { properties: { ...pageProps(NumberFormat.DECIMAL, 1), type: SectionType.NEXT_PAGE }, footers: { default: footer }, children: [...main, ...bibliography, ...annexes] },
  ],
});

Packer.toBuffer(doc).then((b) => {
  fs.writeFileSync(OUT, b);
  const missing = [...cited].filter((k) => !BIB[k]);
  console.log("written", OUT, b.length, "bytes; cited:", [...cited].length, "missing:", missing.join(",") || "-");
});
