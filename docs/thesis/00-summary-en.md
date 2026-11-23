# SUMMARY

> Draft v1 (2026-11-16). Order follows Polozhenie §3.2.3; items without data are omitted but the order is
> kept. Fill the volume line at the final edit. Key words are in alphabetical order.

**Volume of the explanatory note:** PAGES_TOTAL pages, 8 figures, 22 tables, 3 appendices, 58 sources cited.

**Object of research.** Event generation from relational transaction processing in bank operations: how a
state change of a business transaction in an Oracle database becomes a reliable event, and how the event
log can show where time is lost in a business process.

**Aim and objectives.** The aim is to select and validate, against business constraints, an event-capture
method for Oracle-backed bank transaction processing, and to demonstrate on a synthetic credit process how a
complete stage-event log separates queue time from working time. Objectives: to review the literature and
state the gap; to derive criteria from business constraints; to implement four mechanisms on one workload; to
build a reproducible harness with ground-truth reconciliation and fault injection; to evaluate the
mechanisms and derive a decision table; to apply the event log to a synthetic credit process.

**Methods, software and technical means.** Controlled experiments with five interleaved repetitions per
mode; reconciliation against a ground-truth table written inside the business transaction; exact
permutation tests and one-sided upper bounds; eight fault-injection cases; regression with a bootstrap
interval; interval analysis of stage timestamps. Oracle AI Database 26ai Free, Apache Kafka 4.1 (three
brokers), Debezium 3.5.2, Java 21 with Spring Boot, k6, Python, Docker.

**Results and elements of novelty.** 175 archived experimental cells (about 720,000 transitions). Median
delivery latency is 6 ms (trigger with AQ), 128 ms (outbox), 3,362 ms (CDC) and 3,186 ms (hybrid); redo
amplification is +171.4 %, +110.4 %, +0.7 % (not significant) and +84.0 %. A writer bypassing the
application was missed by the outbox and the hybrid (69.0 %) and captured by the trigger and CDC. A capture
defect in the trigger made 40.0 % of test payment requests fail. CDC cost grows with the redo it scans
(13.0 CPU-s per GB of discarded redo). A CDC run showed matching counts with two thirds of messages empty.
Three fault predictions were refuted and one claim was retracted. A decision table maps constraints to a
mechanism.

**Characteristics and indicators.** Implementation volume 591, 468, 175 and 253 lines of code for the four
mechanisms; zero to two added dependencies; the CDC variant needs no change of the application.

**Implementation.** The system is implemented as a reproducible experimental stack with configuration and
harness; it is not a production deployment.

**Relation to other research.** The work follows research that measures the overhead of observability
mechanisms and complements studies of change data capture that report functionality and throughput.

**Field of application and recommendations.** Choosing an event-capture mechanism for core banking systems
with legacy writers; analysing stage-event logs of business processes such as credit applications. Where
writers bypass the application, CDC or the trigger should be used; where every writer can be modified, the
hybrid; where sub-100 ms delivery is required, the trigger, accepting its availability coupling.

**Significance.** A measured, falsifiable basis for the choice of an event-capture mechanism and a method
for locating waiting time in a business process.

**Conclusions and further research.** Results are relative comparisons on a single-instance system, with a
synthetic workload and a synthetic credit process; no business improvement was tested. Further work:
throughput ceiling, security as a cost component, longer outages, other databases, and application to
permitted real process data with an intervention test.

**Key words:** availability coupling; business process analysis; change data capture; Debezium; event-based
observability; fault injection; Oracle; transactional outbox.

---

**Statement of authorship and publication (separate sheet).** I confirm that this master's thesis was
carried out independently. An AI coding assistant (Claude Code) was used as an auxiliary tool for
implementation, experiment automation, analysis scripts and drafting of documents, including the text of
this thesis. The problem definition, the experiment design, the decisions on what to measure and how to
interpret it, and the conclusions are my own; I checked every result and the final text. I
agree to its publication in the open-access electronic archive.

Oybek Ustemirov      Date: ___________   Signature: ___________
