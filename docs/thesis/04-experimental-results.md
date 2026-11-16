# CHAPTER 3. EXPERIMENTAL RESULTS AND DECISION TABLE

> Draft v1 (2026-11-12). All figures come from `empirical_comparison_results.md`, `fault-matrix-results.md`
> and the archived raw data in `results/`. Table numbers are provisional. **[FIGURE]** = chart still to be
> drawn from `results/summary.csv`. **[CONFIRM]** = a wording decision for the author and the advisor.

## 3.1. Data and presentation of results

The results rest on 175 archived experimental cells: 40 steady-state cells (eight modes, five repetitions
each, 50 transactions per second for 120 s), 63 fault cells, 36 corrected fault reruns and 36 cells of
experiment C2. Each steady-state mode processed roughly 90,000 state transitions. Unless stated otherwise,
every figure is a median across five runs, and every cost is reported against the control mode that
carries only the ground-truth instrument (BASELINE_GT). The four mechanisms are denoted A1 (trigger and
AQ), A2 (application outbox, variant B3), A3 (log-based CDC) and HYBRID (outbox with log-based relay). All
modes sustained 45.6 transactions per second against the 50 TPS target, so none was the bottleneck at the
tested load; the throughput ceiling was not measured.

## 3.2. Clean running: latency, database cost and loss

**Latency.** End-to-end latency, measured from the commit to the arrival of the record in Kafka, differs
by a factor of 560 between mechanisms (Table 3.1).

Table 3.1. End-to-end latency

| Percentile | A1 trigger+AQ | A2 outbox | A3 CDC | HYBRID |
|---|---|---|---|---|
| p50 | 6 ms | 128 ms | 3,362 ms | 3,186 ms |
| p95 | 13 ms | 231 ms | 6,751 ms | 5,804 ms |
| p99 | 1,017 ms | 1,279 ms | 8,177 ms | 7,539 ms |

The ordering follows from where each mechanism sits relative to the commit. The AQ bridge blocks in a
dequeue call and is woken by the enqueue, so there is no polling interval to wait through. The outbox
relay asks repeatedly; with a 200 ms poll a row waits on average half an interval, so about 100 ms plus
publication, which matches the measured 128 ms. Both Debezium pipelines wait for the LogMiner mining
cycle, which is itself a poll and much slower, giving a median of 3.2–3.4 s at the default cadence.

**Database cost.** Redo amplification runs in the opposite direction to latency (Table 3.2). The fastest
deliverer is the most expensive writer, and the slowest is effectively free to the writer.

Table 3.2. Cost to the database, against BASELINE_GT

| Metric | A1 | A2 | A3 | HYBRID |
|---|---|---|---|---|
| Redo per transition | 10,515 B | 8,153 B | 3,901 B | 7,128 B |
| Redo amplification | +171.4 % | +110.4 % | +0.7 % (n.s.) | +84.0 % |
| Exact permutation p | 0.0079 | 0.0079 | 0.0952 | 0.0079 |
| Request p95, change | +1.55 ms | +1.64 ms | −0.18 ms (n.s.) | +2.37 ms |
| Extra commits per 120 s run | +6,758 | +531 | +101 | +99 |

With five repetitions per group the smallest attainable p-value is 0.0079, so the three significant
effects are at the floor of what the test can show, and the CDC change is not distinguishable from zero.
The extra commits of A1 are the bridge's own session commits, one per dequeued batch. The control
instrument costs +0.27 ms at request p95 and nothing detectable in redo.

**Loss in clean running.** No mode lost an event in clean running. Because zero is unfalsifiable from a
finite sample, the result is an upper bound: below 33.5 parts per million for A1 and below 33.3 ppm for
the other three, at 95 % confidence, after pooling the repetitions.

