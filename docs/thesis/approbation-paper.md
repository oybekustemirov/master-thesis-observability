# Choosing an event-capture mechanism for an Oracle-backed bank system: a fault-injected comparison

**Abstract.** Banks need a reliable stream of state changes from transaction databases that cannot be
rewritten, both for operational monitoring and for analysing where business processes wait. Four mechanisms
are commonly used to produce such a stream from Oracle: a database trigger with Oracle Advanced Queuing, an
application-level transactional outbox, log-based change data capture (CDC) with Debezium, and a hybrid of
the outbox with a log-based relay. They are usually compared qualitatively or by throughput and latency. This
paper reports a controlled comparison on one synthetic banking workload, in which every delivered event is
reconciled against a ground truth written inside the business transaction, under eleven injected faults and
in 175 archived experimental cells. No mechanism lost events in clean running (upper bound 33.5 parts per
million at 95 % confidence). Median delivery latency was 6 ms for the trigger, 128 ms for the outbox and
about 3.2–3.4 s for the log-based variants, while redo amplification ran in the opposite direction (+171.4 %,
+110.4 %, +0.7 % not significant, +84.0 %). A batch writer that bypasses the application was missed by the
outbox and the hybrid (69.0 % of the batch) and fully captured by the trigger and CDC. A defect in the
trigger's capture package made 40.0 % of test payment requests fail. A CDC run delivered matching counts while
two thirds of the messages were empty, so reconciliation must be done on content, not on counts. The results
are turned into a decision table that maps business constraints to a mechanism.

**Keywords:** change data capture; event-based observability; fault injection; Oracle; transactional outbox.

## 1. Introduction

A bank that wants to see where its processes wait needs every committed state change of a business entity as
an event. The core tables are usually shared by many writers, including batch jobs that do not pass through
the application, and they cannot be rewritten. The choice of how events are generated therefore has
consequences for completeness, for the business transaction that is observed and for the database that hosts
it. Practitioner literature describes the dual-write problem and the transactional outbox as its standard
remedy [@richardson2018; @kleppmann2017], and production experience reports present log-based CDC as an
alternative [@andreakis2020]. An empirical study of developer questions finds that weak delivery semantics and
the missing observation of application-generated events are frequent difficulties [@laigner2024], and the
meaning of "exactly-once" is itself not formally settled [@trofimov2019]. What is missing is a controlled
measurement of event loss under faults and of the effect of each mechanism on the business transaction.

The paper answers one question: given an Oracle transaction table that cannot be rewritten and that is also
written outside the application, which capture mechanism delivers a complete event stream at acceptable
cost, and under which constraints? Its contribution is the measured comparison, the finding that writer
coverage is an organisational rather than an architectural property, the demonstration of a silent CDC
failure that counting cannot detect, and a decision table.

## 2. Related work

Log-based CDC has a long systems history, from LinkedIn's Databus [@das2012] to Netflix's DBLog, which
combines log events with chunked table reads because transaction logs have limited retention
[@andreakis2020]. The nearest comparison of CDC methods reports functional coverage and performance across
NoSQL databases [@schmidt2015], and case studies use CDC to migrate to event-driven microservices
[@bashtovyi2023]; none of the abstracts reviewed reports loss under injected faults. A recent formal study
proves that recovery relying on the source side alone must either duplicate or lose an effect, even with an
outbox or CDC [@andreakis2026]. Methodological precedents come from adjacent fields: the overhead of
distributed tracing has been measured rather than argued [@nou2025], exactly-once stream-processing pipelines
have been compared under injected failures with repeated correctness trials [@kumar2026], and a review of
Kafka benchmarks asks for full disclosure of configuration [@mohammad2025]. This study applies the three
elements to capture mechanisms on a relational database.

## 3. Mechanisms and experimental design

The four mechanisms differ in where they act relative to the business transaction (Figure 1). The trigger
(A1) enqueues a message in Oracle AQ with on-commit visibility, and a bridge publishes it to Kafka. The
outbox (A2) writes an event row in the same transaction, and a relay polls the table every 200 ms. CDC (A3)
reads the redo log with Debezium and LogMiner and adds nothing to the transaction. The hybrid writes the
outbox row and lets Debezium's event router read it from the redo log.

![Figure 1. Where each mechanism acts relative to the business transaction boundary](fig-2-1-transaction-boundary.png)

