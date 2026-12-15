### Changed

- The History page's four "Referee verdicts" sharing sentences say the node that asks the referee sends the verdict to the nodes judged (#1543).
- The claims table says each claim's sufficiency, verdict, tier and grade in words; the producer's code stays on the cell's data attribute (#1549).
- A claim a rule computed from the records, whose conversation text is not in the copy, says it was checked on that text, not judged on it (#1549).
- `@action-state-group/agent-action-capsule` is 0.21.0 and `@action-state-group/cll` 0.9.0: a checkpoint whose claims are not in deterministic order reads as an encoding refusal, not a bad signature (#1534).

### Fixed

- A receipt carrying a copy whose records are only sealed but not yet checkpointed reads Incomplete on both sides, and its sentence counts those records (#1551).
- A History page with a chain says a witness vouched for only part of the log when a row's witness passed on the page, instead of saying none did (#1552).