**Interpretation.** Speed of delivery is bought with work done inside the transaction. For a credit
process that lasts hours or days, a three-second delivery delay is not a business bottleneck; the
relevant differences are therefore completeness, writer coverage, effect on the business transaction and
cost, which are examined in the next sections.

## 3.3. Results under injected faults

**Writers that bypass the application (F11, F11B).** A batch of about 87,000 transitions was written
directly in PL/SQL without calling the application.

Table 3.3. Loss when a writer bypasses the application (F11)

| Mode | Missing / committed | Loss |
|---|---|---|
| A1 trigger+AQ | 0 / 86,990 | 0 % |
| A3 CDC | 0 / 86,994 | 0 % |
| A2 outbox | 59,983 / 86,984 | 69.0 % |
| HYBRID | 59,990 / 86,991 | 69.0 % |

The hybrid failed identically to the plain outbox, which had not been predicted. When the same batch
writes through the shared outbox procedure (F11B), the outbox recovered complete coverage in all three
repetitions, and the hybrid in two; the third hybrid repetition (71.9 %) was caused by the harness
declaring the pipeline drained while Debezium was still working through a backlog, and the drain check was
fixed to compare the sink with the committed count. The two sibling repetitions reaching exactly 0 %
identify it as an instrument artefact. The hybrid's writer coverage is therefore real, and conditional on
every writer being modified to use the shared contract.

**Failure of the capture path (F8).** The capture package was replaced by a broken body, which
invalidated the trigger. In A1 the trigger runs inside the business transaction, so the business
statement failed with it.

Table 3.4. Fault F8, mechanism A1

| Repetition | Requests | Failure rate | Throughput |
|---|---|---|---|
| 1 | 14,991 | 40.06 % | 15.4 TPS |
| 2 | 14,998 | 40.03 % | 15.4 TPS |
| 3 | 15,000 | 40.00 % | 15.4 TPS |
| clean A1 | 18,003 | 0.00 % | 45.6 TPS |

Two fifths of the test payment requests failed and throughput fell by 66 %; a defect in the observability
mechanism stopped the business function. The other three mechanisms were not affected. The result is
visible only in throughput and error rate, not in the loss column (which reads zero because nothing
committed), so a reliability study that looked only at event loss would have recorded this fault as harmless.
F8 was applied to the trigger only; the outbox write is also inside the commit, but a corresponding fault
in the outbox writer was not tested.

**Process kill under load (F1R).** After the application was revived and the pipeline drained before
export, A1, A2 (B3), CDC and HYBRID lost 0 events in all three repetitions. The naive variants lost events:
B2 in all three repetitions (one each) and B1 in two of three. The losses are small, one or two events per
run of about 9,000, as expected from a narrow window. Pooled bounds do not separate the groups
statistically, and the claim is stated as mechanistic and consistent with the observation, not as a
statistical proof. The first, uncorrected reading had made the outbox look worse than the dual write,
because events that were durable but not yet published were counted as lost while the publishing process
was dead; reviving the application and draining before export removed the artefact.

**Broker unavailability (F2).** With two of three brokers down for 90 s, no mode lost anything across
about 81,000 transitions each: producers buffered, the queue and the outbox accumulated a backlog in the
database, and the connector resumed from its committed offset.

**Archived logs purged (F4R) and long transactions (F5R).** After ten forced log switches and deletion of
all archives during a connector outage, CDC and HYBRID lost nothing (0 of 45,003 and 0 of about 44,500 in
each repetition). A transaction held open for 240 s, against a configured retention of 180 s, was
delivered in full (0 of about 78,000). The connector restarting after a short outage resumes from a log
position still held in the online logs and does not read an archive; and the retention discard did not
occur in this Debezium version. Both results hold at the tested outage and hold lengths and are not
claimed in general.

Table 3.5. Statements tested by the fault matrix

