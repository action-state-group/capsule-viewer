// SPDX-License-Identifier: BSD-3-Clause

package presentation

import (
	"encoding/json"
	"math"
)

// BackfillOnly reports whether a Result document's own coverage_report says
// the Result rests on backfill alone: at least one source, and every source in
// requirements[].sources[] has contemporaneous_count 0 and backfilled_count
// equal to its record_count (a declared source with no records is 0 of 0 and
// does not count against it), and the sources hold at least one record between
// them.
//
// Anything else is false: invalid JSON, a missing coverage_report, a
// requirement or source that is not an object (a JSON null included), a
// sources member that is not an array, or a count that is missing or not a
// whole number from 0 to 2^53-1. The viewer's own `backfillOnly`
// (ts/src/core-strip.ts) is the definition, and both run the shared vectors in
// vectors/backfill-only/cases.json, so a host page and the viewer cannot
// disagree on what "Imported" means.
func BackfillOnly(resultJSON []byte) bool {
	var document any
	if json.Unmarshal(resultJSON, &document) != nil {
		return false
	}
	root, ok := document.(map[string]any)
	if !ok {
		return false
	}
	report, ok := root["coverage_report"].(map[string]any)
	if !ok {
		return false
	}
	requirements, ok := report["requirements"].([]any)
	if !ok {
		return false
	}
	records := 0.0
	for _, item := range requirements {
		requirement, ok := item.(map[string]any)
		if !ok {
			return false
		}
		raw, present := requirement["sources"]
		if !present {
			continue
		}
		sources, ok := raw.([]any)
		if !ok {
			return false
		}
		for _, entry := range sources {
			source, ok := entry.(map[string]any)
			if !ok {
				return false
			}
			total, ok := source["record_count"].(float64)
			if !ok || total < 0 || total != math.Trunc(total) || total > 1<<53-1 {
				return false
			}
			live, ok := source["contemporaneous_count"].(float64)
			if !ok || live != 0 {
				return false
			}
			backfilled, ok := source["backfilled_count"].(float64)
			if !ok || backfilled != total {
				return false
			}
			records += total
		}
	}
	return records > 0
}
