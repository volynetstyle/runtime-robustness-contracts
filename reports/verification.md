# Verification report

Status: passed
Security claim: none
Robustness claim: selected internals keep working after post-bootstrap prototype pollution

## Passed checks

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
