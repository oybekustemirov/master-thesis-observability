# CHAPTER 2. REQUIREMENTS, SYSTEM ARCHITECTURE AND RESEARCH METHODOLOGY

> Draft v1 (2026-11-12). Assembled from `event-generation-approaches.md`, `implementation-environment.md`,
> `experiment-harness.md`, `synthetic-dataset.md`, `code-tour.md` and the live configuration. Figure and
> table numbers are provisional. **[FIGURE]** = a diagram still to be exported from the repository sources.
> **[VERIFY]** = value to re-read in the source before submission.

## 2.1. Requirements and assumptions

The comparison is conditional on the properties of the target system. They are stated as assumptions
(Table 2.1) so that a reader can invalidate a conclusion by invalidating its premise.

Table 2.1. Assumptions of the study

| # | Assumption | Consequence if false |
|---|---|---|
| A-1 | The studied transaction class ("A1") is customer-visible funds movement, with high availability requirements and a duty to reconstruct every state transition | If A1 is less critical, the weight of reliability falls and the cheapest mechanism becomes admissible |
| A-2 | Oracle is the system of record; a transaction is real only if its local Oracle transaction commits; no distributed (XA/2PC) transaction spans Oracle and the broker | With XA across resource managers the transaction-boundary analysis must be extended |
| A-3 | Not all writes to the core tables come from the application: legacy PL/SQL batch, end-of-day jobs, data-fix scripts and vendor modules also change state | If every write goes through the application, the outbox loses its main weakness |
| A-4 | Oracle runs in ARCHIVELOG mode with FORCE LOGGING | Without ARCHIVELOG log-based CDC is impossible; without FORCE LOGGING it silently misses NOLOGGING operations |
| A-5 | Kafka is the event backbone; consumers are observability, fraud, reconciliation and analytics systems and are not participants in the banking transaction | If a consumer participates in the transaction, at-least-once delivery with idempotence is not sufficient |
| A-6 | Application and database are operated by separate teams with separate change control | If one team owns both, implementation and maintenance effort fall |

**Delivery semantics.** None of the four mechanisms gives end-to-end exactly-once delivery. All give
at-least-once delivery to the bus; the exactly-once *effect* is obtained by making consumers
idempotent on a stable event identifier. Kafka's exactly-once guarantee covers idempotent and transactional writes into the broker and
read-process-write cycles inside Kafka [@kafka2026]; it does not extend back to the database that produced the
change or forward to an external consumer, and what such a guarantee means depends on which event it counts
[@trofimov2019; @andreakis2026]. A naive form of the application-level
approach, which publishes directly from the application, degrades to at-most-once and is retained only as
a refuted baseline.

**Business requirements and the criteria derived from them.** The requirements that follow from A-1 to
A-6 are turned into measurable criteria (Table 2.2). This link — requirement, criterion, metric — is
what allows Chapter 3 to end with a decision table rather than a ranking by a single number.

Table 2.2. From business requirement to measured criterion

| Business requirement | Criterion | Metric (Section 2.2) |
|---|---|---|
| Every state change is recorded | Completeness | Loss rate (upper bound), phantom events |
| The record is usable | Content correctness and order | Content reconciliation on a semantic key, ordering violations, duplicates |
| Observing must not stop business | Availability coupling | Failure rate of business requests under a fault in the capture path |
| Old writers cannot be changed | Writer coverage | Loss when a writer bypasses the application |
| The core database is shared | Database cost | Redo bytes per transition, extra commits, effect on request latency, CPU for discarded redo |
| Some consumers need speed | Delivery latency | End-to-end latency percentiles |
| The mechanism must be affordable to build and run | Implementation and operating effort | Lines of code, dependencies, infrastructure, defects met, redeploy need |

## 2.2. Evaluation metrics

Each run produces one row of metrics (Table 2.3). All metrics are computed from archived raw data, so
that any figure in the thesis can be traced back to the files that produced it.

Table 2.3. Metrics produced per run

| Metric | Definition | Source |
|---|---|---|
| missing | Committed transitions never delivered | ground truth minus sink |
| phantom | Delivered transitions that were never committed | sink minus ground truth |
| loss rate (ppm) | missing / ground-truth transitions | derived |
| loss upper bound | 3/n (rule of three, 95 %) when no loss is observed | derived |
| duplicate rate | (delivered − distinct) / distinct | sink |
| ordering violation rate | share of transactions delivered out of state order, judged by Kafka partition and offset | sink |
| latency p50/p95/p99 | Kafka record time minus commit time | joined |
| redo per transition | change in the instance's "redo size" counter divided by committed transitions | database statistics |
| extra commits, CPU, log-file sync | database cost counters | database statistics |
| request latency and throughput | client-observed p95/p99 and achieved TPS at the service boundary | load generator |

