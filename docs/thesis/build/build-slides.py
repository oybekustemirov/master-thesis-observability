"""Builds the defence deck from the ITPU slide template.

Slides are created from the template's own layouts; bullet and table styling is copied from the template's
example slides, so the deck keeps the university's fonts, colours and footer. The 50 example slides are
removed at the end.
"""
import copy
import os
import sys

from pptx import Presentation
from pptx.util import Emu, Inches, Pt

TEMPLATE = "/mnt/c/Users/O.Ustemirov/Documents/Slides_Template_Final_Project_presentation.pptx"
HERE = os.path.dirname(os.path.abspath(__file__))
FIG = os.path.join(HERE, "..", "figures")
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..", "Defence_Slides_Ustemirov.pptx")

prs = Presentation(TEMPLATE)
examples = list(prs.slides)
LAYOUT = {l.name: l for l in prs.slide_layouts}
BULLET_BOX = next(s for s in examples[3].shapes if s.has_text_frame and "Problem or problem aspect" in s.text_frame.text)
TABLE = next(s for s in examples[22].shapes if s.has_table)
STATEMENT = next(s for s in examples[5].shapes if s.has_text_frame and "hypothesis" in s.text_frame.text)


def new(layout):
    return prs.slides.add_slide(LAYOUT[layout])


def title(slide, text):
    slide.shapes.title.text = text


def clone(slide, shape):
    el = copy.deepcopy(shape._element)
    slide.shapes._spTree.insert_element_before(el, "p:extLst")
    return slide.shapes[-1]


def bullets(slide, items, left=0.59, top=1.23, width=9.78, size=20, gap=6):
    """items: list of (bold lead, text). Formatting comes from the template's bullet paragraph."""
    box = clone(slide, BULLET_BOX)
    box.left, box.top, box.width = Inches(left), Inches(top), Inches(width)
    tf = box.text_frame
    tf.word_wrap = True
    proto = copy.deepcopy(tf.paragraphs[0]._p)
    for p in list(tf.paragraphs):
        p._p.getparent().remove(p._p)
    for lead, text in items:
        p = copy.deepcopy(proto)
        tf._txBody.append(p)
    for (lead, text), para in zip(items, tf.paragraphs):
        runs = para.runs
        runs[0].text = lead + (": " if lead and text else "")
        runs[1].text = text if len(runs) > 1 else ""
        for r in runs[2:]:
            r._r.getparent().remove(r._r)
        for r in para.runs:
            r.font.size = Pt(size)
        para.space_after = Pt(gap)
    return box


def statement(slide, text, top=2.6, size=30):
    box = clone(slide, STATEMENT)
    box.top = Inches(top)
    tf = box.text_frame
    tf.paragraphs[0].runs[0].text = text
    for r in tf.paragraphs[0].runs[1:]:
        r._r.getparent().remove(r._r)
    for p in tf.paragraphs[1:]:
        p._p.getparent().remove(p._p)
    tf.paragraphs[0].runs[0].font.size = Pt(size)
    return box


def table(slide, rows, widths, left=0.6, top=1.25, size=14, row_h=0.5):
    """rows[0] is the header. Built from the template table so header colours and borders match."""
    gf = clone(slide, TABLE)
    tbl = gf.table
    tr_proto = [copy.deepcopy(tbl._tbl.tr_lst[0]), copy.deepcopy(tbl._tbl.tr_lst[1])]
    for tr in list(tbl._tbl.tr_lst):
        tbl._tbl.remove(tr)
    grid = tbl._tbl.tblGrid
    for gc in list(grid):
        grid.remove(gc)
    for w in widths:
        gc = grid.makeelement(grid[0].tag if len(grid) else "{http://schemas.openxmlformats.org/drawingml/2006/main}gridCol", {})
        gc.set("w", str(Inches(w)))
        grid.append(gc)
    for i, row in enumerate(rows):
        tr = copy.deepcopy(tr_proto[0 if i == 0 else 1])
        tcs = tr.findall("{http://schemas.openxmlformats.org/drawingml/2006/main}tc")
        while len(tcs) < len(row):
            tr.append(copy.deepcopy(tcs[-1]))
            tcs = tr.findall("{http://schemas.openxmlformats.org/drawingml/2006/main}tc")
        for tc in tcs[len(row):]:
            tr.remove(tc)
        tr.set("h", str(Inches(row_h)))
        tbl._tbl.append(tr)
    for i, row in enumerate(rows):
        for j, text in enumerate(row):
            cell = tbl.cell(i, j)
            tf = cell.text_frame
            for p in tf.paragraphs[1:]:
                p._p.getparent().remove(p._p)
            p = tf.paragraphs[0]
            if p.runs:
                p.runs[0].text = text
                for r in p.runs[1:]:
                    r._r.getparent().remove(r._r)
            else:
                p.add_run().text = text
            for r in p.runs:
                r.font.size = Pt(size)
                r.font.bold = True if i == 0 else None
    gf.left, gf.top = Inches(left), Inches(top)
    gf.width = Inches(sum(widths))
    return gf


