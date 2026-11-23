# INTRODUCTION

> Draft v1 (2026-11-10). Items marked **[CONFIRM]** need the advisor's or the author's decision;
> **[CITE]** marks where a verified source from `references.bib` must be attached in Chapter 1.

**Relevance.** Banks run their core processes on relational databases that were designed to store
the current state, not to explain how a process reached it. Managers, auditors and risk teams need
the opposite view: a reliable stream of state changes from which they can see where a process
waits and who holds it. Turning every committed state change into an event is therefore a
precondition of process observability. It is also a hard reliability problem. An event pipeline
can silently lose or distort a state change, and a bank has little tolerance for an observability
mechanism that slows or stops the business transaction it observes; event-based backends in finance are expected to deliver every event and keep a record of it
[@coenen2020; @mohammad2025]. Banks also run many
systems that cannot be rewritten, so the choice of how events are generated has real operational
and financial consequences.

**Problem statement.** Four ways of generating events from an Oracle-backed transaction table are
in common use: a database trigger writing to a queue, an application-level transactional outbox,
log-based change data capture (CDC), and a combination of the outbox with a log-based relay. They
are usually compared qualitatively or by throughput and latency
[@schmidt2015; @dobbelaere2017; @andreakis2020]. What is missing is a
controlled comparison of what each mechanism does to **completeness of the event stream, to the
business transaction it observes, and to the database that hosts it**, followed by a rule that
links the measurements to stated business constraints. Without it, the choice is made on opinion.

**Object and subject of the research.** The object is event generation from relational transaction
processing in bank operations. The subject is the choice among four capture mechanisms under
business constraints (event completeness, writers that bypass the application, tolerance for
failure of the capture path, latency requirement, infrastructure and operating cost), and the use
of the resulting event log to locate waiting time in a business process.

**Aim.** To select and validate, against business constraints, an event-capture method for
Oracle-backed bank transaction processing, and to demonstrate on a synthetic credit process how a
complete stage-event log separates queue time from working time.

**Objectives.**
1. To review the literature on event capture, the transactional outbox, log-based CDC and process
   analysis from event logs, and to state the gap.
2. To derive decision criteria from business constraints and define measurable metrics for them.
3. To design and implement four capture mechanisms, with two baselines, on one common transaction
   workload.
4. To build a reproducible experiment harness with reconciliation against an independent ground
   truth and eleven fault-injection cases.
5. To evaluate the mechanisms experimentally (175 archived cells), test the predefined claims and
   derive a decision table from the results.
6. To apply the chosen event log to a synthetic credit-application process, to separate queue,
   staff, customer, external and committee time, and to state what the demonstration does not prove.

**Hypotheses.** Recorded in the thesis plan of 4 September 2026 (dated and kept in the repository history; the falsification condition of H2 was fixed before its data existed):
H1 — publication without a transactional outbox loses events under crash and broker faults, while
trigger/AQ, outbox and CDC do not; H2 — the database cost of LogMiner-based CDC grows with the
volume of redo it scans, not with the volume it captures; H3 — a hybrid of the outbox with a
log-based relay outperforms each pure mechanism on a weighted criteria model under two stated
assumptions (application-exclusive writes, modifiable source). Outcomes are reported in
Chapter 3 and the Conclusions, including the predictions that were refuted.

**Methods.** Controlled experiments on a containerised Oracle–Kafka–Debezium environment; a
workload generator with a fixed rate; five interleaved repetitions per mode with rotated order;
reconciliation of every delivered event against a ground-truth table written inside the business
transaction; exact permutation tests and one-sided upper bounds for zero-loss cases; fault
injection; and interval analysis of stage-transition timestamps for the credit process.

**Scientific novelty.** (1) A controlled, fault-injected quantification of event loss, database
cost and availability coupling for four capture mechanisms on one workload, with the falsification
conditions fixed before the data existed. (2) The result that a writer bypassing the application
makes outbox-based mechanisms miss 69 % of the batch while trigger and CDC miss none, so that
writer coverage is an organisational property, not an architectural one. (3) The demonstration that
event counts, connector health and lag can all report success while two thirds of the delivered
messages are empty, so that reconciliation on a semantic key is required. (4) Three fault-matrix
predictions were refuted (transient broker loss, archive purge, long transaction), and one claim of
the analysis document (that a log-based relay lowers the hybrid's latency) was retracted; all are
reported as results.

**Practical value.** A decision table that maps business constraints to a capture mechanism, an
openly stated cost picture (code volume, dependencies, infrastructure, defects, availability
coupling), a runnable harness and configuration, and a method for separating queue from working
time in a stage-event log that can be applied to other processes by replacing rows in a stage table.

**Scope and limits.** The thesis is not a general performance study of Oracle, Kafka or Spring;
it does not study event consumption or stream processing; it does not formally verify delivery
semantics; and it is not a production deployment. All performance figures are relative comparisons
between modes under identical conditions on a single-instance container environment and are not
predictions for RAC or Exadata. Zero observed loss is reported as an upper bound. The transaction
workload and the credit process are **synthetic**, because real bank data may not be used;
mechanism measurements (latency, redo, loss, fault effects) were taken on a real running system.
Credit-process percentages describe the model, not any bank. No business-improvement experiment was
performed; the bank queue is identified as a candidate for improvement, not as a proven result.
Security risk was not measured separately. The final cost grade is a judgement made from measured
components.

**Approbation of the results.** The experimental part was carried out during an internship at EPAM
(2 September – 23 October 2026). The results were reviewed by the technical mentor (Izzet Mustafayev) in
September 2026 and presented to the scientific advisor (Viacheslav Kolbasin) on 28 September 2026; a
recorded practical demonstration of the comparison and the credit-process dashboards was sent to the
internship coordinators, the mentor and the advisor in October 2026; the comparison dashboard is publicly
available on GitHub Pages; and a short paper based on Chapters 2 and 3 has been prepared for publication.

**Structure of the thesis.** Chapter 1 reviews the literature and states the gap. Chapter 2 gives
requirements, the four mechanisms, the system architecture and the experimental methodology.
Chapter 3 reports the experimental results and the decision table. Chapter 4 applies the event log
to the synthetic credit process. The Conclusions answer each objective. The appendices contain
configurations, fault-injection commands and listings.