**Reporting zero loss.** With no observed loss the correct claim is an upper bound, not zero. With n
independent trials and no loss, the 95 % upper bound on the loss probability is approximately 3/n; for
about 90,000 pooled transitions per mode it is below 33.5 parts per million.

**Reconciliation key.** Events are matched to the ground truth on (transaction id, new status). It is the
only key available in every mode, because wrapper events carry an event sequence but no log position,
CDC events carry a log position but no event sequence, and queue messages carry both in a different
shape. A transition is uniquely identified by the transaction and the status it reached, because a
transaction enters each status at most once.

**Why reconciliation on content is required.** Counting events is not sufficient (Section 3.4 shows an
experiment in which all counts matched while two thirds of the messages were empty). Every delivered
message is therefore matched on a semantic key, not only counted.

## 2.3. The four capture mechanisms

The comparison separates two questions that are often mixed. **Axis 1 — atomicity:** where is the event
created relative to the business transaction boundary? **Axis 2 — semantics:** how much business meaning
does the raw output carry?

[FIGURE 2.1 — transaction boundary: trigger and outbox join the transaction; log mining derives events
from the redo the commit itself produced; a post-commit send from the application is the dual write. Source:
`event-generation-approaches.md` §0.2 and the mechanism diagram in `docs/mechanism-comparison.html`.]

**A1 — Trigger and Oracle Advanced Queuing (AQ).** A compound trigger on the transaction table buffers
row changes and emits one event per statement; a PL/SQL package builds the JSON payload and enqueues it
in an AQ queue with visibility ON_COMMIT, so the message becomes visible exactly when the business
transaction commits and disappears if it rolls back. A bridge process dequeues messages in batches and
publishes them to Kafka, committing the queue session only after the broker has acknowledged the batch.
The trigger has deliberately no exception handler: a swallowed error would silently drop an event, so a
defect in the capture path fails the business statement. This is the availability coupling measured by
fault F8.

**A2 — Application-level transactional outbox.** The application writes the event into an outbox table in
the same database transaction as the business change, through a Spring AOP aspect whose order is set so
that it runs inside the transaction; the writer requires an existing transaction (propagation MANDATORY)
and so cannot perform a dual write. A relay polls unpublished rows every 200 ms, claims a batch of up to
500 rows in event order, publishes it to Kafka and marks the rows as published. Two naive variants, B1
(publish directly during the transaction) and B2 (publish after commit), are kept as refuted baselines.

**A3 — Log-based CDC.** Debezium reads the Oracle redo log through LogMiner and publishes row changes to
Kafka. Nothing is added to the business transaction and no application code changes. ALL-column
supplemental logging is required on the captured table; without it UPDATE events lose their unchanged
columns (Section 3.4).

**HYBRID — outbox with log-based relay.** The application (and PL/SQL batches through a shared procedure)
writes the outbox row inside the transaction, as in A2, but a Debezium connector with the outbox event
router reads the outbox table from the redo log instead of the application polling it. The relay's
polling query disappears from the database; coverage depends on every writer using the shared
procedure.

Table 2.4. What each mechanism adds inside the business commit and after it

| | A1 trigger+AQ | A2 outbox | A3 CDC | HYBRID |
|---|---|---|---|---|
| Added inside the commit | trigger + AQ enqueue | outbox row insert | nothing | outbox row insert |
| After the commit | bridge dequeues batch | relay polls table | Debezium mines redo | Debezium mines outbox redo |
| Application code changed | no (database objects) | yes | no | yes |
| Writers outside the application visible | yes | no | yes | no (unless they call the shared procedure) |
| Raw output | enrichable row change | named business event | physical row change | named business event |

## 2.4. Architecture of the experimental system

**Components.** The system (Figure 2.2) consists of a Spring Boot service implementing the transaction
workload and the capture code, an Oracle database, a three-broker Kafka cluster, Kafka Connect with
Debezium, and supporting services (schema registry, monitoring). The application runs outside the
container network so that the fault harness can kill it (fault F1); the database and brokers run in
containers.

