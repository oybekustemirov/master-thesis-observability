# CONCLUSIONS

> Draft v1 (2026-11-16). Starts on a new page; numbered points (Polozhenie §3.7). Each point answers an
> objective of the Introduction. Figures are those of Chapters 3 and 4.

1. **Literature and gap (objective 1).** Research on observability of distributed systems and on
   change data capture is extensive, but event generation from a relational transaction table is
   documented mostly qualitatively or by throughput and latency. A controlled measurement of event loss
   under injected faults, and of the effect of the capture mechanism on the business transaction and the
   host database, was not found in the sources reviewed in Chapter 1.

2. **Criteria (objective 2).** Business constraints (completeness, usable content and order, tolerance for
   failure of the capture path, writers outside the application, database cost, latency, and build and
   operating effort) were turned into measurable criteria and metrics, with zero loss reported as an upper
   bound and matching on a semantic key instead of counting.

3. **Mechanisms (objective 3).** Four capture mechanisms and two baselines were implemented on one common
   workload: trigger with Oracle AQ, application-level transactional outbox, log-based CDC with Debezium,
   and an outbox with a log-based relay. They differ in one place, what is added inside the business
   commit: a trigger step (A1), an outbox row (A2, HYBRID) or nothing (A3).

4. **Harness (objective 4).** A reproducible harness runs one archived cell per command, reconciles every
   delivered event against a ground truth written inside the business transaction, and injects eight
   fault types. The study produced 175 archived cells and about 720,000 transitions. The harness also
   exposed defects in its own subject and in itself, which were corrected before the reported results.

5. **Experimental results (objective 5).**
   1) Delivery latency (median) is 6 ms for A1, 128 ms for A2, 3,362 ms for A3 and 3,186 ms for HYBRID, a
      factor of 560; redo amplification runs in the opposite direction: +171.4 %, +110.4 %, +0.7 % (not
      significant) and +84.0 %.
   2) No mechanism lost events in clean running (below 33.5 ppm at 95 % confidence).
   3) A writer bypassing the application was missed by the outbox and by the hybrid (69.0 % of the batch)
      and fully captured by the trigger and by CDC; the hybrid's coverage is complete when every writer
      uses the shared procedure.
   4) A defect in the trigger's capture package made 40.0 % of test payment requests fail and cut
      throughput by 66 %; the other mechanisms were not affected in the tests.
   5) Three fault predictions were refuted (transient broker loss, archive purge, long transaction), and a
      claim that the log-based relay lowers the hybrid's latency was retracted.
   6) CDC's database cost rises with the redo it scans, 13.0 CPU-seconds per gigabyte of discarded redo
      (95 % interval 5.86–18.62); the scope-lever experiment is inconclusive.
   7) A CDC pipeline can deliver matching counts and a healthy connector while two thirds of messages are
      empty; reconciliation on content is required.
   8) A decision table links constraints to a mechanism (Table 3.8).

6. **Application (objective 6).** On a synthetic credit process of 5,000 applications and 40,127 stage
   events, three timestamps per stage separate queue from working time and from customer, external and
   committee waiting. In the model about 1.9 % of elapsed time is staff work and 35.5 % is bank queue;
   underwriting has a median queue of 25.5 h against 1.9 h of work. A traced application and a role-level
   staff view show who held a case and for how long.

7. **Hypotheses.** H1 is supported with a stated statistical limit; H2 survived its pre-registered
   falsification condition; H3 is not established as stated.

8. **Significance and limits.** The thesis gives a measured basis for choosing an event-capture mechanism
   under constraints, a runnable harness and configuration, and a method for locating waiting in a stage-
   event log. The figures are relative comparisons on a single-instance containerised system with small
   redo logs; the workload and the credit process are synthetic, so the credit percentages describe a model
   and not a bank; no business-improvement experiment was performed; security risk and the throughput
   ceiling were not measured; the effort grade is a judgement from measured components.

9. **Further research.** (a) measure the throughput ceiling and larger redo configurations, and repeat on
   RAC; (b) test a fault in the outbox writer analogous to F8, and security as a separate cost component;
   (c) test longer outages and larger transactions for CDC; (d) evaluate a weighted decision model with
   institution-specific weights; (e) apply the credit-process method to permitted real process data and test
   an intervention on the queue before and after; (f) extend the capture comparison to other database
   systems.
