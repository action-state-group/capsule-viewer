// SPDX-License-Identifier: BSD-3-Clause
package emitter

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
)

// ErrNoBundle is returned (wrapped, with the reason) by ExtractBundle for a
// page that embeds no readable Evidence Bundle.
var ErrNoBundle = errors.New("the page embeds no Evidence Bundle")

// The script the shell writes right after the bundle's data element
// (shell.html): it sets window.__BUNDLE__ from the element immediately before
// it, and the page shows that element, so that is the bundle to read.
const (
	bundleLoaderBody = `window.__BUNDLE__ = JSON.parse(document.currentScript.previousElementSibling.textContent);`
	// legacyPrefix opens the script of a page built before capsule-viewer
	// 0.4.0, which wrote the bundle itself as `window.__BUNDLE__ = <json>;`.
	legacyPrefix = "window.__BUNDLE__ = "
)

// ExtractBundle returns the Evidence Bundle JSON a full built page embeds,
// as the exact bytes the page carries (so integers keep their digits).
//
// It extracts and verifies nothing: the bytes are valid JSON and no more, and
// a caller must verify the bundle itself before it relies on it. It never
// executes or evaluates the page's script, it only reads the text.
//
// Two shell forms are read: the current one, the bundle as the text of the
// <script type="application/json"> element the page's loader script follows
// (every "<" in it escaped, so the first "</script" ends it, as in a browser),
// and the form before capsule-viewer 0.4.0, `window.__BUNDLE__ = <json>;`.
// Comments are skipped, so a script inside one is not read, and tag names are
// matched without regard to case. An embedded fragment (the
// EmbeddedHostAttribute snippet, which has no document) is refused: the
// function reads whole built pages only.
func ExtractBundle(page []byte) ([]byte, error) {
	if !hasDoctype(page) {
		return nil, fmt.Errorf("%w: not a built page", ErrNoBundle)
	}
	scripts := pageScripts(page)
	for i, s := range scripts {
		if s.attrs == "" && string(bytes.TrimSpace(s.body)) == bundleLoaderBody {
			if i == 0 || !isJSONData(scripts[i-1].attrs) {
				return nil, fmt.Errorf("%w: no JSON data element before its loader", ErrNoBundle)
			}
			return validJSON(scripts[i-1].body)
		}
	}
	for _, s := range scripts {
		if s.attrs != "" {
			continue
		}
		if body := bytes.TrimSpace(s.body); bytes.HasPrefix(body, []byte(legacyPrefix)) {
			if !bytes.HasSuffix(body, []byte(";")) {
				return nil, fmt.Errorf("%w: the embedded bundle is not terminated", ErrNoBundle)
			}
			return validJSON(body[len(legacyPrefix) : len(body)-1])
		}
	}
	return nil, fmt.Errorf("%w: no bundle loader", ErrNoBundle)
}

type pageScript struct {
	attrs string // the start tag's text after "<script", trimmed
	body  []byte // the raw text up to the first "</script"
}

func hasDoctype(page []byte) bool {
	p := bytes.TrimPrefix(bytes.TrimLeft(page, " \t\r\n"), []byte{0xEF, 0xBB, 0xBF})
	p = bytes.TrimLeft(p, " \t\r\n")
	return len(p) >= 9 && bytes.EqualFold(p[:9], []byte("<!doctype"))
}

// pageScripts lists a document's script elements in order, skipping comments
// and the raw text of style elements. A script's text ends at the first
// "</script" followed by a space, "/" or ">", whatever the JSON inside says.
func pageScripts(page []byte) []pageScript {
	var out []pageScript
	for i := 0; i < len(page); {
		if page[i] != '<' {
			i++
			continue
		}
		rest := page[i:]
		switch {
		case bytes.HasPrefix(rest, []byte("<!--")):
			end := bytes.Index(rest[4:], []byte("-->"))
			if end < 0 {
				return out
			}
			i += 4 + end + 3
		case isTag(rest, "script"):
			tagEnd := startTagEnd(rest)
			if tagEnd < 0 {
				return out
			}
			attrs := string(bytes.TrimSpace(rest[len("<script"):tagEnd]))
			attrs = trimSelfClose(attrs)
			bodyStart := i + tagEnd + 1
			end := closeIndex(page[bodyStart:], "script")
			if end < 0 {
				return out
			}
			out = append(out, pageScript{attrs: attrs, body: page[bodyStart : bodyStart+end]})
			i = bodyStart + end + len("</script")
		case isTag(rest, "style"):
			tagEnd := startTagEnd(rest)
			if tagEnd < 0 {
				return out
			}
			end := closeIndex(page[i+tagEnd+1:], "style")
			if end < 0 {
				return out
			}
			i += tagEnd + 1 + end + len("</style")
		default:
			i++
		}
	}
	return out
}

func trimSelfClose(attrs string) string {
	return string(bytes.TrimSpace(bytes.TrimSuffix([]byte(attrs), []byte("/"))))
}

// isTag reports whether b starts with "<name" and the name ends there.
func isTag(b []byte, name string) bool {
	n := 1 + len(name)
	if len(b) <= n || !bytes.EqualFold(b[1:n], []byte(name)) {
		return false
	}
	return b[n] == '>' || b[n] == '/' || isSpace(b[n])
}

func isSpace(c byte) bool { return c == ' ' || c == '\t' || c == '\n' || c == '\r' || c == '\f' }

// startTagEnd is the index of the ">" ending the start tag at b[0], with
// quoted attribute values skipped, or -1.
func startTagEnd(b []byte) int {
	var quote byte
	for i := 1; i < len(b); i++ {
		switch c := b[i]; {
		case quote != 0:
			if c == quote {
				quote = 0
			}
		case c == '"' || c == '\'':
			quote = c
		case c == '>':
			return i
		}
	}
	return -1
}

// closeIndex is the index of the first "</name" in b that ends the element
// (followed by a space, "/" or ">"), or -1.
func closeIndex(b []byte, name string) int {
	for i := 0; i+2+len(name) < len(b); i++ {
		if b[i] == '<' && b[i+1] == '/' && bytes.EqualFold(b[i+2:i+2+len(name)], []byte(name)) {
			if c := b[i+2+len(name)]; c == '>' || c == '/' || isSpace(c) {
				return i
			}
		}
	}
	return -1
}

// isJSONData reports whether a script start tag's attributes make it a
// <script type="application/json"> data element.
func isJSONData(attrs string) bool {
	for _, q := range []string{`type="application/json"`, `type='application/json'`, `type=application/json`} {
		if bytes.Contains(bytes.ToLower([]byte(attrs)), []byte(q)) {
			return true
		}
	}
	return false
}

// validJSON returns the text's bytes without the JSON whitespace JSON.parse
// ignores, or an error when what is left is not JSON.
func validJSON(raw []byte) ([]byte, error) {
	raw = bytes.Trim(raw, " \t\r\n")
	if !json.Valid(raw) {
		return nil, fmt.Errorf("%w: the embedded text is not JSON", ErrNoBundle)
	}
	return append([]byte(nil), raw...), nil
}
