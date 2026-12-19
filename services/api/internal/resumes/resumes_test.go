package resumes

import (
	"archive/zip"
	"bytes"
	"strings"
	"testing"
)

func TestDetectFileKindAndDOCXExtraction(t *testing.T) {
	if _, err := DetectFileKind("bad.pdf", []byte("not-a-pdf")); err == nil {
		t.Fatal("expected fake pdf to be rejected")
	}
	if k, err := DetectFileKind("ok.pdf", []byte("%PDF-1.7 body")); err != nil || k != KindPDF {
		t.Fatalf("expected valid pdf, got %q err=%v", k, err)
	}

	// Build a minimal in-memory DOCX zip
	var buf bytes.Buffer
	zw := zip.NewWriter(&buf)
	w, err := zw.Create("word/document.xml")
	if err != nil {
		t.Fatalf("create xml: %v", err)
	}
	_, _ = w.Write([]byte(`<w:document><w:body><w:p><w:r><w:t>Alex Doe</w:t></w:r></w:p><w:p><w:r><w:t>Built Go APIs with PostgreSQL</w:t></w:r></w:p></w:body></w:document>`))
	_ = zw.Close()

	kind, err := DetectFileKind("alex.docx", buf.Bytes())
	if err != nil || kind != KindDOCX {
		t.Fatalf("expected docx, got %q err=%v", kind, err)
	}
	text, err := ExtractDOCXText(buf.Bytes())
	if err != nil {
		t.Fatalf("extract docx: %v", err)
	}
	if !strings.Contains(text, "Built Go APIs with PostgreSQL") {
		t.Fatalf("unexpected docx text: %q", text)
	}
}