[FIGURE 2.2 — topology: load generator → service → Oracle → (LogMiner/AQ) → Connect/Debezium → Kafka;
source: `implementation-environment.md` §1.]

Table 2.5. Experimental environment

| Item | Value |
|---|---|
| Database | Oracle AI Database 26ai Free 23.26.3, CDB FREE with PDB OBSVPDB, ARCHIVELOG, FORCE LOGGING |
| Instance sizing | SGA 1.5 GB, PGA target 512 MB, 200 processes; redo log 2 groups × 10 MB (image default) |
| Message bus | Apache Kafka 4.1, three brokers in KRaft mode, replication factor 3, min.insync.replicas 2, unclean leader election off |
| CDC | Debezium 3.5.2 on Kafka Connect, LogMiner, online-catalog strategy |
| Application | Java 21, Spring Boot 4.1 |
| Load generator | k6, constant arrival rate |
| Host | single machine, Intel Core i7-14700, under WSL2 (28 vCPU, 31 GB RAM visible to WSL2) |

**Mode switch.** A single enumeration defines eight experiment modes: two baselines (OFF, BASELINE_GT),
three application-level variants (B1, B2, B3), the trigger mechanism (AQ), CDC and HYBRID. A startup
component puts the database into exactly the state the active mode needs: it enables or disables the two
triggers and, per mode, switches ALL-column supplemental logging on the one table that mode captures and
off elsewhere. Supplemental logging is switched per mode because it makes Oracle write the whole row on
every UPDATE; leaving it on permanently would charge the cost of CDC to every other mechanism. The
business service itself is identical in all modes, so that any measured difference comes from the
capture mechanism.

**Database objects.** The business state machine (`TXN_A1`, `LEDGER_ENTRY`), the control table
(`GROUND_TRUTH`), the outbox and its shared publishing procedure, the AQ queue objects and the trigger
package are created by versioned migrations; both triggers are created disabled.

**Configuration of the capture components.** The CDC connector reads only the captured table, takes no
initial data snapshot, uses the online catalog strategy, a transaction retention of 180 s, and a
heartbeat of 1 s that keeps the offset advancing. The hybrid connector reads the outbox table through the
outbox event router and deliberately does not override the record timestamp (Section 3.4). The AQ bridge
dequeues up to 500 messages with a 500 ms receive timeout in one session; the outbox relay claims up to
500 rows every 200 ms; both relays batch in the same way, so that they differ only in where they read
from. The complete configuration is in Appendix A.

## 2.5. Workload and synthetic data

**No production data are used.** The decision is made on information-security grounds. It also improves
the experiment: the generator and its parameters ship with the thesis, so the dataset can be regenerated
exactly; the load is held constant across modes; and destructive faults (purging archives, breaking a
trigger) can be applied. No personal data of any kind are generated: customers have a reference, a
segment, a branch code and a risk rating, and there are no names, addresses or identity numbers.

Table 2.6. Synthetic data parameters (assumptions, not measurements)

| Parameter | Value |
|---|---|
| Customers / accounts | 50,000 / 84,035 |
| Segment mix | retail 88 %, SME 10 %, corporate 2 % |
| Channel mix | mobile 55 %, web 25 %, ATM 10 %, branch 7 %, API 3 % |
| Terminal outcome | processed 96 %, rejected 4 % |
| Amount | log-normal per segment |
| Random seed | 20260902 (deterministic) |

`TXN_A1` stores account numbers rather than foreign keys, both because counterparties in a payment
system often belong to another institution and because a foreign key would add constraint checks to every
insert and distort the cost being measured.

**Load.** One workload iteration is one complete transaction lifecycle: initiated, validated, then
processed (three transitions) or rejected (two). The steady-state profile is a constant arrival rate of 50
transactions per second for 120 s, about 90,000 transitions per mode over five repetitions. Further
profiles (ramp to saturation, burst, long idle) are defined; the saturation ramp was not run.

## 2.6. Experimental design

**Control instrument.** A trigger writes every committed state transition to `GROUND_TRUTH` inside the
business transaction. Because a trigger sees all writers, the reference is independent of the
application-level pipelines under test. This costs constant overhead, so three baselines are measured:
OFF (no instrumentation), BASELINE_GT (control instrument only) and the mode under test. The reported
cost of a mode is mode minus BASELINE_GT; the apparatus cost, BASELINE_GT minus OFF, is reported
separately (about +0.27 ms at request p95 and no detectable redo).

