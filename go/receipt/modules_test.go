// SPDX-License-Identifier: Apache-2.0

package receipt

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// tsReceiptModuleDecl opens the declaration the viewer's report page checks a
// carried receipt's resolved module id against.
const tsReceiptModuleDecl = "const RECEIPT_MODULE_IDS: ReadonlySet<string> = new Set(["

// tsSetLiteral returns the string elements of the one declaration in src that
// starts with decl and ends at "])": only the elements that take effect, so a
// commented-out id is not counted. Anything other than string literals,
// commas, white space and comments in the literal is an error, so a change of
// form fails the test rather than going unread.
func tsSetLiteral(src, decl string) ([]string, error) {
	switch n := strings.Count(src, decl); n {
	case 0:
		return nil, errors.New("declaration not found")
	case 1:
	default:
		return nil, fmt.Errorf("declaration found %d times", n)
	}
	body := src[strings.Index(src, decl)+len(decl):]
	var ids []string
	wantElement := true
	for i := 0; i < len(body); {
		c := body[i]
		switch {
		case c == ' ' || c == '\t' || c == '\n' || c == '\r':
			i++
		case strings.HasPrefix(body[i:], "//"):
			end := strings.IndexByte(body[i:], '\n')
			if end < 0 {
				return nil, errors.New("unterminated line comment")
			}
			i += end + 1
		case strings.HasPrefix(body[i:], "/*"):
			end := strings.Index(body[i+2:], "*/")
			if end < 0 {
				return nil, errors.New("unterminated block comment")
			}
			i += 2 + end + 2
		case c == '"':
			if !wantElement {
				return nil, fmt.Errorf("missing comma before offset %d", i)
			}
			end := strings.IndexAny(body[i+1:], "\"\\\n")
			if end < 0 || body[i+1+end] != '"' {
				return nil, fmt.Errorf("unsupported string literal at offset %d", i)
			}
			ids = append(ids, body[i+1:i+1+end])
			i += end + 2
			wantElement = false
		case c == ',':
			if wantElement {
				return nil, fmt.Errorf("empty element at offset %d", i)
			}
			wantElement = true
			i++
		case strings.HasPrefix(body[i:], "])"):
			return ids, nil
		default:
			return nil, fmt.Errorf("unsupported %q at offset %d", c, i)
		}
	}
	return nil, errors.New("set literal not closed")
}

// The Go set is the TypeScript one: the page and Go consumers admit the same
// receipt modules on a report line.
func TestReceiptModuleIDsMatchTypeScript(t *testing.T) {
	src, err := os.ReadFile(filepath.Join("..", "..", "ts", "src", "evidence-graph-view.ts"))
	require.NoError(t, err)
	ts, err := tsSetLiteral(string(src), tsReceiptModuleDecl)
	require.NoError(t, err)
	sort.Strings(ts)
	assert.Equal(t, ts, ReceiptModuleIDs())
}

func TestReceiptModuleIDsSortedUniqueCopy(t *testing.T) {
	ids := ReceiptModuleIDs()
	require.Len(t, ids, 6)
	assert.True(t, sort.StringsAreSorted(ids))
	seen := map[string]bool{}
	for _, id := range ids {
		assert.False(t, seen[id], "duplicate %s", id)
		seen[id] = true
	}
	ids[0] = "changed"
	assert.NotContains(t, ReceiptModuleIDs(), "changed")
}

// Each of this package's modules in the set is named by a shipped manifest,
// and the set is not Kinds: the provider module ships but a report line does
// not open it.
func TestReceiptModuleIDsAgainstKinds(t *testing.T) {
	shipped := map[string]bool{}
	for _, kind := range Kinds {
		id, err := ID(kind)
		require.NoError(t, err)
		shipped[id] = true
	}
	for _, id := range ReceiptModuleIDs() {
		if strings.HasPrefix(id, "capsuleviewer.") {
			assert.True(t, shipped[id], "%s is not a shipped manifest id", id)
		}
	}
	provider, err := ID(Provider)
	require.NoError(t, err)
	assert.False(t, IsReceiptModule(provider))
}

func TestIsReceiptModule(t *testing.T) {
	for _, id := range ReceiptModuleIDs() {
		assert.True(t, IsReceiptModule(id), id)
	}
	for _, id := range []string{
		"",
		"capsuleviewer.receipt.deal/v0",
		"capsuleviewer.receipt.unilateral/v1",
		"capsuleviewer.receipt.provider/v0",
		"Capsuleviewer.receipt.seller/v0",
		" capsulectl.deal-view/v0",
	} {
		assert.False(t, IsReceiptModule(id), id)
	}
}

func TestTSSetLiteral(t *testing.T) {
	const decl = "const X = new Set(["
	for _, tc := range []struct {
		name, src string
		want      []string
		err       string
	}{
		{"plain", decl + `"a", "b"]);`, []string{"a", "b"}, ""},
		{"trailing comma and comments", decl + "\n  // \"skip\"\n  \"a\", /* \"skip2\" */ \"b/v0\",\n]);", []string{"a", "b/v0"}, ""},
		{"missing", "const Y = 1;", nil, "not found"},
		{"twice", decl + `"a"]);` + decl + `"b"]);`, nil, "2 times"},
		{"expression", decl + `"a", ...OTHER]);`, nil, "unsupported"},
		{"single quotes", decl + `'a']);`, nil, "unsupported"},
		{"escape", decl + `"a\"b"]);`, nil, "unsupported string literal"},
		{"no comma", decl + `"a" "b"]);`, nil, "missing comma"},
		{"empty element", decl + `"a",,"b"]);`, nil, "empty element"},
		{"unclosed", decl + `"a",`, nil, "not closed"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			got, err := tsSetLiteral(tc.src, decl)
			if tc.err != "" {
				assert.ErrorContains(t, err, tc.err)
				return
			}
			require.NoError(t, err)
			assert.Equal(t, tc.want, got)
		})
	}
}
