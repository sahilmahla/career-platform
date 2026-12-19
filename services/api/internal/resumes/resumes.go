package resumes

import (
	"archive/zip"
	"bytes"
	"encoding/xml"
	"errors"
	"fmt"
	"io"
	"path/filepath"
	"regexp"
	"strings"
)

const MaxUploadBytes = 5 * 1024 * 1024

// FileKind identifies a validated resume format.
type FileKind string

const (
	KindPDF  FileKind = "pdf"
	KindDOCX FileKind = "docx"
	KindTXT  FileKind = "txt"
)

// ResumeFact represents a single verifiable experience or project bullet.
type ResumeFact struct {
	ID      string `json:"id"`
	Section string `json:"section"`
	Text    string `json:"text"`
}

// StructuredResume is the canonical parsed resume model.
type StructuredResume struct {
	ContactLine string       `json:"contactLine"`
	Summary     string       `json:"summary"`
	Skills      []string     `json:"skills"`
	Bullets     []ResumeFact `json:"bullets"`
	Education   []string     `json:"education"`
	RawText     string       `json:"rawText"`
}

// DetectFileKind validates file extension and magic bytes.
func DetectFileKind(filename string, data []byte) (FileKind, error) {
	if len(data) == 0 {
		return "", errors.New("empty file")
	}
	if len(data) > MaxUploadBytes {
		return "", errors.New("file exceeds 5 MB limit")
	}
	ext := strings.ToLower(filepath.Ext(filename))
	switch ext {
	case ".pdf":
		if len(data) < 4 || string(data[:4]) != "%PDF" {
			return "", errors.New("invalid PDF signature")
		}
		return KindPDF, nil
	case ".docx":
		if len(data) < 4 || data[0] != 0x50 || data[1] != 0x4b {
			return "", errors.New("invalid DOCX zip signature")
		}
		return KindDOCX, nil
	case ".txt", ".md":
		return KindTXT, nil
	default:
		return "", fmt.Errorf("unsupported file extension %q", ext)
	}
}

// ExtractDOCXText extracts plain text from a DOCX archive purely in Go (guarded against zip bombs).
func ExtractDOCXText(data []byte) (string, error) {
	zr, err := zip.NewReader(bytes.NewReader(data), int64(len(data)))
	if err != nil {
		return "", fmt.Errorf("open docx zip: %w", err)
	}
	for _, f := range zr.File {
		if f.Name != "word/document.xml" {
			continue
		}
		const maxXMLBytes = 10 * 1024 * 1024
		rc, err := f.Open()
		if err != nil {
			return "", err
		}
		defer func() { _ = rc.Close() }()

		limited := io.LimitReader(rc, maxXMLBytes+1)
		xmlData, err := io.ReadAll(limited)
		if err != nil {
			return "", err
		}
		if len(xmlData) > maxXMLBytes {
			return "", errors.New("docx XML exceeds safety limit")
		}
		dec := xml.NewDecoder(bytes.NewReader(xmlData))
		var sb strings.Builder
		for {
			tok, err := dec.Token()
			if err == io.EOF {
				break
			}
			if err != nil {
				return "", fmt.Errorf("parse docx xml: %w", err)
			}
			switch t := tok.(type) {
			case xml.StartElement:
				if t.Name.Local == "p" && sb.Len() > 0 {
					sb.WriteByte('\n')
				} else if t.Name.Local == "tab" {
					sb.WriteByte(' ')
				}
			case xml.CharData:
				sb.Write(t)
			}
		}
		return strings.TrimSpace(sb.String()), nil
	}
	return "", errors.New("word/document.xml not found in docx")
}

var (
	bulletPrefixRe = regexp.MustCompile(`^([•·\-*]|\d+[.)])\s+`)
	summaryHeadRe  = regexp.MustCompile(`(?i)^(summary|profile|objective|about)$`)
	expHeadRe      = regexp.MustCompile(`(?i)^(experience|work experience|employment|work history)$`)
	projHeadRe     = regexp.MustCompile(`(?i)^(projects|selected projects)$`)
	skillsHeadRe   = regexp.MustCompile(`(?i)^(skills|technical skills|technologies|tech stack|tools)$`)
	eduHeadRe      = regexp.MustCompile(`(?i)^(education|academic background)$`)
	skillSplitRe   = regexp.MustCompile(`[,|•·;]+`)
)

// ParseStructured parses plain resume text into canonical sections with stable fact IDs.
func ParseStructured(rawText string) StructuredResume {
	normalized := strings.ReplaceAll(rawText, "\r\n", "\n")
	section := "header"
	var header, summary, skillLines, edu []string
	var bullets []ResumeFact
	factNum := 0

	for _, rawLine := range strings.Split(normalized, "\n") {
		line := strings.TrimSpace(rawLine)
		if line == "" {
			continue
		}
		heading := strings.TrimSpace(strings.TrimRight(line, ":-_"))
		switch {
		case summaryHeadRe.MatchString(heading):
			section = "summary"
			continue
		case expHeadRe.MatchString(heading):
			section = "experience"
			continue
		case projHeadRe.MatchString(heading):
			section = "projects"
			continue
		case skillsHeadRe.MatchString(heading):
			section = "skills"
			continue
		case eduHeadRe.MatchString(heading):
			section = "education"
			continue
		}

		clean := strings.TrimSpace(bulletPrefixRe.ReplaceAllString(line, ""))
		switch section {
		case "header":
			if len(header) < 3 {
				header = append(header, line)
			}
		case "summary":
			summary = append(summary, clean)
		case "skills":
			skillLines = append(skillLines, clean)
		case "education":
			edu = append(edu, clean)
		case "experience", "projects":
			if len(clean) >= 8 {
				factNum++
				bullets = append(bullets, ResumeFact{
					ID:      fmt.Sprintf("fact-%d", factNum),
					Section: section,
					Text:    clean,
				})
			}
		}
	}

	seen := make(map[string]bool)
	var skills []string
	for _, s := range skillSplitRe.Split(strings.Join(skillLines, ", "), -1) {
		trimmed := strings.TrimSpace(s)
		key := strings.ToLower(trimmed)
		if len(trimmed) >= 2 && len(trimmed) <= 40 && !seen[key] {
			seen[key] = true
			skills = append(skills, trimmed)
		}
	}

	return StructuredResume{
		ContactLine: strings.Join(header, " · "),
		Summary:     strings.Join(summary, " "),
		Skills:      skills,
		Bullets:     bullets,
		Education:   edu,
		RawText:     strings.TrimSpace(rawText),
	}
}
