# Himoyaga tayyorgarlik: nutq va savol-javoblar

Slaydlar: `Defence_Slides_Ustemirov.pptx` (22 slayd). Nutq oddiy ingliz tilida, taxminan 12 daqiqa.
Har bir slayd uchun 2–4 gap. Raqamlarni yodlang: **6 ms / 128 ms / 3.4 s**, **+171 % / +0.7 %**,
**69 %**, **40 %**, **9,003 / two thirds empty**, **1.9 % / 35.5 %**.

Mashq tartibi: 1) slaydlarga qarab ovoz chiqarib 3 marta o'qing; 2) taymer bilan 12 daqiqaga sig'diring;
3) o'zingizni videoga yozib, "umm" va tez gapirgan joylarni topib to'g'rilang.

---

## Nutq (slaydma-slayd)

**1. Cover.** Good afternoon. My name is Oybek Ustemirov. My thesis is about one question: how can a bank
get a reliable stream of events from its transaction database, and how can this stream show where a
business process waits?

**2. Contents.** I will talk about five things: the problem, the literature, my method, the results, and
one application.

**3–4. Problem.** Managers and auditors want to see every change of a business object, for example a payment
or a credit application. Core bank tables cannot be rewritten. Also, batch jobs write to them directly, not
through the application. There are four common ways to make events from an Oracle table. People choose
between them by opinion. Nobody measured what each one does under faults.

**5. Aim and objectives.** My aim was to select and validate a capture method against business constraints.
I had six objectives — from the literature review to the experiments and one application.

**6. Hypotheses.** I fixed three hypotheses before I had any data. H1 is supported. H2 survived its
falsification test. H3 is not established. I report this as a result, not hide it.

**7–8. Literature.** I reviewed 58 sources. The cost of tracing is measured. The outbox pattern is well
described. CDC systems exist in production. But I did not find a controlled measurement of event loss under
faults and of the effect on the business transaction.

**9–10. Four mechanisms.** The main difference is where each mechanism works. The trigger and the outbox work
inside the business transaction. CDC works after commit, it reads the redo log. The red box shows the risk:
if the trigger breaks, the payment breaks too.

**11. System and method.** I used Oracle, Kafka with three brokers, and Debezium. The key idea is the ground
truth: a trigger writes every committed change inside the same transaction. Then I compare every delivered
event with this record. I ran 175 cells: five repetitions, fifty transactions per second, and eleven fault
cases.

**12–13. Speed and cost.** The trigger is the fastest: 6 milliseconds. But it is the most expensive for the
database: plus 171 percent redo. CDC is the slowest: about 3.4 seconds. But it is almost free: plus 0.7
percent, not significant. So speed is paid for inside the database.

**14. Faults.** In normal running no mechanism lost any event. Faults decide the choice. When a batch job
wrote directly to the table, the outbox and the hybrid missed 69 percent of it. The trigger and CDC missed
nothing. When the trigger was broken, 40 percent of test payments failed. And one CDC run looked perfect —
9,003 messages for 9,003 changes — but two thirds of the messages were empty. So we must check the content,
not only count events.

**15. Decision table.** This table is the practical answer. If every writer uses the application — the
hybrid. If some writers bypass it — CDC. If you need under 100 milliseconds — the trigger, but accept the
risk. If the database must not feel anything — CDC.

**16–17. Application.** I applied the event log to a synthetic credit process: 5,000 applications. With three
timestamps per stage I separate waiting from work. In this model staff really work only 1.9 percent of the
time; 35.5 percent is the bank queue. These are model numbers, not a real bank. The method is the result.

**18–19. Novelty and value.** The novelty is the measured comparison under faults, the finding that writer
coverage is an organisational property, and the silent CDC failure. The practical value is the decision
table, the cost picture, the runnable harness and the process method.

**20–21. Conclusions and limits.** No mechanism lost events in normal running; faults decide the choice.
Events must be reconciled on content. My limits: one container instance, synthetic data, five repetitions,
security not measured. Next steps: throughput limits, RAC, and real data with permission.

**22.** Thank you. I am ready for your questions.

---

## Ehtimoliy savollar va qisqa javoblar (inglizcha)