| Statement | Status |
|---|---|
| A mechanism inside the transaction sees writers the application does not | Established (F11) |
| The hybrid's coverage is conditional on modifying every writer and complete once they are | Established on both sides (F11, F11B) |
| Coupling capture to the transaction couples availability to it | Established (F8: 40.0 % of requests failed) |
| Naive wrapper variants lose events on process death; atomic patterns do not | Supported; mechanistically clean, statistically weak (F1R) |
| Transient broker loss discriminates between the mechanisms | Refuted (F2) |
| CDC loses events permanently when archives are purged | Refuted at this outage length (F4R) |
| CDC discards long transactions silently | Refuted at this hold length (F5R) |

Of seven statements, three are established, one is supported with a stated limitation and three are
refuted. Two of the refuted predictions were made in this thesis's own analysis document before the
experiments. Separately, one claim of that document, that relaying the outbox with Debezium reduces
latency, was tested in the clean runs and retracted: the hybrid arrives about 25 times later than A1; its
benefit is removal of the polling query from the database, not speed.

## 3.4. Measurement findings that change how results must be read

**A pipeline can pass every count and be wrong.** The first CDC run delivered 9,003 messages for 9,003
committed transitions. Every message was valid JSON, the connector reported RUNNING and lag was flat.
Two thirds of the messages contained default values, for example a transaction identifier "0" and an empty
reference. The captured table carried only minimal supplemental logging, so the redo record for an UPDATE
contained the changed columns and the row identifier only, and the connector filled the rest with type
defaults. INSERT events were complete; every UPDATE event was hollow. Only reconciliation against the
independent ground truth on a semantic key exposed it. After enabling ALL-column supplemental logging on the
captured table, the same run reconciled 9,003 of 9,003 with no loss, no phantom and no ordering violation.
Counting events does not measure an event pipeline.

**A configuration option can produce an impossible latency.** Configuring the outbox event router to stamp
the Kafka record with the outbox row's creation time made the hybrid report a median latency of −1 ms,
because the stamp was taken inside the business transaction. The option was removed so that every mode is
measured on produce time, and the analysis now counts negative latencies and warns when they exceed 1 %.

**p99 request latency is not usable on this rig.** The uninstrumented control produced p99 values of 6.7,
8.9, 10.2, 197.3 and 278.7 ms across five identical runs, a 40-fold spread. Differences smaller than that
are environment noise; p95 was stable and is used instead.

**Silent reordering by a query.** A first outbox claim query applied the row limit before the ordering in
Oracle, which delivered 2.6 % of transactions out of order without losing any event, so no loss metric could
detect it. Only the ordering metric did. It was corrected by a two-statement query, after which ordering
violations were zero.

## 3.5. CDC cost depends on the redo it scans (claim C2)

A common assumption is that narrowing the list of captured tables narrows the cost of CDC. Experiment C2a
tested this with the falsification condition fixed before any data existed. The captured workload and
scope were held constant while the redo written to a table outside the include list was varied across
levels, each with the connector present and absent; mining cost was the difference.

Table 3.6. Mining cost against discarded redo

| Discarded redo | Mining cost |
|---|---|
| 0.000 GB | 4.5 s |
| 0.364 GB | 11.2 s |
| 0.728 GB | 13.4 s |
| 1.469 GB | 24.3 s |

The fitted slope is 13.01 CPU-seconds per gigabyte of discarded redo (95 % bootstrap interval 5.86–18.62),
and the fit is close to linear. At the highest admissible level, 79 % of the database-side capture cost was
spent reading redo that never became an event. The mechanism is that LogMiner reads redo sequentially and
applies the table filter after reconstruction. CDC is cheap inside the transaction and expensive in the
instance: a different budget line, not an absent one. A fifth level was excluded by the admissibility rule
fixed in advance, because at 2.85 GB discarded the connector delivered only 30 % of committed events within
the settle window. The companion experiment C2b, which would have tested the scope lever directly, is
**inconclusive**: its control failed, since the two arms ended 52 % apart in total redo. Only C2a is claimed.

