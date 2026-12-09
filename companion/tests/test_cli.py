"""Unit tests for the studyos CLI."""

from __future__ import annotations

import json
import sqlite3
import zipfile
from pathlib import Path

from typer.testing import CliRunner

from studyos.cli import app

runner = CliRunner()


def test_export_schema_and_validate_data(tmp_path: Path) -> None:
    schema_dir = tmp_path / "schemas"
    res = runner.invoke(app, ["export-schema", "--out-dir", str(schema_dir)])
    assert res.exit_code == 0
    assert (schema_dir / "track.schema.json").exists()
    assert (schema_dir / "profile.schema.json").exists()

    data_dir = tmp_path / "data"
    data_dir.mkdir()
    (data_dir / "profile.json").write_text(
        json.dumps({"schemaVersion": 1, "displayName": "Cuong"}),
        encoding="utf-8",
    )
    val_res = runner.invoke(app, ["validate", str(data_dir)])
    assert val_res.exit_code == 0


def test_validate_tracks_fails_on_empty_dir(tmp_path: Path) -> None:
    res = runner.invoke(app, ["validate-tracks", "--tracks-dir", str(tmp_path)])
    assert res.exit_code == 1


def test_import_anki_apkg(tmp_path: Path) -> None:
    db_path = tmp_path / "collection.anki2"
    conn = sqlite3.connect(db_path)
    conn.execute("CREATE TABLE notes (id INTEGER PRIMARY KEY, flds TEXT, tags TEXT)")
    conn.execute(
        "INSERT INTO notes (id, flds, tags) VALUES (?, ?, ?)",
        (1, "<b>mitigate</b>\x1fmake less severe\x1fTrees mitigate heat.", "awl band7"),
    )
    conn.commit()
    conn.close()

    apkg_path = tmp_path / "sample.apkg"
    with zipfile.ZipFile(apkg_path, "w") as zf:
        zf.write(db_path, arcname="collection.anki2")

    out_dir = tmp_path / "flashcards"
    res = runner.invoke(
        app,
        [
            "import-anki",
            str(apkg_path),
            "--track",
            "ielts",
            "--deck-id",
            "sample-anki",
            "--out-dir",
            str(out_dir),
        ],
    )
    assert res.exit_code == 0
    deck_json = json.loads((out_dir / "sample-anki.json").read_text(encoding="utf-8"))
    assert deck_json["deckId"] == "sample-anki"
    assert deck_json["cards"][0]["front"] == "mitigate"
    assert deck_json["cards"][0]["back"] == "make less severe"