**Matrix.** Eight modes, five repetitions each, 50 TPS, 120 s. Repetitions are interleaved (repetition 1
of every mode, then repetition 2, and so on) and the mode order rotates by repetition, so that no mode is
confounded with the time of day or with a fixed cold-cache position. A settings stamp prevents a resumed
matrix from silently mixing incomparable cells. In total, 175 archived cells were produced: 40
steady-state, 63 fault, 36 corrected fault reruns and 36 for experiment C2.

**One cell.** A single script performs the same steps for every mode: stop the previous application,
reset the workload while keeping the reference population, recreate the Kafka topic, start the
application in the mode, register the connector if needed and confirm by a heartbeat that it is
streaming, snapshot database counters, run the load (injecting a fault at a scheduled time), revive the
application if a fault killed it, wait until the pipeline has drained, snapshot the counters again,
export the ground truth and the topic, reconcile, and archive. Draining is decided by completeness (the
backlog in the database is zero and the topic holds at least the committed transitions), not by a fixed
sleep, because a fixed sleep either wastes time or truncates a slow pipeline, and truncation would be
scored as loss.

**Statistics.** Differences between modes are tested with an exact two-sided permutation test on the
Mann–Whitney statistic, because with n = 5 per group a normal approximation is not valid; the smallest
attainable p is 2/252 = 0.0079, and this floor is reported. Reliability is pooled across repetitions
before bounding. Cost of CDC against the volume of discarded redo is estimated by regression with a
bootstrap interval; the falsification condition was fixed before the data existed.

**Fault matrix.** Faults are chosen so that each discriminates between mechanisms.

Table 2.7. Fault-injection cases

| Fault | Action | Mechanism it discriminates |
|---|---|---|
| F1 | kill the application process under load, restart | publish-before-durable (B1, B2) |
| F2 | stop two of three brokers for 90 s | direct publication versus durable backlog |
| F3 | stop Kafka Connect for 120 s | CDC recovery and replay duplicates |
| F4 | stop Connect, force 10 log switches, delete all archived logs, restart | CDC permanent loss |
| F5 | hold a 5,000-row transaction open for 240 s, longer than the 180 s retention | CDC silent discard |
| F8 | replace the capture package body with a broken one | availability coupling of the trigger |
| F11 | batch of 20,000 transactions written directly in PL/SQL, not through the application | writer coverage |
| F11B | the same batch, writing through the shared outbox procedure | the other side of the hybrid's assumption |

Fault cases are run three times for 180 s with the fault injected at 60 s. After a fault that kills the
application, it is revived and allowed to drain, so that events that were durable but not yet delivered
are not scored as lost.

## 2.7. Threats to validity

* **Single-instance containerised environment.** Absolute figures are not predictions for RAC or Exadata;
  all comparisons are relative between modes under identical conditions.
* **Small redo logs.** The instance runs two 10 MB redo groups (image default), which switch frequently
  under write-heavy modes and produce checkpoint waits. Every mode runs against the same configuration,
  so relative comparisons hold, but absolute redo percentages are specific to a small-redo instance.
* **Synthetic workload.** Distribution parameters are assumed, not measured; there is no customer
  behavioural correlation and balances are not maintained. This limits absolute realism, not the
  relative comparison between modes.
* **Five repetitions.** Large effects are clear; small ones (for example the CDC redo change) are reported
  as not significant; the smallest attainable p-value is 0.0079.
* **Throughput ceiling not measured.** The saturation profile was not run.
* **Cost grade.** Lines of code, dependencies, infrastructure and defects are measured; the final grade
  is a judgement from them. Security risk was not measured separately.
* **Instrument defects.** The harness found defects in its own subject and in itself (for example an
  analysis in which two regressors were identical). They were corrected, and the corrected results are
  the ones reported; one related experiment is reported as inconclusive.

## 2.8. Summary of the chapter

The chapter defined the assumptions and criteria, the four mechanisms and what each adds inside the
business commit, the architecture and configuration of the experimental system, the synthetic data, and
the design of the experiments: a control instrument written inside the transaction, three baselines,
interleaved and rotated repetitions, reconciliation on a semantic key, exact permutation tests and a
fault matrix. Chapter 3 reports the results obtained with this design.
