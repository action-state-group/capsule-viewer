### Added

- `capsule-viewer-words`, a command a Python or Go host runs to print the viewer's own words instead of keeping a copy (#845): `receipt-model` prints a receipt's model with each term's shown status and its words as JSON, `counts` prints a History card's counts line for its `reader` ("3 deals, 0 not met, 2 not final yet" for the holder, "didn't go as agreed" for a card someone was sent), and `time` prints one fixed time form with the zone the caller names ("2026-11-25 12:16:32 CST").
- `historyCountsLine` (`@action-state-group/capsule-viewer/history-view`), `plainTime` (`.../plain-time`) and `receiptModel` (`.../receipt`) are the same three as library calls.

### Changed

- A deal term the report still has waiting, whose payment the copy records as settled, reads "Payment recorded" unless the other side's own statement for that term says not met: then that statement stands and "Payment recorded" is never shown (#845, Sherlock2's ruling).