def picture(slide, name, left, top, width=None, height=None):
    kw = {}
    if width:
        kw["width"] = Inches(width)
    if height:
        kw["height"] = Inches(height)
    return slide.shapes.add_picture(os.path.join(FIG, name), Inches(left), Inches(top), **kw)


def note(slide, text):
    slide.notes_slide.notes_text_frame.text = text


def divider(text, speaker=""):
    s = new("Divider")
    title(s, text)
    for ph in list(s.placeholders):
        if ph.placeholder_format.idx != 0:
            ph._element.getparent().remove(ph._element)
    if speaker:
        note(s, speaker)
    return s


# 1. Cover -----------------------------------------------------------------------------------------------------
s = new("Cover-Black")
title(s, "Event-based observability of transaction processing in bank operations")
t = s.shapes.title
t.left, t.top, t.width, t.height = Inches(0.51), Inches(1.3), Inches(11.8), Inches(2.9)
for para in t.text_frame.paragraphs:
    for run in para.runs:
        run.font.size = Pt(44)
for ph in list(s.placeholders):
    if ph.placeholder_format.idx == 12:
        ph.text = "Oybek Ustemirov  ·  IT Park University  ·  December 2026"
        ph.left, ph.top, ph.width, ph.height = Inches(0.51), Inches(5.74), Inches(11.8), Inches(0.3)
    elif ph.placeholder_format.idx == 11:
        ph.text = "Master's thesis defence  ·  Master of Science in Software Engineering"
        ph.left, ph.top, ph.width, ph.height = Inches(0.51), Inches(4.6), Inches(11.8), Inches(0.5)
note(s, "Good afternoon. My name is Oybek Ustemirov. My thesis is about how a bank can get a reliable stream of "
        "events from its transaction database, and how this stream shows where a business process waits.")

# 2. Contents ----------------------------------------------------------------------------------------------------
s = new("Agenda")
title(s, "Contents")
sections = ["Problem, aim and hypotheses", "Literature and gap", "Method and experimental system",
            "Results and decision table", "Application and conclusions"]
idx = {16: 0, 17: 1, 18: 2, 19: 3, 20: 4}
for ph in list(s.placeholders):
    i = ph.placeholder_format.idx
    if i in idx:
        ph.text = sections[idx[i]]
        ph.left, ph.top, ph.width, ph.height = Inches(6.29), Inches([2.14, 2.89, 3.67, 4.40, 5.15][idx[i]]), Inches(4.98), Inches(0.35)
    elif i != 0:
        ph._element.getparent().remove(ph._element)
for k, top in enumerate([2.14, 2.89, 3.67, 4.40, 5.15]):
    tb = s.shapes.add_textbox(Inches(5.50), Inches(top), Inches(0.6), Inches(0.35))
    r = tb.text_frame.paragraphs[0].add_run()
    r.text = f"0{k + 1}"
    r.font.bold = True
    r.font.size = Pt(14)
    r.font.color.rgb = __import__("pptx.dml.color", fromlist=["RGBColor"]).RGBColor(0x38, 0xC0, 0xD8)
note(s, "The talk has five parts.")

# 3–6. Problem -----------------------------------------------------------------------------------------------------
divider("Problem, aim and hypotheses")

s = new("Title")
title(s, "Problem statement")
bullets(s, [
    ("Need", "managers and auditors need every state change of a business entity as an event, to see where a process waits."),
    ("Constraint", "core bank tables cannot be rewritten, and batch jobs write to them outside the application."),
    ("Risk", "a capture mechanism can lose an event silently, or stop the payment it observes."),
    ("Gap", "the four common mechanisms are compared by opinion, throughput or latency — not by loss under faults "
            "and not by their effect on the business transaction."),
], size=22, gap=16)
note(s, "Four ways are used to make events from an Oracle table: a trigger with a queue, an outbox, log-based "
        "change data capture, and a hybrid. Nobody measured what each does to completeness and to the business "
        "transaction under faults. So the choice is made on opinion.")

