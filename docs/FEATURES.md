# Features

See README for the table. Rules used by the Intelligence Engine:

| Rule | Trigger |
|---|---|
| Attendance | A subject below its own target; shows classes needed |
| Weak concept | 2+ wrong answers on a concept, or 50%+ wrong over 2+ answers |
| Exam | Exam within 14 days; lists the subject's weak concepts or says no quiz data exists |
| Deadline | Task overdue, or due within 3 days |
| Inactivity | No logged study activity for 6+ days |

Flow Score weights: attendance vs targets 40, recent quiz accuracy (last 5 attempts) 30, task completion 20, 7-day consistency 10. Signals without data are excluded and weights renormalized.
