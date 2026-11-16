# CHAPTER 4. APPLICATION: LOCATING WAITING TIME IN A CREDIT-APPLICATION PROCESS

> Draft v1 (2026-11-16). Figures are computed from the live event log (5,000 applications, 40,127 events,
> checked by the application interface and by a direct database query). **Every percentage in this chapter
> describes a synthetic model, not a real bank.** **[CONFIRM]** = decision for the author/advisor.

## 4.1. Purpose and position of the chapter

Chapters 2 and 3 selected and validated ways of capturing a state change as an event. This chapter shows
what the event log is for. It applies the log to a modelled credit-application process and demonstrates a
method: record three timestamps per stage, separate queue time from working time and from other kinds of
waiting, and compare stages and applications. The chapter does not claim to measure a real bank, and it does
not claim that any improvement has been tested.

The dependency on the earlier chapters is direct. Every duration below is the difference between two event
timestamps. If one stage transition were lost, the case would appear to have skipped a stage and the
duration of the previous stage would be silently inflated; arithmetic and charts would still look correct.
The completeness and writer-coverage properties established in Chapter 3 are therefore preconditions of the
analysis. The delivery delay of the capture mechanism (milliseconds to seconds) is negligible against the
duration of a credit process (hours to days) and is not part of the analysis.

## 4.2. The process model

The stages follow the description of retail and corporate lending in an Uzbek bank supplied by the author.
They are stored in a table, not in code, so that another bank's process is a change of rows, not of
programs. The model has ten stages on the main path and an additional rework stage (Table 4.1).

Table 4.1. Stages of the modelled credit process

| # | Stage | Type | What the case waits for |
|---|---|---|---|
| 1 | Application entry | bank staff | a credit specialist to enter the application (10–30 min of work) |
| 2 | Document waiting | customer | the applicant to supply documents |
| 3 | Scoring, credit-bureau, court-enforcement and tax checks | automated | seconds, unless a state system stalls |
| 4 | Collateral valuation | external | a valuation company (1–3 working days) |
| 5 | Underwriting | bank staff | an underwriter (1–5 bank days for collateralised and large loans) |
| 6 | Waiting for the credit committee | committee | a sitting (Tuesdays and Thursdays at 14:00) |
| 7 | Committee decision | bank staff | the decision itself |
| 8 | Insurance and notarial encumbrance | external | about one working day |
| 9 | Contract and guarantor signing | customer | the applicant and guarantors |
| 10 | Disbursement | bank staff | operations to disburse |
| — | Rework | bank staff | the committee returned the case for insufficient documents |

**Five stage types.** Most process analyses distinguish automated, working and queued time. This process
needs five, because two further kinds of waiting have different remedies. *Committee* time is waiting for a
meeting to be convened, not for a person: an application ready on Tuesday at 14:30 has missed that day's
sitting and waits until Thursday while nobody is busy. It falls only when the calendar changes, whereas
queue time falls when capacity rises. *External* time is waiting for a third party such as a valuation
company or a state register; it is neither the bank's queue nor the customer's delay.

## 4.3. Event log and metrics

Each transition of an application to a stage is one row of the event log with three timestamps: the time the
case entered the stage (`ENTERED_AT`), the time a member of staff picked it up (`PICKED_UP_AT`, empty where
nobody acts) and the time the stage was completed (`COMPLETED_AT`). The row also carries the case
identifier, the stage, the actor (an identifier and a role) and a rework flag, and is written in the same
transaction as the change of the application's state. For a stage where a person acts:

    queue time = PICKED_UP_AT − ENTERED_AT          (the case has arrived and nobody has opened it)
    working time = COMPLETED_AT − PICKED_UP_AT      (a member of staff is on this case)                (4.1)

For customer, external, committee and automated stages there is no working time; the whole interval is
attributed to the party the case waits for. The total elapsed time of an application is the span from its
first entry to its last completion in the event log. Time is assigned to one of six holders: bank queue,
bank staff working, waiting for the customer, external party, committee calendar and automated processing.
Queue is **not** charged to the employee who eventually opened the case: it expresses the capacity of the
role, not the performance of a person.

**Why the separation matters.** A single timestamp per action cannot tell "waited 25 hours in a queue" from
"worked 25 hours". Summed into one column, a staffing problem becomes an accusation against an employee.

**Case identifier.** Rework is visible only when the log follows one application through its whole path;
stage averages hide it because each pass looks normal.

## 4.4. Synthetic data

