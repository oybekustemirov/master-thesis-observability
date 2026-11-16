const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType,
  AlignmentType, HeadingLevel, BorderStyle, LevelFormat, PageBreak, TableOfContents,
  Footer, PageNumber, VerticalAlign,
} = require("docx");

const W = 9638; // A4 content width, 1" margins ~ (11906-2*1134)
const FONT = "Arial";
const BLANK = "[________]";

const t = (text, o = {}) => new TextRun({ text, font: FONT, size: 22, ...o });
const p = (text, o = {}) =>
  new Paragraph({ spacing: { after: 120, line: 276 }, ...o.para,
    children: Array.isArray(text) ? text : [t(text, o.run)] });
const bullet = (text) =>
  new Paragraph({ numbering: { reference: "b", level: 0 }, spacing: { after: 60 },
    children: Array.isArray(text) ? text : [t(text)] });
const h1 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text, font: FONT })] });
const h2 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text, font: FONT })] });
const h3 = (text) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun({ text, font: FONT })] });

const border = { style: BorderStyle.SINGLE, size: 4, color: "999999" };
const borders = { top: border, bottom: border, left: border, right: border };
const cell = (content, width, o = {}) =>
  new TableCell({
    width: { size: width, type: WidthType.DXA }, borders,
    margins: { top: 70, bottom: 70, left: 110, right: 110 },
    verticalAlign: VerticalAlign.TOP,
    shading: o.fill ? { fill: o.fill, type: ShadingType.CLEAR, color: "auto" } : undefined,
    columnSpan: o.span,
    children: (Array.isArray(content) ? content : [content]).map((c) =>
      typeof c === "string"
        ? new Paragraph({ spacing: { after: 40 }, children: [t(c, { size: 20, bold: o.bold })] })
        : c),
  });
const table = (widths, rows) =>
  new Table({ width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: widths, rows });

// ---------------------------------------------------------------- cover
const center = (text, o = {}) =>
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: o.after ?? 200 },
    children: [t(text, { size: o.size ?? 28, bold: o.bold })] });
const cover = [
  center("", { after: 1800 }),
  center("Event-Based Observability of Transaction Processing in Bank Operations", { size: 36, bold: true, after: 400 }),
  center("by", { after: 200 }),
  center("Oybek Ustemirov", { size: 32, bold: true, after: 800 }),
  center("A report submitted in partial fulfilment of", { size: 24, after: 60 }),
  center("the requirements for the degree of", { size: 24, after: 300 }),
  center("MASTER OF SCIENCE IN SOFTWARE ENGINEERING (Solution Architecture)", { size: 28, bold: true, after: 2400 }),
  center("October 2026", { size: 26 }),
  new Paragraph({ children: [new PageBreak()] }),
];

// ---------------------------------------------------------------- details
const L = 3000, R = W - L;
const row = (a, b, fill) =>
  new TableRow({ children: [cell(a, L, { bold: true, fill: "EEF1F5" }), cell(b, R)] });
const head = (txt) =>
  new TableRow({ children: [cell(txt, W, { bold: true, fill: "D9E2EC", span: 2 })] });
const details = [
  table([L, R], [
    head("STUDENT DETAILS"),
    row("Student name", "Oybek Ustemirov"),
    row("Student ID", "2025-1998"),
    row("Year of study", "2025 \u2013 2026"),
    row("Current cohort", "SE-2025-2026"),
    row("Enrolment year", "2025"),
    head("INTERNSHIP DETAILS"),
    row("Internship provider", "EPAM"),
    row("Position", "Solution Architect / Researcher, Event-based observability for bank transaction processing"),
    row("Mentor", "Izzet Mustafayev"),
    row("Scientific advisor", "Viacheslav Kolbasin"),
    row("Coordinator", "Aleksandr Chivanov"),
    row("Internship dates", "September 2 \u2013 October 23, 2026"),
    row("Project type", "Individual research project"),
    row("Project team members", "Carried out individually"),
    row("Submission date", "23.10.2026"),
    head("PROGRAM DETAILS"),
    row("Program code and title", "70610401 \u2014 Software engineering"),
    row("Field of education", "Software engineering"),
    row("Degree", "Master of science in Software Engineering"),
    row("Specialization", "Solution Architecture"),
    row("Program type", "University major (UP)"),
    row("Qualification level", "Master\u2019s (II)"),
    row("Form of studies", "Distance education"),
    row("Program duration", "1.5 years"),
  ]),
  new Paragraph({ children: [new PageBreak()] }),
];

