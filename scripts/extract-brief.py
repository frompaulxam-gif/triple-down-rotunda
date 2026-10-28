#!/usr/bin/env python3
"""Extract the approved Triple Down DOCX without rewriting its copy.

Usage: python3 scripts/extract-brief.py input.docx src/brief-content.json

Block IDs are zero-based, top-level Word body paragraphs/tables. Empty
paragraphs count; the final section properties element does not. All route and
section ranges are inclusive. This mapping targets the approved 606-block brief
and deliberately fails if its structure changes, rather than silently assigning
old block numbers to new copy. Generated JSON contains no absolute input path.
"""

import argparse
import hashlib
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET
import zipfile


W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
NS = {"w": W[1:-1]}

# The supplied URL and SEO tables use trailing slashes throughout.
ROUTE_RANGES = (
    ("/", 13, 62),
    ("/services/", 65, 116),
    ("/services/programming-experience/", 119, 151),
    ("/services/growth-revenue-strategy/", 154, 190),
    ("/services/venue-space-development/", 193, 225),
    ("/services/brand-positioning/", 228, 260),
    ("/services/community-expansion/", 263, 295),
    ("/how-we-work/", 298, 335),
    ("/about/", 343, 378),
    ("/clients/", 382, 386),
    ("/projects/", 390, 399),
    ("/projects/moonshine-website/", 402, 425),
    ("/contact/", 428, 456),
)

SECTION_STARTS = (6, 12, 63, 117, 152, 191, 226, 261, 296, 341,
                  379, 387, 400, 426, 458, 486, 587, 597)

OPTIONAL_RANGES = (
    ("blueprint", "/how-we-work/", 336, 340, "optional"),
    ("numerical-experience", "/about/", 370, 373, "optional-unverified"),
    ("cookie-interface", None, 477, 485, "conditional"),
    ("future-service-pages", None, 486, 586, "optional"),
    ("future-service-metadata", None, 594, 595, "optional"),
)

# These reference the brief's own final confirmation list, not new copy.
CONFIRMATION_REFERENCES = {
    598: {"relatedBlockIds": [467, 468], "placeholderBlockIds": [467, 468]},
    599: {"relatedBlockIds": [433, 448], "placeholderBlockIds": [433, 448]},
    600: {"relatedBlockIds": []},
    601: {"relatedBlockIds": [366, 367, 368, 369],
          "placeholderBlockIds": [369]},
    602: {"relatedBlockIds": [370, 371, 372, 373]},
    603: {"relatedBlockIds": [336, 337, 338, 339, 340]},
    604: {"relatedBlockIds": list(range(402, 426))},
    605: {"relatedBlockIds": list(range(390, 400))},
}


def paragraph_text(paragraph):
    """Preserve visible run text, tabs and explicit Word line breaks."""
    parts = []
    for element in paragraph.iter():
        if element.tag == W + "t":
            parts.append(element.text or "")
        elif element.tag == W + "tab":
            parts.append("\t")
        elif element.tag == W + "cr" or (
            element.tag == W + "br"
            and element.get(W + "type", "textWrapping") == "textWrapping"
        ):
            parts.append("\n")
        elif element.tag == W + "noBreakHyphen":
            parts.append("\u2011")
        elif element.tag == W + "softHyphen":
            parts.append("\u00ad")
    return "".join(parts)


def table_rows(table):
    """Retain cell boundaries and separate multiple cell paragraphs."""
    return [
        ["\n".join(paragraph_text(p) for p in cell.findall("w:p", NS))
         for cell in row.findall("w:tc", NS)]
        for row in table.findall("w:tr", NS)
    ]


def extract_blocks(input_path):
    with zipfile.ZipFile(input_path) as document:
        body = ET.fromstring(document.read("word/document.xml")).find("w:body", NS)
        if body is None:
            raise ValueError("The DOCX has no Word document body.")
        blocks = []
        for element in body:
            block_id = len(blocks)
            if element.tag == W + "p":
                style = element.find("w:pPr/w:pStyle", NS)
                blocks.append({
                    "id": block_id,
                    "style": style.get(W + "val", "") if style is not None else "",
                    "text": paragraph_text(element),
                })
            elif element.tag == W + "tbl":
                blocks.append({"id": block_id, "type": "table",
                               "rows": table_rows(element)})
            elif element.tag != W + "sectPr":
                raise ValueError("Unsupported top-level Word body element: " + element.tag)
        return blocks


