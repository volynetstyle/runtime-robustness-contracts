# Benchmark report

Generated: 2026-05-10T15:22:36.994Z
Node: v25.2.0
V8: 14.1.146.11-node.13
Platform: win32/x64
OS release: 10.0.19045
CPU: 12th Gen Intel(R) Core(TM) i5-1235U
CPU count: 12
Power mode: unknown
Commit: unknown

## Claims

Security claim: none.
Robustness claim: selected internals keep working after post-bootstrap prototype pollution.

This is not a security sandbox. This is a scoped robustness model for Node internals.

## Verification

Status: passed

- normal correctness matches baseline observable results
- unsafe baseline fails after relevant prototype pollution
- primordials and explicit-contract survive post-bootstrap pollution
- pre-bootstrap pollution is outside the trusted bootstrap model
- deliberately exposed internal objects remain outside the robustness model
- pollution-sensitive checks also pass in isolated child processes
- static policy rejects forbidden calls and accepts approved escape hatch

## Correctness matrix

| Test | baseline | primordials | explicit-contract |
| --- | :---: | :---: | :---: |
| normal correctness | pass | pass | pass |
| after Array.prototype.push pollution | fail | pass | pass |
| after Array.prototype.join pollution | fail | pass | pass |
| internal queue FIFO after pollution | fail | pass | pass |
| after Promise.resolve pollution | fail | pass | pass |
| mixed workload after pollution | fail | pass | pass |
| instanceof returned values | pass | pass | pass |
| no globalThis mutation | pass | pass | pass |
| literal prototypes shifted | fail | fail | fail |
| pre-bootstrap pollution protected | outside-model | outside-model | outside-model |
| exposed internal object protected | outside-model | outside-model | outside-model |

## Measurements

| Environment | Workload | Runtime | Median ms | p75 ms | p95 ms | p99 ms | Mean ms | Stddev ms | Slowdown | Status |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| normal | sum-numbers | 01-baseline | 0.592 | 0.627 | 0.653 | 0.751 | 0.605 | 0.054 | 1.000x | passed |
| normal | sum-numbers | 02-primordials | 0.626 | 0.629 | 0.658 | 0.751 | 0.612 | 0.040 | 1.058x | passed |
| normal | sum-numbers | 03-explicit-contract | 0.483 | 0.518 | 0.533 | 0.543 | 0.499 | 0.037 | 0.816x | passed |
| normal | queue | 01-baseline | 0.041 | 0.043 | 0.048 | 0.081 | 0.043 | 0.006 | 1.000x | passed |
| normal | queue | 02-primordials | 0.051 | 0.052 | 0.054 | 0.098 | 0.052 | 0.021 | 1.237x | passed |
| normal | queue | 03-explicit-contract | 0.022 | 0.022 | 0.023 | 0.036 | 0.022 | 0.006 | 0.525x | passed |
| normal | simple-join | 01-baseline | 0.054 | 0.058 | 0.089 | 0.111 | 0.058 | 0.012 | 1.000x | passed |
| normal | simple-join | 02-primordials | 0.057 | 0.060 | 0.094 | 0.109 | 0.060 | 0.011 | 1.056x | passed |
| normal | simple-join | 03-explicit-contract | 0.056 | 0.060 | 0.093 | 0.109 | 0.060 | 0.012 | 1.047x | passed |
| normal | mixed | 01-baseline | 0.041 | 0.043 | 0.047 | 0.086 | 0.043 | 0.006 | 1.000x | passed |
| normal | mixed | 02-primordials | 0.047 | 0.048 | 0.052 | 0.091 | 0.048 | 0.007 | 1.128x | passed |
| normal | mixed | 03-explicit-contract | 0.020 | 0.020 | 0.022 | 0.040 | 0.021 | 0.004 | 0.477x | passed |
| normal | promise | 01-baseline | 0.034 | 0.035 | 0.070 | 0.082 | 0.039 | 0.024 | 1.000x | passed |
| normal | promise | 02-primordials | 0.033 | 0.034 | 0.066 | 0.077 | 0.037 | 0.012 | 0.959x | passed |
| normal | promise | 03-explicit-contract | 0.034 | 0.048 | 0.071 | 0.083 | 0.042 | 0.014 | 1.006x | passed |
| polluted | mixed | 01-baseline | n/a | n/a | n/a | n/a | n/a | n/a | n/a | failed |
| polluted | mixed | 02-primordials | 0.047 | 0.047 | 0.052 | 0.091 | 0.048 | 0.006 | n/a | passed |
| polluted | mixed | 03-explicit-contract | 0.020 | 0.020 | 0.022 | 0.023 | 0.021 | 0.005 | n/a | passed |