// ---------------------------------------------------------------- toc
const toc = [
  new Paragraph({ spacing: { after: 240 }, children: [t("TABLE OF CONTENTS", { bold: true, size: 26 })] }),
  new TableOfContents("Table of contents", { hyperlink: true, headingStyleRange: "1-3" }),
  new Paragraph({ children: [new PageBreak()] }),
];

// ---------------------------------------------------------------- 1 scope
const scope = [
  h1("1. SCOPE OF INTERNSHIP"),
  p("The internship project addresses one question: how can a bank turn every state change of a business transaction in an Oracle database into a reliable event, and what can the resulting event log tell the bank about where time is lost in a business process such as a credit application."),
  p("The work has two connected parts:"),
  bullet([t("Part A — capture mechanisms. ", { bold: true }), t("Four ways to capture a state change as an event were implemented and compared under identical conditions: an internal PL/SQL trigger with Oracle Advanced Queuing (AQ), an application-level transactional outbox, log-based change data capture (CDC) with Debezium, and a hybrid of the outbox with Debezium relay. The comparison covers latency, database cost, event loss under injected faults, availability coupling and implementation effort.")]),
  bullet([t("Part B — credit-process observability. ", { bold: true }), t("A modelled credit-application process (synthetic data) was instrumented with stage events, so that queue time, staff working time and external waiting can be separated and shown in a web dashboard for managers.")]),
  p("The two parts are linked: every duration in Part B is the difference between two event timestamps. If a capture mechanism loses one event, a case appears to skip a stage and the previous stage’s duration is silently inflated. Part A therefore determines which mechanism can be trusted before Part B relies on it."),
  p([t("Out of scope: ", { bold: true }), t("real bank data (not permitted for information-security reasons); consumption and downstream stream processing of events; a throughput-ceiling test; a before/after test of any business-process improvement; a separate measurement of security risk.")]),
];

// ---------------------------------------------------------------- 2 diary
const WK = [900, 1500, 3000, 4238];
const dh = (s, w) => cell(s, w, { bold: true, fill: "D9E2EC" });
const wk = (n, dates, planned, done) =>
  new TableRow({ children: [cell("Week " + n, WK[0]), cell(dates, WK[1]),
    cell(planned, WK[2]), cell(done, WK[3])] });
const diary = [
  h1("2. INTERNSHIP DIARY"),
  p("Entries are based on the project repository history and on documents dated in the repository."),
  table(WK, [
    new TableRow({ tableHeader: true, children: [dh("Weeks", WK[0]), dh("Dates", WK[1]), dh("Planned activities", WK[2]), dh("Performed tasks and subtasks", WK[3])] }),
    wk(1, "2–8 Sep 2026",
      ["1. Define the problem and the contribution.", "2. Prepare the environment."],
      ["1. Technical analysis of event-generation approaches.", "2. Synthetic dataset design (no real data).", "3. Oracle Free, 3-broker Kafka and Debezium environment; LogMiner feasibility check.", "4. Literature review and thesis plan."]),
    wk(2, "9–15 Sep 2026",
      ["1. Build the experiment harness.", "2. Run the experiment matrix."],
      ["1. Harness: one command = one archived run (k6 workload, reconciliation, statistics).", "2. 175 archived experimental cells (~720,000 transitions) over eight modes.", "3. Fault matrix (F1–F11), experiment C2, results document.", "4. Credit-process model, generator and first web UI.", "5. Project published to GitHub."]),
    wk(3, "16–22 Sep 2026",
      ["1. Present progress to the mentor.", "2. Make results presentable."],
      ["1. Mentor review (Izzet Mustafayev): add a mechanism diagram, state assumptions, consider total cost of ownership.", "2. Comparison dashboard served from Docker (nginx) and GitHub Pages; mechanism diagram added.", "3. Dashboard redesign and visual QA; trilingual (uz/en/ru) credit UI; staff-level analysis."]),
    wk(4, "23–29 Sep 2026",
      ["1. Present progress to the scientific advisor."],
      ["1. Advisor meeting (Viacheslav Kolbasin, 28 Sep): architectural contribution is the capture-method choice; business-process analysis is its application; software description belongs inside the thesis; synthetic-data limits must be stated.", "2. Meeting notes and call script documented."]),
    wk(5, "30 Sep \u2013 6 Oct 2026", ["1. Write the research logic and the software architecture into the thesis.", "2. Recompute the credit-process figures on one dataset version."], ["1. Follow-up items from the advisor meeting identified and documented (research logic, architecture description, bottleneck method, wording of synthetic-data limits).", "2. No new code or experiment changes were recorded in this period."]),
    wk(6, "7\u201313 Oct 2026", ["1. Continue the thesis write-up.", "2. Prepare the internship status demonstration."], ["1. Preparation of the demonstration material (comparison dashboard, credit-process dashboard, call script).", "2. No new code or experiment changes were recorded in this period."]),
    wk(7, "14–20 Oct 2026",
      ["1. Internship status demonstration."],
      ["1. Recorded practical demo (comparison dashboard and credit-process dashboard) sent to coordinators, mentor and scientific advisor.", "2. Prepared 5–6 minute live demonstration script."]),
    wk(8, "21–23 Oct 2026",
      ["1. Internship report.", "2. Prepare final demo."],
      ["1. Internship report prepared in the EPAM template.", "2. Credit-process figures recomputed on one dataset version (queue 35.5%, staff work 1.9%) and the source document corrected.", "3. Dashboards and the Docker stack restarted and verified.", "4. Architecture chapter of the thesis: planned, not yet written."]),
  ]),
];