**Q1. Why synthetic data, not real bank data?**
Real bank data cannot be used for security reasons. The synthetic generator is reproducible with a fixed
seed, and the comparison is relative: every mode runs on the same data. The process method needs only a case
id, three timestamps, the actor and the stage type, so it can be applied to real data with permission.

**Q2. Your results are from one small container. Are they valid for production?**
The absolute numbers are not predictions for production or RAC. The relative order between mechanisms is
what I claim, because all modes ran under identical conditions, interleaved and rotated.

**Q3. Five repetitions is very few. How do you know the differences are real?**
I used an exact permutation test, which is valid for small samples. With five per group the smallest
p-value is 0.0079, and the three large effects reach it. Small effects, like CDC's redo change, I report as
not significant.

**Q4. You found zero loss. Does that prove there is no loss?**
No. Zero observed loss is an upper bound: below 33.5 parts per million at 95 percent confidence, by the rule
of three.

**Q5. Why is the trigger risky if it is the fastest?**
Because it runs inside the business transaction. In fault F8 a broken capture package made 40 percent of
test payment requests fail. The observer stopped the business.

**Q6. Why did the outbox miss 69 percent in F11?**
The batch wrote directly to the table and did not call the outbox procedure. The outbox only sees writers
that use it. When the same batch used the shared procedure (F11B), coverage was complete. So this is about
organisation and change control, not technology.

**Q7. Why not always choose CDC?**
CDC is slow (about 3.4 seconds median), needs Kafka Connect and Debezium, and needs full supplemental
logging. Its cost also grows with all redo it scans: 13 CPU-seconds per gigabyte.

**Q8. What is "reconciliation on content" and why is it needed?**
I match every delivered event to the ground-truth record by (transaction id, new status). One CDC run had
correct counts and a healthy connector, but two thirds of the messages were empty. Counting did not show it;
content matching did.

**Q9. Hypothesis H3 failed. Is that a problem?**
No. A hypothesis that can fail is a real test. The hybrid is best only when every writer goes through the
application. When this assumption is false, it misses writers. I report it honestly.

**Q10. What is your own contribution, not the tools'?**
The experimental design: the ground-truth instrument inside the transaction, the fault matrix applied to all
four mechanisms, reconciliation on a semantic key, the statistics, and the decision table from the
measurements. And the stage-event method for the credit process.

**Q11. Did you use AI tools?**
Yes, as an auxiliary tool for drafting and checking text and code, as the program policy allows. The
experiments, the data and the conclusions are mine, and I stated this in the declaration.
*(Bu javobni dasturning AI siyosatiga qarab moslang.)*

**Q12. How does latency relate to the credit process?**
It does not limit it. A credit process takes days; a few seconds of capture delay is not a business
bottleneck. What matters is that no stage event is lost, otherwise the time of a stage would be wrong.

**Q13. Is 1.9 % staff working time a real finding about banks?**
No. It is a property of the synthetic model. I show the method: the separation of queue time from work time.

**Q14. Why did you not test an improvement, for example more underwriters?**
The scope of the thesis is identifying the bottleneck. An intervention needs a before/after experiment on
real data; it is listed as future work.

**Q15. What about security?**
Security risk was not measured separately; this is a stated limit. Each mechanism needs different
privileges, for example CDC needs LogMiner rights, which a bank must review.

**Q16. Why Oracle Free and not a real enterprise Oracle?**
It is the same database engine and allowed full control of logging and faults on one machine. Absolute
numbers would differ on enterprise hardware; the comparison method stays the same.

**Q17. What would you do next?**
Measure the throughput limit, repeat on RAC, test a fault in the outbox writer similar to F8, test longer
outages, and apply the process method to permitted real data with an intervention test.

---

## Himoya kuni uchun ro'yxat

- [ ] Slaydlar: `.pptx` va `.pdf` — fleshka va bulutda; projektorda ochib sinab ko'rish.
- [ ] Taymer: 12 daqiqa; ortiqcha vaqt bo'lsa 11- va 19-slaydlarni qisqartiring.
- [ ] Dissertatsiyaning bosma nusxasi (agar talab qilinsa), imzolangan bayonot sahifasi va topshiriq varag'i.
- [ ] Taqrizlarga javoblar: har bir izohga 1–2 gaplik muloyim javob.
- [ ] Onlayn bo'lsa: kamera, mikrofon va ekran ulashishni oldindan sinang.
