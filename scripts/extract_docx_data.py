import json
import re
from collections import defaultdict
from pathlib import Path

from docx import Document


ROOT = Path(__file__).resolve().parents[1]
OUT_PRODUCTS = ROOT / "data" / "docx-products-extracted.json"
OUT_ATTRS = ROOT / "data" / "docx-attribute-mapping.json"


DOCX_FILES = sorted(ROOT.glob("*.docx"))
PRICE_LIST_PATTERN = re.compile(r"price\s*list", re.IGNORECASE)
ALLOWED_PHARMACERIS_CATEGORIES = {
    "Pharmaceris H",
    "Pharmaceris T",
    "Pharmaceris W",
    "Pharmaceris N",
    "Pharmaceris E",
}
SERIAL_RE = re.compile(r"^\d+$")
NUM_RE = re.compile(r"^\d+(?:\.\d+)?$")
SIZE_RE = re.compile(r"(\d+(?:[\.,]\d+)?)\s*(ML|MG|G|KG|L)\b", re.IGNORECASE)
SPF_RE = re.compile(r"\bSPF\s*(\d{1,3})\b", re.IGNORECASE)
PERCENT_RE = re.compile(r"(\d+(?:[\.,]\d+)?)\s*%")


def clean(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").replace("\n", " ")).strip()


def slugify(text: str) -> str:
    value = re.sub(r"[^a-z0-9]+", "-", (text or "").lower())
    return value.strip("-")


def infer_line_code(text: str):
    m = re.search(r"\bPHARM(?:A|C)?CERIS\s+([A-Z])\b", (text or "").upper())
    return m.group(1) if m else None


def infer_brand(product_name: str, section_name: str = "") -> str:
    upper = product_name.upper()
    section_upper = (section_name or "").upper()
    if "LIRENE" in upper:
        return "Lirene"
    if "LIRENE" in section_upper:
        return "Lirene"
    if "PHARMACERIS" in upper or "PHARMCERIS" in upper:
        return "Pharmaceris"
    if "PHARMACERIS" in section_upper or "PHARMCERIS" in section_upper:
        return "Pharmaceris"
    # Price-list context fallback: non-Lirene rows are Pharmaceris in this sheet.
    return "Pharmaceris"


def infer_category(section_name: str, product_name: str, source_name: str) -> str:
    src = source_name.lower()
    if section_name:
        s = section_name.upper()
        if "LIRENE" in s:
            return "Lirene"
        if "PHARMACERIS H" in s:
            return "Pharmaceris H"
        if "PHARMACERIS T" in s:
            return "Pharmaceris T"
        if "PHARMACERIS W" in s:
            return "Pharmaceris W"
        if "PHARMACERIS N" in s:
            return "Pharmaceris N"
        if "PHARMACERIS E" in s:
            return "Pharmaceris E"

        line = infer_line_code(s)
        if line:
            return f"Pharmaceris {line}"

    if "LIRENE" in product_name.upper():
        return "Lirene"

    line_from_name = infer_line_code(product_name)
    if line_from_name:
        return f"Pharmaceris {line_from_name}"

    if "hair and scalp" in src:
        return "Pharmaceris H"
    if "acne prone skin" in src:
        return "Pharmaceris T"
    if "discolouration" in src:
        return "Pharmaceris W"
    return "Pharmaceris"


def normalize_category(category: str, brand: str) -> str:
    cat = (category or "").strip()
    if cat.startswith("Pharmaceris "):
        if cat in ALLOWED_PHARMACERIS_CATEGORIES:
            return cat
        return "Pharmaceris Other"
    if brand == "Pharmaceris":
        return "Pharmaceris Other"
    return cat or "Other"


def parse_size_tokens(name: str):
    found = SIZE_RE.findall(name or "")
    values = []
    for amount, unit in found:
        amount = amount.replace(",", ".")
        values.append({"amount": amount, "unit": unit.upper(), "label": f"{amount}{unit.upper()}"})
    return values


def parse_table_products(doc_path: Path):
    document = Document(str(doc_path))
    products = []
    current_section = ""
    row_index = 0

    for table in document.tables:
        for row in table.rows:
            cells = [clean(c.text) for c in row.cells]
            cells = [c for c in cells if c]
            if not cells:
                continue

            first = cells[0].upper()
            merged = " ".join(cells).upper()

            if "PHARMACERIS" in merged and "PRICE LIST" not in merged and "PRODUCT NAME" not in merged and len(cells) <= 4 and not SERIAL_RE.match(cells[0]):
                current_section = clean(cells[0])
                continue

            # Header row
            if "PRODUCT NAME" in merged and ("MRP" in merged or "T.P" in merged):
                continue

            # Product rows are expected like: serial, product name, mrp, tp
            if len(cells) >= 4 and SERIAL_RE.match(cells[0]) and NUM_RE.match(cells[-1]) and NUM_RE.match(cells[-2]):
                serial = int(cells[0])
                name = clean(cells[1])
                mrp = float(cells[-2])
                tp = float(cells[-1])
                if not name:
                    continue

                row_index += 1
                brand = infer_brand(name, current_section)
                category = infer_category(current_section, name, doc_path.name)
                products.append(
                    {
                        "sourceFile": doc_path.name,
                        "sourceType": "table-row",
                        "sourceSection": current_section or None,
                        "sourceSerial": serial,
                        "brand": brand,
                        "category": normalize_category(category, brand),
                        "productName": name,
                        "mrp": mrp,
                        "tp": tp,
                        "currency": "PKR",
                        "slug": slugify(name),
                        "rowOrder": row_index,
                    }
                )
    return products


def parse_docx_inventory():
    all_products = []
    source_summary = []

    for path in DOCX_FILES:
        if PRICE_LIST_PATTERN.search(path.name):
            products = parse_table_products(path)
            all_products.extend(products)
            source_summary.append(
                {
                    "file": path.name,
                    "extractMode": "table",
                    "productsExtracted": len(products),
                    "notes": "",
                }
            )
            continue

        # Other docs are mostly design/image-heavy in this dataset. Keep category presence metadata.
        category = infer_category("", "", path.name)
        source_summary.append(
            {
                "file": path.name,
                "extractMode": "metadata-only",
                "productsExtracted": 0,
                "notes": "No structured table rows available for reliable product extraction from text layer.",
                "inferredCategory": category,
            }
        )

    # De-duplicate on (name + mrp + tp + category)
    dedup = {}
    for p in all_products:
        key = (p["productName"].lower(), p["mrp"], p["tp"], p["category"])
        dedup[key] = p
    products = sorted(dedup.values(), key=lambda x: (x["category"], x["rowOrder"]))

    return products, source_summary


def build_attribute_mapping(products):
    global_attrs = defaultdict(set)
    category_attrs = defaultdict(lambda: defaultdict(set))

    for p in products:
        cat = p["category"] or "Uncategorized"
        name = p["productName"]
        brand = p["brand"]

        # Global attributes
        global_attrs["brand"].add(brand)
        global_attrs["category"].add(cat)

        # Category-scoped inferred attributes
        sizes = parse_size_tokens(name)
        for s in sizes:
            category_attrs[cat]["size_label"].add(s["label"])
            category_attrs[cat]["size_unit"].add(s["unit"])

        spf = SPF_RE.findall(name)
        for s in spf:
            category_attrs[cat]["spf"].add(s)

        perc = PERCENT_RE.findall(name)
        for pct in perc:
            category_attrs[cat]["strength_percent"].add(pct.replace(",", "."))

        # Keep a type-like attribute derived from line
        m = re.search(r"\bPHARMACERIS\s+([A-Z])\b", name.upper())
        if m:
            category_attrs[cat]["line_code"].add(m.group(1))

    return {
        "globalAttributes": [
            {"attributeType": k, "values": sorted(v)}
            for k, v in sorted(global_attrs.items())
        ],
        "categoryAttributes": {
            cat: [
                {"attributeType": attr, "values": sorted(values)}
                for attr, values in sorted(attrs.items())
            ]
            for cat, attrs in sorted(category_attrs.items())
        },
        "notes": [
            "Mapping is inferred from product names in DOCX table rows.",
            "Use admin 'Attribute Types' + 'Manage Values' to formalize these attributes.",
        ],
    }


def main():
    products, source_summary = parse_docx_inventory()
    attribute_mapping = build_attribute_mapping(products)

    OUT_PRODUCTS.parent.mkdir(parents=True, exist_ok=True)

    OUT_PRODUCTS.write_text(
        json.dumps(
            {
                "generatedFrom": [p.name for p in DOCX_FILES],
                "sourceSummary": source_summary,
                "totalProducts": len(products),
                "products": products,
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )

    OUT_ATTRS.write_text(
        json.dumps(
            {
                "generatedFromProductsFile": OUT_PRODUCTS.name,
                "attributeMapping": attribute_mapping,
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )

    print(f"Wrote: {OUT_PRODUCTS}")
    print(f"Wrote: {OUT_ATTRS}")
    print(f"Products extracted: {len(products)}")


if __name__ == "__main__":
    main()