s = new("Title")
title(s, "Aim and objectives")
bullets(s, [
    ("Aim", "select and validate an event-capture method for an Oracle-backed bank system against business "
            "constraints, and show how the event log locates waiting in a process."),
    ("1", "Review the literature and state the gap."),
    ("2", "Turn business constraints into measurable criteria."),
    ("3", "Build four capture mechanisms on one workload."),
    ("4", "Build a harness with an independent ground truth and eleven fault cases."),
    ("5", "Run the experiments (175 cells) and derive a decision table."),
    ("6", "Apply the event log to a synthetic credit process."),
], size=18, gap=6)

s = new("Title")
title(s, "Hypotheses and outcome")
table(s, [
    ["Hypothesis (fixed 4 Sep 2026)", "Outcome"],
    ["H1 — publishing without an outbox loses events under crash; trigger, outbox and CDC do not",
     "Supported (F1R), with a stated statistical limit"],
    ["H2 — CDC cost grows with the redo it scans, not with what it captures",
     "Survived its falsification test: 13.0 CPU-s per GB of discarded redo (C2a)"],
    ["H3 — the hybrid outperforms each pure mechanism under two assumptions",
     "Not established: it misses 69 % of a batch that bypasses the application (F11)"],
], widths=[6.6, 5.4], top=1.4, size=16, row_h=0.9)
note(s, "I fixed three hypotheses before the data existed. One is supported, one survived its falsification "
        "test, and one is not established. I report the failed one as a result, not hide it.")

# 7–8. Literature ---------------------------------------------------------------------------------------------------
divider("Literature and gap")

s = new("Title")
title(s, "Literature review: what is known and what is open")
table(s, [
    ["Area", "What is known", "Open question"],
    ["Cost of observing", "Tracing overhead is measured (Nõu et al., 2025)", "Not measured for state-change capture"],
    ["Dual write and outbox", "Pattern and its formal limits (Richardson, 2018; Andreakis, 2026)", "No controlled comparison on one database"],
    ["Change data capture", "Production systems (Das et al., 2012; Andreakis & Papapanagiotou, 2020)", "Loss under injected faults not reported"],
    ["Delivery guarantees", "\"Exactly-once\" is not formally settled (Trofimov et al., 2019)", "Not checked against an independent ground truth"],
    ["Waiting in a process", "Process mining decomposes waiting (Lashkevich et al., 2022)", "Who holds the case is inferred, not recorded"],
], widths=[2.6, 5.4, 4.1], top=1.3, size=14, row_h=0.72)
note(s, "Fifty-eight sources. The gap: no controlled measurement of event loss under faults and of the effect "
        "on the business transaction, linked to business constraints.")

# 9–11. Method --------------------------------------------------------------------------------------------------------
divider("Method and experimental system")

s = new("Title")
title(s, "Four capture mechanisms and the transaction boundary")
picture(s, "fig-2-1-transaction-boundary.png", left=1.55, top=1.0, width=10.2)
note(s, "The key difference is where each mechanism acts. The trigger and the outbox act inside the business "
        "transaction. CDC acts after commit by reading the redo log. The red box is the risk: a broken trigger "
        "stops payments.")

s = new("Title")
title(s, "Experimental system and method")
bullets(s, [
    ("Stack", "Oracle 26ai Free, Kafka 4.1 (3 brokers), Debezium 3.5.2, Spring Boot, k6."),
    ("Ground truth", "a trigger writes every committed change inside the same transaction."),
    ("Design", "5 interleaved repetitions, 50 TPS, 120 s; 175 archived cells."),
    ("Faults", "11 cases: app crash, broker loss, connector loss, archive purge, long transaction, broken trigger, batch writer."),
    ("Statistics", "exact permutation test; zero loss reported as an upper bound (Rule of Three)."),
], left=0.5, width=5.6, size=15, gap=8)
picture(s, "fig-2-2-topology.png", left=6.3, top=1.4, width=6.6)

# 12–15. Results ------------------------------------------------------------------------------------------------------
divider("Results and decision table")

s = new("Title")
title(s, "Speed is paid for inside the database")
picture(s, "fig-3-1-latency.png", left=0.4, top=1.05, width=6.4)
picture(s, "fig-3-2-redo.png", left=6.95, top=1.15, width=6.0)
bullets(s, [
    ("Trigger + AQ", "6 ms median, but +171 % redo."),
    ("CDC", "3.4 s median, +0.7 % redo (not significant)."),
], left=6.95, top=4.75, width=6.0, size=15, gap=4)
note(s, "The fastest mechanism is the most expensive writer, and the slowest is nearly free for the database.")