// ---------------------------------------------------------------- 3 summary
const RW = [2400, 1500, 1500, 1500, 1500, 1238];
const rh = (s, w) => cell(s, w, { bold: true, fill: "D9E2EC" });
const rr = (...c) => new TableRow({ children: c.map((x, i) => cell(x, RW[i])) });
const summary = [
  h1("3. INTERNSHIP SUMMARY"),
  h2("3.1. Project description"),
  p("Banks run business processes on relational databases. To observe a process, each state change of a transaction must reach an event stream (Kafka) completely, in order and without harming the business transaction. The project built the four capture mechanisms on an Oracle-backed “A1” payment-transaction workload and measured them with a repeatable harness: five repetitions per mode at 50 transactions per second, interleaved and rotated mode order, reconciliation against an independent ground-truth table, and exact permutation tests."),
  h3("Main measured results (Part A)"),
  table(RW, [
    new TableRow({ tableHeader: true, children: [rh("Metric", RW[0]), rh("Trigger + AQ", RW[1]), rh("App outbox", RW[2]), rh("CDC (Debezium)", RW[3]), rh("Hybrid", RW[4]), rh("Note", RW[5])] }),
    rr("Latency p50", "6 ms", "128 ms", "3,362 ms", "3,186 ms", "median"),
    rr("Redo amplification", "+171.4%", "+110.4%", "+0.7% (n.s.)", "+84.0%", "vs control"),
    rr("Loss, writer bypasses app (F11)", "0%", "69.0%", "0%", "69.0%", "batch job"),
    rr("Availability coupling (F8)", "40% of test payment requests failed", "none", "none", "none", "fault test"),
    rr("Implementation volume (LOC)", "591", "468", "175", "253", "measured"),
  ]),
  p("", {}),
  p("Three fault predictions were refuted by controlled fault injection: a 90-second loss of two of three brokers did not separate the mechanisms (F2), purging archived redo logs did not cause loss (F4), and a transaction held past the connector’s retention window was not discarded (F5). In addition, a claim of the analysis document, that relaying the outbox through Debezium lowers latency, was tested in the clean runs and retracted. A further finding concerns monitoring: a first CDC run delivered 9,003 messages for 9,003 transactions, yet two thirds of them were semantically empty; only reconciliation against an independent ground truth exposed this. Mechanism measurements were taken on a running Oracle/Kafka/Debezium system; the transaction workload itself is synthetic."),
  h3("Credit-process observability (Part B)"),
  p("For a synthetic credit process (5,000 applications, 40,127 stage events) each stage records entered, picked-up and completed times. This separates queue time from staff working time and from customer, external and committee waiting. In the model, bank queue is about 35.5% and staff working time about 1.9% of elapsed time; these figures belong to the model and not to any real bank. A staff view compares workers within a role and shows queue-to-work ratio of about 18×. The figures were recomputed on one dataset version (5,000 applications, 40,127 events, 1,139,232 hours) and agree between the application and a direct database query."),
  p("The measured mechanism comparison has been reviewed by the technical mentor and the scientific advisor. A business-process improvement has not been tested; the queue is a candidate target, not a proven result."),
  h2("3.2. Internee role and responsibilities"),
  p("The project was carried out individually. The internee’s responsibilities were:"),
  bullet("problem definition, experiment design and statistical analysis;"),
  bullet("implementation of the four capture mechanisms (Oracle PL/SQL trigger and AQ bridge, Spring Boot transactional outbox, Debezium connector configuration, hybrid);"),
  bullet("building the experiment harness, fault-injection scripts and reconciliation code;"),
  bullet("designing the synthetic credit-process model and the manager dashboards;"),
  bullet("documentation, Docker packaging and presentations to the mentor and advisor."),
  p("Development was assisted by an AI coding assistant (Claude Code), which was used for implementation, experiment automation, analysis scripts and drafting of documents. The internee defined the problem, set the direction, presented the results to the mentor and the scientific advisor, and is responsible for the conclusions."),
  h2("3.3. Tools and technologies"),
  table([3000, W - 3000], [
    new TableRow({ children: [cell("Area", 3000, { bold: true, fill: "D9E2EC" }), cell("Tools", W - 3000, { bold: true, fill: "D9E2EC" })] }),
    new TableRow({ children: [cell("Database", 3000), cell("Oracle AI Database 26ai Free (ARCHIVELOG, LogMiner), PL/SQL, Advanced Queuing, Flyway SQL migrations", W - 3000)] }),
    new TableRow({ children: [cell("Messaging / CDC", 3000), cell("Apache Kafka 4.1 (3 brokers), Kafka Connect, Debezium 3.5.2", W - 3000)] }),
    new TableRow({ children: [cell("Application", 3000), cell("Java 21, Spring Boot 4.1, Spring AOP, JDBC/JPA", W - 3000)] }),
    new TableRow({ children: [cell("Experiments and analysis", 3000), cell("k6 workload generator, Python (reconciliation, exact permutation tests, bootstrap), shell scripts", W - 3000)] }),
    new TableRow({ children: [cell("Presentation", 3000), cell("Static HTML/SVG dashboard, trilingual web UI, nginx in Docker, GitHub Pages, ngrok", W - 3000)] }),
    new TableRow({ children: [cell("Infrastructure", 3000), cell("Docker and Docker Compose, Git/GitHub", W - 3000)] }),
  ]),
];

