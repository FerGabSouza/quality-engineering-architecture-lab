---
name: jmeter
description: Conventions and review checklist for the JMeter test plan in performance/jmeter. Use when changing checkout-load.jmx, its data or its gate.
---
# JMeter

`performance/jmeter/checkout-load.jmx` is a non-GUI plan: login once per thread, then browse and order with lines from `data/order-lines.csv`. `run.sh` produces the HTML dashboard and calls `performance/scripts/check_gates.py jmeter`.

## Rules

1. Parameters come from JMeter properties (`-Jhost`, `-Jport`, `-Jthreads`, `-Jrampup`, `-Jduration`, `-Jpassword`) read with `${__P(name,default)}`. Do not use plugin functions such as `__env`: core JMeter does not have them.
2. Edit the plan in the GUI if you like, but review the XML diff: remove listeners that write to disk (View Results Tree) before committing.
3. Extract tokens with the JSON Extractor and set a default like `TOKEN_NOT_FOUND`, so a failed login shows up as errors instead of silent 401s.
4. Response assertions on status and a key field for every sampler that matters to the gate.
5. Gate values live in `check_gates.py`; change them with baseline numbers, as for k6.
6. Local or authorised targets only.

## Run

```bash
JMETER_HOME=/opt/jmeter performance/jmeter/run.sh
```

## Review checklist

- [ ] No GUI-only listeners left in the plan
- [ ] Properties instead of hard-coded hosts or credentials
- [ ] Assertions on samplers; extractor defaults set