## 3.6. Implementation and operating effort

Effort is reported as measured components, followed by a judged grade.

Table 3.7. Implementation effort

| Component | A1 | A2 | A3 | HYBRID |
|---|---|---|---|---|
| Lines of code (measured) | 591 | 468 | 175 | 253 |
| Added dependencies | 2 | 0 | 0 | 0 |
| Required infrastructure beyond Oracle | none | none | Kafka Connect + Debezium | Kafka Connect + Debezium |
| Environment defects met while building | 6 | 3 | 5 | 4 |
| Grade (judgement from the rows above) | high | medium | low–medium | medium |

The 175 lines of A3 are configuration and a registration script, with no application source code; it is
the only mechanism that does not touch the existing application. Operating costs outside implementation are
reported where they were measured: availability coupling (F8), extra infrastructure, writer coverage and
database cost. Redeployment needs follow from the design: A1 changes database objects only, A2 and HYBRID
change the application, A3 changes neither. Security risk was not measured separately, and the grade is a
judgement, not a measurement.

## 3.7. Decision table

Table 3.8 turns the measurements into a choice under stated constraints.

Table 3.8. Choice of capture mechanism by constraint

| Constraint | Recommended | Evidence |
|---|---|---|
| Every writer reaches the table through the application and the source can be modified | HYBRID | No dual write, no polling load, no availability coupling; F11B complete coverage |
| Writers exist that bypass the application and cannot be modified | CDC, or A1 where sub-100 ms latency is also needed | Only A1 and A3 saw 100 % of the bypassing batch (F11) |
| Sub-100 ms delivery is a hard requirement | A1 | 6 ms median; cost +171 % redo and the F8 coupling |
| Database overhead must be near zero | CDC | +0.7 % redo, −0.18 ms request p95, neither distinguishable from control; but see C2 |
| Kafka Connect and Debezium cannot be introduced | Outbox (A2) | 468 lines, no new infrastructure; cost +110 % redo, 200 ms polling |

The most consequential trade-off is availability coupling: A1 is the only mechanism in which a defect in
the capture path stopped business transactions.

## 3.8. Discussion

**Hypotheses.** H1 (naive publication loses events, atomic patterns do not) is supported (F1R), with the
stated statistical limit. H2 (CDC cost scales with scanned redo) survived its pre-registered falsification
condition (C2a); its scope arm (C2b) is inconclusive. H3 (the hybrid dominates each pure mechanism on a
weighted model under two assumptions) is **not established as stated**: no measured weighted
model was run, and the hybrid fails writer coverage when the first assumption (application-exclusive
writes) is false (F11); where both assumptions hold it combines complete coverage, no availability
coupling and lower redo than A1 and A2, but CDC has near-zero in-transaction cost and sees all writers, at
the price of latency and infrastructure.

**Relation to the business process.** The delivery latencies measured here (milliseconds to seconds) are
small against a credit process that lasts hours or days, so latency is not offered as a process-speed
result. What matters for process analysis, which relies on differences of timestamps, is that no transition
is lost or distorted, that writers outside the application are seen, and that the capture does not harm the
business transaction. These are the properties the experiments measured.

**Threats.** The limits listed in Section 2.7 apply: relative figures from a single containerised instance
with small redo logs, a synthetic workload, five repetitions, no throughput-ceiling test and an effort
grade that is a judgement.

## 3.9. Summary of the chapter

Trigger and AQ is the fastest and the most expensive for the database, and the only mechanism whose
capture defect stopped payments in the test. Log-based CDC adds almost nothing inside the transaction and
sees every writer, but is slower and its cost grows with the redo it scans. The outbox and the hybrid miss
writers that bypass the application unless those writers are changed. Three predictions about faults were
refuted, a claim about the hybrid's latency was retracted, and a CDC run showed that matching counts and a
healthy connector can hide content that is empty. The decision table links these results to constraints.