The data are generated, because real bank data may not be used. Applicants are references of the form
`CUST-000000123`; staff are an identifier, a role and a branch. No personal data of any kind are created.
The structure of the process comes from the description of Uzbek practice; the **durations and
probabilities are assumptions** calibrated to the ranges in that description, not measurements.

Table 4.2. Parameters of the generator (assumptions)

| Parameter | Value |
|---|---|
| Applications / observation window | 5,000 / 120 days |
| Product mix | microloan 55 %, mortgage 18 %, business 20 %, corporate 7 % |
| Rejected at external checks | 14 % |
| Rejected at underwriting | 8 % |
| Returned by the committee for rework | 17 % per sitting (up to three passes) |
| Document rework before checks | 20 % (up to three rounds) |
| Withdrawn by the customer | 5 % |
| External-system stall | 7 % of checks |
| Durations | log-normal, medians calibrated to the ranges in Table 4.1 |
| Calendar | queues advance in working hours (Mon–Fri 09:00–18:00); committee sits Tue and Thu at 14:00 |
| Collateral | decides whether valuation, notarial and committee stages occur |

Queues advance in working hours because otherwise queue figures would be dominated by nights and weekends
and would report a staffing problem where none exists. The committee schedule is a table, so the effect of
a different sitting frequency can be re-computed. The post-disbursement monitoring stage is defined but not
generated.

## 4.5. Results on the model

Table 4.3 gives the share of elapsed calendar time by holder over all 5,000 applications (1,139,232 hours).

Table 4.3. Whose time it is (model)

| Holder | Hours | Share |
|---|---|---|
| Bank queue (nobody touching the case) | 404,917 | 35.5 % |
| Waiting for the customer | 289,785 | 25.4 % |
| External party | 267,001 | 23.4 % |
| Committee calendar | 150,082 | 13.2 % |
| Bank staff working | 22,022 | 1.9 % |
| Automated processing | 5,424 | 0.5 % |

In the model, 1.9 % of the elapsed time is anyone at the bank working on the case. The remaining 98 % is
waiting of four kinds with four different remedies: capacity for the queue, document policy for the
applicant, procurement for external parties and a calendar decision for the committee.

**Underwriting.** It is the largest stage by total hours (237,332 h) but its median working time is 1.9 h
against a median queue of 25.5 h (Table 4.4). Making underwriters faster would act on the 1.9 %; capacity
and queue policy act on the 35.5 %.

Table 4.4. Selected stages (model)

| Stage | Type | Median queue | Median work | Total hours |
|---|---|---|---|---|
| Underwriting | staff | 25.5 h | 1.9 h | 237,332 |
| Document waiting | customer | — | 19.2 h | 226,705 |
| Collateral valuation | external | — | 68.1 h | 204,364 |
| Waiting for committee | committee | — | 41.8 h | 150,082 |
| Disbursement | staff | 15.2 h | 0.45 h | 93,246 |
| Application entry | staff | 9.5 h | 0.28 h | 81,823 |
| Rework | staff | 19.8 h | 0.67 h | 13,287 |

**Collateral rather than product decides duration.** A microloan without collateral closes in a median 4.42
days; the same product with collateral takes 11.50 days, and the three collateralised products cluster
between 13.6 and 15.1 days. A single "average application" would describe none of these populations.

**Rework.** 1,335 of 5,000 applications (27 %) had documents returned at least once. They took a median
12.57 days against 6.82 days for clean first passes, 84 % longer, and a returned application waits for the
committee again, so the calendar delay is paid twice.

**Outcomes.** 3,780 applications (75.6 %) ended in disbursement, 1,026 (20.5 %) in rejection and 194 (3.9 %)
in withdrawal. Withdrawing applicants waited about as long as successful ones (median 11.05 against 10.32
days). The collateral, rework and outcome figures were re-checked on 16 November 2026 against the database with
the analysis query `harness/sql/credit-process-analysis.sql` and agree with the values above.

## 4.6. One application traced end to end

Table 4.5 follows one application of the model, a collateralised microloan of about 21.6 million UZS that
ended in disbursement after one committee return.

Table 4.5. Application APP-20260910-0001655 (model data)