s = new("Title")
title(s, "What breaks under faults")
picture(s, "fig-3-3-faults.png", left=0.4, top=1.1, width=7.4)
bullets(s, [
    ("Batch writer (F11)", "outbox and hybrid miss 69 % of the batch; trigger and CDC miss none."),
    ("Broken trigger (F8)", "40 % of test payment requests failed."),
    ("Clean running", "no loss in any mode (< 33.5 ppm, 95 %)."),
    ("Silent failure", "CDC delivered 9,003 / 9,003 messages, but two thirds were empty."),
], left=8.0, top=1.2, width=5.0, size=14, gap=8)
note(s, "Two lessons. Writer coverage is an organisational property: if a batch job bypasses the application, "
        "the outbox cannot see it. And counting events is not enough: we must reconcile their content.")

s = new("Title")
title(s, "Decision table: constraint → mechanism")
table(s, [
    ["Business constraint", "Choose", "Evidence"],
    ["Every writer goes through the application, source can be changed", "HYBRID", "No dual write, no polling, no coupling"],
    ["Writers bypass the application and cannot be changed", "CDC (or trigger)", "Only they saw 100 % of the batch (F11)"],
    ["Sub-100 ms delivery is required", "Trigger + AQ", "6 ms, but +171 % redo and F8 coupling"],
    ["Database overhead must be near zero", "CDC", "+0.7 % redo, not distinguishable from control"],
    ["Kafka Connect cannot be introduced", "Outbox", "No new infrastructure; +110 % redo, 200 ms polling"],
], widths=[5.6, 2.2, 4.3], top=1.3, size=15, row_h=0.75)

# 16–21. Application and conclusions -------------------------------------------------------------------------------------
divider("Application and conclusions")

s = new("Title")
title(s, "Application: where a credit application waits")
picture(s, "fig-4-1-holders.png", left=0.4, top=1.25, width=7.0)
bullets(s, [
    ("Data", "5,000 synthetic applications, 40,127 stage events."),
    ("Method", "queue = picked up − entered; work = completed − picked up."),
    ("Model result", "staff work 1.9 % of the time; bank queue 35.5 %."),
    ("Limit", "these are model numbers, not a real bank."),
], left=7.7, top=1.3, width=5.3, size=15, gap=8)
note(s, "The method needs three timestamps per stage and the holder of the case. Underwriting is long because "
        "cases wait, not because underwriters are slow.")

s = new("Title")
title(s, "Scientific novelty")
bullets(s, [
    ("Measured comparison", "loss, database cost and availability coupling of four mechanisms on one workload, under faults, "
                            "with falsification conditions fixed in advance."),
    ("Writer coverage", "an outbox misses writers that bypass the application (69 %); this is an organisational property."),
    ("Silent failure", "counts, connector health and lag can all look correct while content is empty."),
    ("Honest reporting", "three predictions refuted and one claim retracted, all reported as results."),
], width=11.3, size=20, gap=16)

s = new("Title")
title(s, "Practical value")
bullets(s, [
    ("Decision table", "maps business constraints to a capture mechanism."),
    ("Cost picture", "code volume, dependencies, infrastructure, defects and availability coupling."),
    ("Runnable harness", "configuration, fault scripts and reconciliation can be re-run."),
    ("Process method", "separates queue from working time; another process needs only a new stage table."),
], size=22, gap=18)

s = new("Title")
title(s, "Conclusions")
bullets(s, [
    ("1", "No mechanism lost events in clean running; faults decide the choice."),
    ("2", "The trigger is fastest but can stop payments (F8)."),
    ("3", "CDC is almost free for the database and sees every writer, but it is slow."),
    ("4", "The outbox and the hybrid need every writer to use them (F11)."),
    ("5", "Events must be reconciled on content, not only counted."),
    ("6", "A stage-event log separates queue from work and shows who holds the case."),
], width=11.5, size=21, gap=12)

s = new("Title")
title(s, "Limits and further research")
bullets(s, [
    ("Limits", "single-instance containers, small redo logs, synthetic workload and process, five repetitions; "
               "security not measured; no improvement experiment."),
    ("Next", "throughput ceiling, RAC, a fault in the outbox writer like F8, longer outages, "
             "real process data with permission, and a before/after intervention."),
], width=11.0, size=22, gap=22)

s = new("Thank you")
title(s, "Thank you")
for ph in list(s.placeholders):
    if ph.placeholder_format.idx != 0:
        ph._element.getparent().remove(ph._element)
statement(s, "Questions are welcome.", top=4.2, size=24)

# Remove the 50 example slides ------------------------------------------------------------------------------------------
sld_ids = prs.slides._sldIdLst
for sl in examples:
    for sid in list(sld_ids):
        if prs.part.related_part(sid.rId) is sl.part:
            prs.part.drop_rel(sid.rId)
            sld_ids.remove(sid)
prs.save(OUT)
print("slides:", len(prs.slides), "->", OUT)
