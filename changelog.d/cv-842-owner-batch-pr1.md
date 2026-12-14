### Added

- Go `presentation.BackfillOnly(resultJSON)` answers "does this Result rest on backfill alone" as the viewer's own `backfillOnly` does, and both run the shared cases in `vectors/backfill-only/`; a null requirement now reads as not imported in both (#847).
- Go `emitter.ExtractBundle(page)` returns the Evidence Bundle JSON a built page embeds, in the current shell form and the form before 0.4.0, and verifies nothing (#849).

### Changed

- The viewer imports the dating functions from `@action-state-group/agent-action-capsule` and no longer keeps its own copy (#854).
