// SPDX-License-Identifier: BSD-3-Clause
package emitter

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"regexp"
)

// ErrNoBundle is returned (wrapped, with the reason) by ExtractBundle for a
// page that embeds no readable Evidence Bundle.
var ErrNoBundle = errors.New("the page embeds no Evidence Bundle")

// bundleLoader is the script the shell writes right after the bundle's data
// element (shell.html): it sets window.__BUNDLE__ from the element
// immediately before it. The page shows that element, so that is the bundle
// to read, whatever other JSON elements the page holds.
var bundleLoader = regexp.MustCompile(`<script>\s*window\.__BUNDLE__ = JSON\.parse\(document\.currentScript\.previousElementSibling\.textContent\);\s*</script>`)

// bundleElementStart is a JSON data element's start tag.
var bundleElementStart = regexp.MustCompile(`(?is)^<script(?:\s[^>]*\s|\s)type\s*=\s*["']?application/json["']?(?:\s[^>]*)?>$`)

// ExtractBundle returns the Evidence Bundle JSON a full built page embeds,
// as the exact bytes the page carries (so integers keep their digits).
//
// It extracts and verifies nothing: the bytes are valid JSON and no more, and
// a caller must verify the bundle itself before it relies on it. It never
// executes or evaluates the page's script, it only reads the text.
//
// Two shell forms are read: the current one, the bundle as the text of the
// <script type="application/json"> element the page's loader reads (every
// "<" in it escaped, so the next "</script>" ends it; comments between the
// element and the loader are skipped), and the form before capsule-viewer
// 0.4.0, `window.__BUNDLE__ = <json>;`. An embedded fragment (EmbeddedHostAttribute
// snippet, no document and no loader) is refused: the function reads whole
// built pages only.
func ExtractBundle(page []byte) ([]byte, error) {
	if !bytes.HasPrefix(bytes.TrimSpace(page), []byte("<!")) {
		return nil, fmt.Errorf("%w: not a built page", ErrNoBundle)
	}
	if m := bundleLoader.FindIndex(page); m != nil {
		before := bytes.TrimRight(page[:m[0]], " \t\r\n")
		for bytes.HasSuffix(before, []byte("-->")) {
			k := bytes.LastIndex(before, []byte("<!--"))
			if k < 0 {
				break
			}
			before = bytes.TrimRight(before[:k], " \t\r\n")
		}
		const closing = "</script>"
		if !bytes.HasSuffix(before, []byte(closing)) {
			return nil, fmt.Errorf("%w: no data element before its loader", ErrNoBundle)
		}
		body := before[:len(before)-len(closing)]
		open := bytes.LastIndex(body, []byte("<script"))
		if open < 0 {
			return nil, fmt.Errorf("%w: no data element before its loader", ErrNoBundle)
		}
		gt := bytes.IndexByte(body[open:], '>')
		if gt < 0 || !bundleElementStart.Match(body[open:open+gt+1]) {
			return nil, fmt.Errorf("%w: the element before the loader is not a JSON data element", ErrNoBundle)
		}
		return validJSON(body[open+gt+1:])
	}
	const start, end = "window.__BUNDLE__ = ", ";</script>"
	i := bytes.Index(page, []byte(start))
	if i < 0 {
		return nil, fmt.Errorf("%w: no bundle loader", ErrNoBundle)
	}
	rest := page[i+len(start):]
	j := bytes.Index(rest, []byte(end))
	if j < 0 {
		return nil, fmt.Errorf("%w: the embedded bundle is not terminated", ErrNoBundle)
	}
	return validJSON(rest[:j])
}

func validJSON(raw []byte) ([]byte, error) {
	raw = bytes.TrimSpace(raw)
	if !json.Valid(raw) {
		return nil, fmt.Errorf("%w: the embedded text is not JSON", ErrNoBundle)
	}
	return append([]byte(nil), raw...), nil
}