The system ran on Oracle AI Database 26ai Free, Apache Kafka 4.1 with three brokers (replication factor 3,
min.insync.replicas 2), Debezium 3.5.2 and a Java 21 Spring Boot service, on one host under WSL2. A trigger
writes every committed transition into a ground-truth table inside the same transaction, so the reference is
independent of the pipelines under test; its own cost is measured against a mode without it. Each steady-state
cell ran 50 transactions per second for 120 s; modes were interleaved and their order rotated across five
repetitions. Events were reconciled on the key (transaction id, new status). Differences were tested with an
exact two-sided permutation test (smallest attainable p = 0.0079 with five runs per group), and zero observed
loss is reported as an upper bound by the rule of three. Eleven fault cases were applied identically to every
mechanism, among them a crash of the application (F1, F1R), loss of two of three brokers (F2), a stop of
Kafka Connect (F3), purge of archived logs (F4, F4R), a long transaction beyond the connector's retention (F5,
F5R), a broken trigger package (F8) and a batch of 20,000 transactions written directly in PL/SQL (F11,
F11B). In total 175 cells were archived.

## 4. Results

**Clean running.** No mechanism lost an event; with about 90,000 pooled transitions per mode the loss rate is
below 33.5 ppm at 95 % confidence. Table 1 shows latency and database cost.

Table 1. Delivery latency and cost to the database (medians over five repetitions)

| Measure | A1 trigger + AQ | A2 outbox | A3 CDC | HYBRID |
|---|---|---|---|---|
| Latency p50 | 6 ms | 128 ms | 3,362 ms | 3,186 ms |
| Latency p95 | 13 ms | 231 ms | 6,751 ms | 5,804 ms |
| Redo amplification | +171.4 % | +110.4 % | +0.7 % (n.s.) | +84.0 % |
| Request p95 change | +1.55 ms | +1.64 ms | −0.18 ms (n.s.) | +2.37 ms |

The fastest mechanism is the most expensive writer, and the slowest is almost free for the database. The p99
values were not usable: across five identical runs of the uninstrumented control they ranged from 6.7 to
278.7 ms.

**Faults.** Figure 2 summarises the two faults that separate the mechanisms. When a batch wrote directly to
the table (F11), the outbox and the hybrid missed 69.0 % of the transitions and the trigger and CDC missed
none; when the same batch used the shared outbox procedure (F11B), the outbox and the hybrid captured it
completely. When the trigger's capture package was replaced by a broken body (F8), 40.0 % of the test payment
requests failed and throughput fell by 66 %; the other mechanisms are not inside the transaction and were not
affected. Three predictions of the fault matrix were refuted: two of three brokers down for 90 s lost nothing
(F2), CDC resumed after archive purge from the online logs (F4R), and a transaction held 240 s against a 180 s
retention was delivered in full (F5R).

![Figure 2. Loss when a writer bypasses the application (F11) and failed requests when the capture path is broken (F8)](fig-3-3-faults.png)

**A silent failure.** The first CDC run delivered 9,003 messages for 9,003 committed transitions, the
connector reported RUNNING and lag was flat, yet two thirds of the messages carried default values, because
the captured table had only minimal supplemental logging. After enabling all-column logging the run reconciled
9,003 of 9,003 with correct content. Counting events does not measure an event pipeline.

**Cost of CDC.** A pre-registered experiment varied the redo written to a table outside the capture list.
Mining cost grew by 13.01 CPU-seconds per gigabyte of discarded redo (bootstrap 95 % interval 5.86–18.62), so
narrowing the captured tables does not reduce the main cost of CDC.

## 5. Decision table and discussion

Table 2 turns the measurements into a choice under stated constraints.

Table 2. Choice of capture mechanism by constraint

| Constraint | Choose | Evidence |
|---|---|---|
| Every writer goes through the application and the source can be changed | HYBRID | No dual write, no polling, no availability coupling; complete coverage in F11B |
| Writers bypass the application and cannot be changed | CDC, or A1 if sub-100 ms is also required | Only A1 and A3 captured the bypassing batch (F11) |
| Sub-100 ms delivery is required | A1 | 6 ms median; cost +171 % redo and the F8 coupling |
| Database overhead must be near zero | CDC | +0.7 % redo, not distinguishable from control |
| Kafka Connect and Debezium cannot be introduced | Outbox (A2) | No new infrastructure; +110 % redo, 200 ms polling |

Two results matter most for a bank. First, writer coverage depends on whether every writer can be made to use
the outbox contract, which is a question of organisation and change control rather than of architecture.
Second, the trigger is the only mechanism in which a defect in the observing path stopped business
transactions. The limits are those of the set-up: a single containerised instance with small redo logs, a
synthetic workload, five repetitions and no throughput-ceiling test. All figures are relative comparisons
between modes and are not predictions for production systems.

## 6. Conclusion

On one workload and under one fault matrix, the four common ways of capturing events from an Oracle table
differ less in whether they lose events in normal operation, where none did, than in what they cost the
database, which writers they see and whether their failure can stop the business transaction. These
properties, not latency alone, should decide the choice, and an event pipeline should be validated by
reconciling content against an independent record. The harness, configuration and fault scripts allow the
comparison to be repeated on other systems.