// ---------------------------------------------------------------- 4 conclusions
const concl = [
  h1("4. CONCLUSIONS AND LESSONS LEARNED"),
  h2("4.1. General considerations"),
  h3("4.1.1. Key learnings"),
  bullet("Counting events does not measure an event pipeline: all counts and health signals can be perfect while the content is wrong, so reconciliation against an independent ground truth is required."),
  bullet("The best capture method depends on constraints: trigger/AQ is fastest but can stop business transactions when it fails; CDC adds almost no database load and needs no application change but is slower; outbox misses writers that bypass the application."),
  bullet("A hybrid’s writer coverage is an organisational property (every writer must use the shared contract), not an architectural one."),
  bullet("Event-delivery speed (milliseconds to seconds) is not the bottleneck of a business process that lasts hours or days; completeness, timestamp correctness and writer coverage matter more."),
  bullet("A prediction that is tested and refuted is a result; predictions must be written down before the experiment."),
  h3("4.1.2. Challenges and their solutions"),
  table([3400, W - 3400], [
    new TableRow({ children: [cell("Challenge", 3400, { bold: true, fill: "D9E2EC" }), cell("Solution", W - 3400, { bold: true, fill: "D9E2EC" })] }),
    new TableRow({ children: [cell("CDC without full supplemental logging delivered empty messages with matching counts", 3400), cell("Per-mode ALL-column supplemental logging and reconciliation on a semantic key", W - 3400)] }),
    new TableRow({ children: [cell("Disk filled by archived redo and orphan Kafka topics", 3400), cell("Per-run archive purge and topic cleanup in the run script", W - 3400)] }),
    new TableRow({ children: [cell("A first analysis of experiment C2 used two identical regressors and gave a false rejection", 3400), cell("Bug found in review; corrected analysis reported; related inconclusive test reported as inconclusive", W - 3400)] }),
    new TableRow({ children: [cell("Duplicate events from a leftover connector", 3400), cell("Demo script removes old connectors before every run", W - 3400)] }),
    new TableRow({ children: [cell("Environment instability (memory exhaustion, Docker restarts)", 3400), cell("Standalone static dashboard container independent of Oracle/Kafka; documented start-up steps", W - 3400)] }),
    new TableRow({ children: [cell("Real bank data may not be used", 3400), cell("Synthetic data with clear labelling of what is measured and what is modelled", W - 3400)] }),
  ]),
  p("", {}),
  h2("4.2. Personal implications and professional growth"),
  p("The internship gave practical experience in areas that were new to me: Oracle redo logging, LogMiner, Advanced Queuing and supplemental logging; Debezium and Kafka Connect; fault injection; and statistical testing with exact permutation tests. I learned to design an experiment so that a prediction can fail, and to report a refuted prediction as a result. The most useful lesson was that counting events does not prove an event pipeline is correct."),
  p("The feedback of the mentor and the scientific advisor changed the work in three ways: the contribution was reframed from the dashboard to the choice of the capture method under business constraints; cost was widened from implementation effort to operating cost (availability, redeploy, infrastructure); and the limits of synthetic data and of what is not proven were stated openly. For the defence I plan to write the architecture and decision logic into the thesis and to prepare the final demonstration."),
];

