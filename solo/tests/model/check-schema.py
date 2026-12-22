"""Independent #38 schema check. Uses a local installation of jsonschema, no remote refs."""
import json
from pathlib import Path

from jsonschema import Draft202012Validator

HERE = Path(__file__).resolve().parent


def load(name):
    return json.loads((HERE / (name + ".json")).read_text(encoding="utf-8"))


schema = load("../../document/schema/bm-v1.schema")
Draft202012Validator.check_schema(schema)
validator = Draft202012Validator(schema)
for name in ("adr", "m2", "r1"):
    validator.validate(load(name))

invalid = load("invalid")
for i, (name, field, value, code) in enumerate(invalid, 1):
    data = load(name)
    parent = data
    *keys, last = field.split(".")
    for key in keys:
        parent = parent[int(key) if isinstance(parent, list) else key]
    parent[int(last) if isinstance(parent, list) else last] = value
    if validator.is_valid(data):
        raise ValueError(f"Unexpected acceptance: invalid {i} {name} {field} ({code})")
print(f"Draft 2020-12: schema valid, 3 accepted, {len(invalid)} rejected")

v2 = load("../../document/schema/bm-v2.schema")
Draft202012Validator.check_schema(v2)
second = Draft202012Validator(v2)
for name in ("notes", "r1", "m2"):
    item = load(name)
    assert second.is_valid(item) == (name == "notes")
    assert validator.is_valid(item) == (name != "notes")
bad = load("notes")
bad["content"]["document"]["blocks"][-1]["definitions"][0]["content"] = [{"type":"noteRef","noteId":"n"}]
assert not second.is_valid(bad)
print("Draft 2020-12: v1/v2 file isolation and nested note rejection")
