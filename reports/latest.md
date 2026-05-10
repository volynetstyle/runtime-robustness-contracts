# Benchmark report

Generated: 2026-05-10T15:44:33.866Z
Node: v25.2.0
V8: 14.1.146.11-node.13
libuv: 1.51.0
Platform: win32/x64
OS release: 10.0.19045
CPU: 12th Gen Intel(R) Core(TM) i5-1235U
CPU count: 12
Total memory: 16890978304
Power mode: unknown
Commit: 9f7b759
GitHub SHA: unknown
GitHub run: unknown
Runner: unknown/unknown/unknown
CI: false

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
| normal | sum-numbers | 01-baseline | 0.626 | 0.630 | 0.730 | 1.287 | 0.641 | 0.124 | 1.000x | passed |
| normal | sum-numbers | 02-primordials | 0.626 | 0.629 | 0.670 | 0.757 | 0.615 | 0.068 | 0.999x | passed |
| normal | sum-numbers | 03-explicit-contract | 0.531 | 0.533 | 0.550 | 1.074 | 0.536 | 0.070 | 0.848x | passed |
| normal | queue | 01-baseline | 0.046 | 0.046 | 0.057 | 0.088 | 0.047 | 0.007 | 1.000x | passed |
| normal | queue | 02-primordials | 0.047 | 0.048 | 0.053 | 0.092 | 0.049 | 0.007 | 1.040x | passed |
| normal | queue | 03-explicit-contract | 0.018 | 0.018 | 0.019 | 0.032 | 0.018 | 0.006 | 0.389x | passed |
| normal | simple-join | 01-baseline | 0.059 | 0.061 | 0.090 | 0.115 | 0.061 | 0.012 | 1.000x | passed |
| normal | simple-join | 02-primordials | 0.062 | 0.063 | 0.099 | 0.114 | 0.064 | 0.012 | 1.044x | passed |
| normal | simple-join | 03-explicit-contract | 0.062 | 0.063 | 0.105 | 0.128 | 0.065 | 0.013 | 1.042x | passed |
| normal | mixed | 01-baseline | 0.046 | 0.047 | 0.050 | 0.100 | 0.047 | 0.008 | 1.000x | passed |
| normal | mixed | 02-primordials | 0.051 | 0.052 | 0.056 | 0.102 | 0.052 | 0.008 | 1.110x | passed |
| normal | mixed | 03-explicit-contract | 0.018 | 0.018 | 0.019 | 0.022 | 0.018 | 0.005 | 0.387x | passed |
| normal | promise | 01-baseline | 0.037 | 0.041 | 0.074 | 0.085 | 0.040 | 0.015 | 1.000x | passed |
| normal | promise | 02-primordials | 0.048 | 0.049 | 0.082 | 0.088 | 0.047 | 0.014 | 1.295x | passed |
| normal | promise | 03-explicit-contract | 0.045 | 0.048 | 0.076 | 0.082 | 0.047 | 0.012 | 1.208x | passed |
| polluted | mixed | 01-baseline | n/a | n/a | n/a | n/a | n/a | n/a | n/a | failed |
| polluted | mixed | 02-primordials | 0.052 | 0.053 | 0.056 | 0.116 | 0.054 | 0.020 | n/a | passed |
| polluted | mixed | 03-explicit-contract | 0.018 | 0.018 | 0.020 | 0.030 | 0.018 | 0.011 | n/a | passed |