| Stage | Holder | Queue (h) | Work (h) | Other (h) | Total (h) |
|---|---|---|---|---|---|
| Application entry | staff | 0.8 | 0.5 | — | 1.3 |
| Document waiting | customer | — | — | 20.9 | 20.9 |
| Automated checks | automated | — | — | 0.1 | 0.1 |
| Collateral valuation | external | — | — | 100.2 | 100.2 |
| Underwriting | staff | 145.6 | 1.6 | — | 147.2 |
| Waiting for committee | committee | — | — | 22.5 | 22.5 |
| Committee decision | staff | — | 0.4 | — | 0.4 |
| Rework | staff | 42.3 | 1.1 | — | 43.4 |
| Waiting for committee (repeat) | committee | — | — | 4.2 | 4.2 |
| Committee decision (repeat) | staff | — | 0.6 | — | 0.6 |
| Insurance and notary | external | — | — | 20.1 | 20.1 |
| Contract signing | customer | — | — | 22.4 | 22.4 |
| Disbursement | staff | 48.4 | 1.0 | — | 49.4 |
| **Total** | | | **5.3** | | **432.8 (18.0 days)** |

Staff worked 5.3 hours of 432.8, or 1.2 %. Underwriting alone holds the case for 6.1 days, of which the
underwriter works 1.6 hours. The committee's return adds a rework pass and a second wait for the committee.
This view lets a manager, or an auditor, see who held the case at each step.

## 4.7. Staff view

Aggregating the same log by employee gives a manager's view of 95 members of staff in four roles
(Table 4.6). The comparison is made within a role only: ranking an underwriter against an operations
clerk measures the job, not the person.

Table 4.6. Work and queue by role (model)

| Role | Staff | Applications | Work (h) | Queue (h) | Median work | Median queue |
|---|---|---|---|---|---|---|
| Underwriter | 20 | 4,310 | 16,666 | 220,666 | 1.92 h | 25.5 h |
| Operations clerk | 25 | 3,780 | 2,061 | 91,185 | 0.45 h | 15.2 h |
| Credit specialist | 25 | 5,000 | 2,044 | 93,066 | 0.29 h | 10.2 h |
| Committee member | 25 | 2,318 | 1,252 | 0 | 0.40 h | — |

Overall there are about 18 hours of queue for each hour of work. Among underwriters the fastest member's
median working time is 1.28 h and the slowest's 3.94 h (a factor of 3.1), but the gap is worth 2.7 hours per
case, whereas every case waits a median 25.5 hours before anyone opens it. The spread between people is
small against the queue.

**Cost view.** A cost per working hour is derived from a table of assumed monthly cost per role, a 168-hour
working month and an overhead factor of 1.12. These values are assumptions held as data, not inside an
expression, and a role absent from the table yields no value instead of a substituted constant.

## 4.8. Limits, data quality and what real data would require

* **Synthetic data.** All shares, medians and spreads describe the model. The shares are not results about
  any bank; what is demonstrated is the method.
* **No intervention was tested.** The bank queue is a candidate for improvement (for example by distributing
  applications among underwriters), not a proven one. Whether a change would shorten the process is a
  question for a before/after experiment that was not performed; the thesis claims the identification of the
  bottleneck, which is how the advisor framed the purpose of the credit workflow, and leaves the
  intervention to future work.
* **Queue is not individual performance.** Queue time reflects capacity and routing; it must not be read as
  the speed of the employee who opened the case.
* **Model-specific choices.** Committee sittings, working hours and branching probabilities are assumptions
  and change magnitudes but not the structure of the findings (committee batching, the share of working time
  inside underwriting, the role of collateral, the invisibility of rework in stage averages).
* **Data corrections found during the work.** An early version left the rework stage without an actor and a
  pickup time. The classifier treated that stage as working time throughout, so 13,378 hours of queue were
  counted as staff effort and rework was unattributable to anyone. The generator and the existing rows were
  corrected; durations were unchanged and the shares reported here were recomputed on one dataset version
  (earlier figures of 34.8 % queue and 21,622 working hours came from before that correction). Two events
  have a completion equal to or 41 seconds before their entry; they are generator noise.
* **Applying the method to a real bank** requires, per stage transition, a case identifier, the entry,
  pickup and completion times, the actor and the stage type; a stage table for that bank's process; and the
  assurance that every writer to the process tables is captured (Chapter 3). The measurements of Chapter 3
  are independent of whose process is observed.

## 4.9. Summary of the chapter

The chapter applied the event log to a synthetic credit process and showed the method: three timestamps per
stage, five types of stage, separation of queue from working time, a case identifier that exposes rework,
and a role-level view of staff. In the model, about 1.9 % of elapsed time is staff working time and 35.5 % is
bank queue; underwriting is large because cases wait, not because underwriters are slow. These are
properties of the model. The chapter does not claim a measured result for a real bank and does not claim that
an improvement has been tested.
