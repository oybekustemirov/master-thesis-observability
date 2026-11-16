// Builds the approbation paper (A4, Times New Roman 12, single column) from approbation-paper.md,
// reusing the thesis renderer and bibliography. Run: PAPER=1 node build-thesis.js ../Approbation_Paper_Ustemirov.docx
const fs = require("fs");
const { Document, Packer, Paragraph, AlignmentType, LevelFormat, Footer, TextRun, PageNumber } = require("docx");

module.exports = ({ renderBlocks, R, BIB, cited, apaRef, authorsOf, lastName, FONT, BODY, TBL, MD, OUT }) => {
  const md = MD("approbation-paper.md");
  const title = md.match(/^# (.*)$/m)[1];
  const body = renderBlocks(md.replace(/^# .*\n/, ""), { figWidth: 440 });

  const refs = [...cited].filter((k) => BIB[k]).sort((a, b) => {
    const x = lastName(authorsOf(BIB[a])[0]).toLowerCase(); const y = lastName(authorsOf(BIB[b])[0]).toLowerCase();
    return x < y ? -1 : x > y ? 1 : BIB[a].year - BIB[b].year;
  });
  const center = (runs, after = 120) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after }, children: runs });

  const children = [
    center([R(title, { bold: true, size: 32 })], 240),
    center([R("Oybek Ustemirov", { bold: true })], 40),
    center([R("IT Park University, Tashkent, Uzbekistan", { italics: true })], 40),
    center([R("oybekuktamovich@gmail.com", { size: TBL })], 360),
    ...body,
    new Paragraph({ style: "Heading2", children: [R("References", { bold: true })] }),
    ...refs.map((k) => new Paragraph({ style: "BibEntry", children: apaRef(BIB[k]).map((r) => r) })),
  ];

  const doc = new Document({
    creator: "Oybek Ustemirov",
    title,
    styles: {
      default: { document: { run: { font: FONT, size: BODY } } },
      paragraphStyles: [
        { id: "Body", name: "Body", basedOn: "Normal", run: { font: FONT, size: BODY },
          paragraph: { alignment: AlignmentType.JUSTIFIED, indent: { firstLine: 567 }, spacing: { line: 240, after: 100 } } },
        { id: "ListP", name: "ListP", basedOn: "Normal", run: { font: FONT, size: BODY }, paragraph: { spacing: { line: 240, after: 60 } } },
        { id: "Heading1", name: "Heading 1", basedOn: "Normal", run: { font: FONT, size: BODY, bold: true }, paragraph: { spacing: { before: 200, after: 120 }, keepNext: true } },
        { id: "Heading2", name: "Heading 2", basedOn: "Normal", run: { font: FONT, size: BODY, bold: true }, paragraph: { spacing: { before: 200, after: 120 }, keepNext: true } },
        { id: "Heading3", name: "Heading 3", basedOn: "Normal", run: { font: FONT, size: BODY, bold: true, italics: true }, paragraph: { spacing: { before: 160, after: 80 }, keepNext: true } },
        { id: "TableCaption", name: "TableCaption", basedOn: "Normal", run: { font: FONT, size: TBL }, paragraph: { spacing: { before: 120, after: 60 }, keepNext: true } },
        { id: "FigureCaption", name: "FigureCaption", basedOn: "Normal", run: { font: FONT, size: TBL }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 40, after: 140 } } },
        { id: "BibEntry", name: "BibEntry", basedOn: "Normal", run: { font: FONT, size: TBL }, paragraph: { indent: { left: 567, hanging: 567 }, spacing: { line: 240, after: 80 } } },
      ],
    },
    numbering: { config: [
      { reference: "bul", levels: [0, 1, 2].map((l) => ({ level: l, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 567 + l * 360, hanging: 360 } } } })) },
      { reference: "num", levels: [0, 1, 2].map((l) => ({ level: l, format: LevelFormat.DECIMAL, text: "%" + (l + 1) + ".", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 567 + l * 360, hanging: 360 } } } })) },
    ] },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: TBL })] })] }) },
      children,
    }],
  });
  Packer.toBuffer(doc).then((b) => { fs.writeFileSync(OUT, b); console.log("paper written", OUT, b.length, "bytes; references:", refs.length); });
};
