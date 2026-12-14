package emitter

import (
	"encoding/json"
	"os"
	"testing"

	"github.com/stretchr/testify/require"
)

// The Go copy of the pack is the TypeScript pack's file (capsule-viewer#846).
func TestPageNoticesPackIsTheViewersPack(t *testing.T) {
	ts, err := os.ReadFile("../../ts/src/wording/page-notices.en.json")
	require.NoError(t, err)
	require.Equal(t, string(ts), string(pageNoticesPack))
}

// The sentences are the ones evidencebook's report/check.go and caseset.go
// write today (capsule-viewer#846: moved, not reworded): each expected page
// below is those functions' format strings spelled out.
const (
	wantDiagnostic = `<div class="aac-banner" data-state="failed" role="alert"><strong>Diagnostic page.</strong> This page was built from a bundle that did not verify. It is not a verified report. Do not rely on it, and do not publish or forward it as a report.</div>`
	checkedBy      = ` The page's builder checked this from this page's bundle, under the holder checkpoint key the builder obtained, when the page was built; the page does not check it again when opened.`
)

func TestRenderNoticesDiagnostic(t *testing.T) {
	before, after := renderNotices(&Notices{Diagnostic: true})
	require.Equal(t, wantDiagnostic, before)
	require.Empty(t, after)
	require.Equal(t, "DIAGNOSTIC PAGE: not a verified report", noticeTitle(&Notices{Diagnostic: true}))
	require.Empty(t, noticeTitle(&Notices{}))
}

func TestRenderNoticesCoverage(t *testing.T) {
	before, _ := renderNotices(&Notices{Coverage: &CoverageNotice{
		From: "2026-01-01", To: "2026-02-01", Windows: 2, Witnessed: true, Limit: "A <limit> & more.",
		Deals: []string{"deal <a>", "deal b"},
	}})
	require.Equal(t, `<div class="aac-banner" data-state="verified" role="status"><strong>Covers 2026-01-01 to 2026-02-01.</strong>`+
		` Each of the 2 windows has its answer from the holder's book for that window, and the windows link with no gap.`+
		` Each of the 2 deals placed in these windows has its answer too, over its whole book.`+checkedBy+
		` Each window's final checkpoint carries a receipt from a witness the page's builder named, and it verified when this page was built.`+
		` A &lt;limit&gt; &amp; more.`+
		`<details><summary>The 2 deals and what each answer covers</summary><ul><li>deal &lt;a&gt;</li><li>deal b</li></ul></details></div>`, before)

	before, _ = renderNotices(&Notices{Coverage: &CoverageNotice{From: "a", To: "b", Windows: 1, Limit: "L.", Deals: []string{"d"}}})
	require.Equal(t, `<div class="aac-banner" data-state="verified" role="status"><strong>Covers a to b.</strong>`+
		` Each of the 1 window has its answer from the holder's book for that window, and the windows link with no gap.`+
		` The one deal placed in these windows has its answer too, over its whole book.`+checkedBy+
		` Without witness receipts the windows' continuity is as the holder signed it. L.`+
		`<details><summary>The deal and what its answer covers</summary><ul><li>d</li></ul></details></div>`, before)
}

func TestRenderNoticesCaseSet(t *testing.T) {
	_, after := renderNotices(&Notices{CaseSet: &CaseSetNotice{
		Cases: []CaseSetNoticeCase{{Line: "case <1>"}, {Line: "case 2", TextWithheld: true}},
		Limit: "Limit.", SourceBackfillOnly: true, Own: 1,
	}})
	const each = ` Each case carries every record of its own book, from record 1 to the count its line gives, at a tree the holder signed, and the Result cites it.`
	require.Equal(t, `<div class="aac-banner" data-state="verified" data-case-set="2" role="status"><strong>Covers the 2 case books the holder's shelf held when the set was sealed.</strong>`+each+
		` The conversation text 1 of the 2 cases were judged on is not in this copy: those cases carry their records' Capsules and headers, with their payloads withheld by digest; their lines below say so.`+
		` Every case holds records the holder marked as imported after the fact. The 1 other published record is not marked as imported; this page does not check what it is.`+checkedBy+
		` Limit. <details><summary>The 2 cases and what each carries</summary><ul><li>case &lt;1&gt;</li><li>case 2</li></ul></details></div>`, after)

	_, after = renderNotices(&Notices{CaseSet: &CaseSetNotice{
		Selection: "person", PeriodFrom: "2026-01-01", PeriodTo: "2026-01-31",
		Cases: []CaseSetNoticeCase{{Line: "c", TextWithheld: true}}, Limit: "L.", BackfillOnly: true,
	}})
	require.Equal(t, `<div class="aac-banner" data-state="verified" data-case-set="1" role="status"><strong>Covers the 1 case book whose source names one person and first source row is on 2026-01-01 to 2026-01-31 (UTC, both days included).</strong>`+
		` The holder keeps who that person is; that each case is theirs is the holder's word.`+each+
		` The conversation text the cases were judged on is not in this copy: each case carries its records' Capsules and headers, with their payloads withheld by digest.`+
		` Every published Capsule of every case is marked by the holder as imported after the fact.`+checkedBy+
		` L. <details><summary>The case and what it carries</summary><ul><li>c</li></ul></details></div>`, after)

	_, after = renderNotices(&Notices{CaseSet: &CaseSetNotice{
		PeriodFrom: "2026-01-01", PeriodTo: "2026-01-31", Cases: []CaseSetNoticeCase{{Line: "c"}, {Line: "d"}}, Limit: "L.", SourceBackfillOnly: true, Own: 0,
	}})
	require.Contains(t, after, `<strong>Covers the 2 case books whose first source row is on 2026-01-01 to 2026-01-31 (UTC, both days included); the holder's shelf may hold others outside it.</strong>`)
	require.Contains(t, after, "The 0 other published records are not marked as imported; this page does not check what they are.")
}