// ---------------------------------------------------------------- 5 artifacts
const AW = [3300, W - 3300];
const ar = (a, b) => new TableRow({ children: [cell(a, AW[0]), cell(b, AW[1])] });
const artifacts = [
  h1("5. SUBMITTED DOCUMENTS AND ARTIFACTS"),
  table(AW, [
    new TableRow({ children: [cell("Artifact", AW[0], { bold: true, fill: "D9E2EC" }), cell("Location", AW[1], { bold: true, fill: "D9E2EC" })] }),
    ar("Source code and documents", "GitHub: github.com/oybekustemirov/master-thesis-observability"),
    ar("Results chapter (comparison matrix, exact configuration)", "docs/empirical_comparison_results.md"),
    ar("Experiment harness methodology", "docs/experiment-harness.md"),
    ar("Credit-process observability", "docs/credit-process-observability.md"),
    ar("Comparison dashboard (Docker, nginx)", "docs/mechanism-comparison.html; docker/dashboard-compose.yml; http://localhost:8082/"),
    ar("Comparison dashboard (public)", "https://oybekustemirov.github.io/master-thesis-observability/"),
    ar("Credit-process dashboard (uz/en/ru)", "Spring Boot application, http://localhost:8095/"),
    ar("Raw experiment data (175 cells)", "results/ (summary.csv, per-run archives)"),
    ar("Internship status demo recording", "Oybek_Ustemirov_Internship_Demo_Event-Based_Observability.mp4 (sent via Teams)"),
    ar("Internship report", "this document"),
    ar("Mentor\u2019s internship feedback", "Internship_Feedback_oybek_ustemirov.pdf (provided by the mentor)"),
  ]),
];

const doc = new Document({
  creator: "Oybek Ustemirov",
  title: "Internship Report — Event-Based Observability of Transaction Processing in Bank Operations",
  features: { updateFields: true },
  styles: {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 28, bold: true, font: FONT }, paragraph: { spacing: { before: 360, after: 200 }, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 24, bold: true, font: FONT }, paragraph: { spacing: { before: 280, after: 160 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 22, bold: true, italics: true, font: FONT }, paragraph: { spacing: { before: 200, after: 120 }, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [{ reference: "b", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•",
    alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] }] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER,
      children: [t("Internship Report — Oybek Ustemirov — ", { size: 16 }), new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16 })] })] }) },
    children: [...cover, ...details, ...toc, ...scope, ...diary, ...summary, ...concl, ...artifacts],
  }],
});

Packer.toBuffer(doc).then((b) => {
  fs.writeFileSync("Internship_Report_Ustemirov_v5.docx", b);
  console.log("written", b.length);
});