def check_brief_structure(blocks):
    if len(blocks) != 606:
        raise ValueError(f"Expected the approved 606-block brief; found {len(blocks)}.")
    starts = tuple(
        block["id"] for block in blocks
        if block.get("style") == "Heading1"
        and re.match(r"^(?:[1-9]|1[0-8])\s+", block["text"])
    )
    if starts != SECTION_STARTS:
        raise ValueError("The 18 section starts differ from the approved brief.")
    table_ids = [b["id"] for b in blocks if b.get("type") == "table"]
    if table_ids != [10, 456, 589, 592, 595]:
        raise ValueError("The approved table positions have changed.")
    # The brief styles H3 content as Heading1: keep that style verbatim.
    for index in (130, 132, 134, 136, 145, 147):
        if not blocks[index]["text"].startswith("H3: "):
            raise ValueError(f"Expected H3 copy at block {index}.")
    for path, start, end in ROUTE_RANGES:
        if not any(b.get("text", "").startswith("H1: ")
                   for b in blocks[start:end + 1]):
            raise ValueError(f"Missing page H1 within the mapped route {path}.")
        if path != "/" and not any(
            b.get("text") == "URL: " + path
            for b in blocks[max(0, start - 3):start]
        ):
            raise ValueError(f"The supplied URL no longer precedes {path}.")


def metadata_from_tables(blocks):
    metadata = {}
    for table_id in (589, 592):
        rows = blocks[table_id]["rows"]
        if rows[0] != ["Page URL", "SEO title", "Meta description"]:
            raise ValueError(f"Unexpected metadata table header at block {table_id}.")
        for row in rows[1:]:
            if len(row) != 3 or row[0] in metadata:
                raise ValueError("Invalid or duplicate SEO table row.")
            metadata[row[0]] = {"seoTitle": row[1], "description": row[2]}
    if set(metadata) != {path for path, _, _ in ROUTE_RANGES}:
        raise ValueError("Core SEO metadata does not match the 13 required routes.")
    return metadata


def build_content(input_path):
    blocks = extract_blocks(input_path)
    check_brief_structure(blocks)
    metadata = metadata_from_tables(blocks)
    sections = [
        {"number": index + 1, "start": start,
         "end": SECTION_STARTS[index + 1] - 1 if index + 1 < 18 else len(blocks) - 1,
         "title": blocks[start]["text"]}
        for index, start in enumerate(SECTION_STARTS)
    ]
    optional = [
        {"id": key, "path": path, "start": start, "end": end,
         "status": status, "title": blocks[start]["text"]}
        for key, path, start, end, status in OPTIONAL_RANGES
    ]
    pending = [
        {"id": block_id, "text": blocks[block_id]["text"],
         "status": "pending", **references}
        for block_id, references in CONFIRMATION_REFERENCES.items()
    ]
    return {
        "source": {"filename": input_path.name,
                   "sha256": hashlib.sha256(input_path.read_bytes()).hexdigest()},
        "blocks": blocks,
        "routes": [{"path": path, "start": start, "end": end, **metadata[path]}
                   for path, start, end in ROUTE_RANGES],
        "sections": sections,
        "optionalSections": optional,
        "pendingConfirmations": pending,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input_docx", type=Path)
    parser.add_argument("output_json", type=Path)
    args = parser.parse_args()
    try:
        content = build_content(args.input_docx)
    except (OSError, ValueError, zipfile.BadZipFile, ET.ParseError, KeyError) as error:
        parser.exit(1, f"Brief extraction failed: {error}\n")
    args.output_json.parent.mkdir(parents=True, exist_ok=True)
    args.output_json.write_text(json.dumps(content, ensure_ascii=False, indent=2) + "\n",
                                encoding="utf-8")
    print(f"Extracted {len(content['blocks'])} blocks, {len(content['sections'])} sections, "
          f"{len(content['routes'])} core routes and "
          f"{sum(b.get('type') == 'table' for b in content['blocks'])} tables.")


if __name__ == "__main__":
    main()