func TestBuildOfflineHTMLPlacesNoticesAroundTheMountPoint(t *testing.T) {
	bundle := chartBundle(t)
	notices := &Notices{
		Diagnostic: true,
		Coverage:   &CoverageNotice{From: "a", To: "b", Windows: 1, Limit: "L."},
		CaseSet:    &CaseSetNotice{Cases: []CaseSetNoticeCase{{Line: "c"}}, Limit: "L."},
	}
	got, err := BuildOfflineHTML(bundle, []byte(marker), OfflineOptions{Audience: "*", Title: "Mine", Notices: notices})
	require.NoError(t, err)
	before, after := renderNotices(notices)
	require.Contains(t, got, before+`<div id="app"></div>`+after)
	require.Contains(t, got, "<title>DIAGNOSTIC PAGE: not a verified report</title>", "a diagnostic page's title wins over Title")
	require.Contains(t, got, DefaultBootstrap, "notices alone leave the default bootstrap")

	plain, err := BuildOfflineHTML(bundle, []byte(marker), OfflineOptions{Audience: "*", Title: "Mine"})
	require.NoError(t, err)
	require.Contains(t, plain, "<title>Mine</title>")
	require.NotContains(t, plain, "aac-banner\" data-state=\"failed\"")
}

func TestNoticesAreRefusedWhenTheyCannotBeDrawn(t *testing.T) {
	bundle := chartBundle(t)
	for name, n := range map[string]*Notices{
		"no windows":        {Coverage: &CoverageNotice{From: "a", To: "b", Limit: "L."}},
		"no limit":          {Coverage: &CoverageNotice{From: "a", To: "b", Windows: 1}},
		"no cases":          {CaseSet: &CaseSetNotice{Limit: "L."}},
		"one period end":    {CaseSet: &CaseSetNotice{Cases: []CaseSetNoticeCase{{Line: "c"}}, Limit: "L.", PeriodFrom: "2026-01-01"}},
		"not a day":         {CaseSet: &CaseSetNotice{Cases: []CaseSetNoticeCase{{Line: "c"}}, Limit: "L.", PeriodFrom: "2026-02-30", PeriodTo: "2026-03-01"}},
		"unknown selection": {CaseSet: &CaseSetNotice{Cases: []CaseSetNoticeCase{{Line: "c"}}, Limit: "L.", Selection: "all"}},
	} {
		_, err := BuildOfflineHTML(bundle, []byte(marker), OfflineOptions{Audience: "*", Notices: n})
		require.Error(t, err, name)
		require.Contains(t, err.Error(), "no page is written", name)
	}
	_, err := BuildEmbeddedHTML(bundle, []byte(marker), OfflineOptions{Audience: "*", Notices: &Notices{Diagnostic: true}})
	require.ErrorContains(t, err, "embedded snippet carries no notices")
}

// The shared vectors (testdata/notices-vectors.json), generated by the
// TypeScript twin (ts/test/page-notices.test.ts): the same notices give the
// same bytes in both builders.
func TestNoticesMatchTheSharedVectors(t *testing.T) {
	raw, err := os.ReadFile("testdata/notices-vectors.json")
	require.NoError(t, err)
	var doc struct {
		Cases []struct {
			Name    string `json:"name"`
			Notices struct {
				Diagnostic bool `json:"diagnostic"`
				Coverage   *struct {
					From      string   `json:"from"`
					To        string   `json:"to"`
					Windows   int      `json:"windows"`
					Witnessed bool     `json:"witnessed"`
					Limit     string   `json:"limit"`
					Deals     []string `json:"deals"`
				} `json:"coverage"`
				CaseSet *struct {
					Selection  string `json:"selection"`
					PeriodFrom string `json:"periodFrom"`
					PeriodTo   string `json:"periodTo"`
					Cases      []struct {
						Line         string `json:"line"`
						TextWithheld bool   `json:"textWithheld"`
					} `json:"cases"`
					BackfillOnly       bool   `json:"backfillOnly"`
					SourceBackfillOnly bool   `json:"sourceBackfillOnly"`
					Own                int    `json:"own"`
					Limit              string `json:"limit"`
				} `json:"caseSet"`
			} `json:"notices"`
			Title  string `json:"title"`
			Before string `json:"before"`
			After  string `json:"after"`
		} `json:"cases"`
	}
	require.NoError(t, json.Unmarshal(raw, &doc))
	require.NotEmpty(t, doc.Cases)
	for _, c := range doc.Cases {
		n := &Notices{Diagnostic: c.Notices.Diagnostic}
		if v := c.Notices.Coverage; v != nil {
			n.Coverage = &CoverageNotice{From: v.From, To: v.To, Windows: v.Windows, Witnessed: v.Witnessed, Limit: v.Limit, Deals: v.Deals}
		}
		if v := c.Notices.CaseSet; v != nil {
			s := &CaseSetNotice{Selection: v.Selection, PeriodFrom: v.PeriodFrom, PeriodTo: v.PeriodTo,
				BackfillOnly: v.BackfillOnly, SourceBackfillOnly: v.SourceBackfillOnly, Own: v.Own, Limit: v.Limit}
			for _, line := range v.Cases {
				s.Cases = append(s.Cases, CaseSetNoticeCase{Line: line.Line, TextWithheld: line.TextWithheld})
			}
			n.CaseSet = s
		}
		require.NoError(t, checkNotices(n), c.Name)
		before, after := renderNotices(n)
		require.Equal(t, c.Before, before, c.Name)
		require.Equal(t, c.After, after, c.Name)
		require.Equal(t, c.Title, noticeTitle(n), c.Name)
	}
}
