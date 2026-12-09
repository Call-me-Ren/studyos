"""Unit tests for the studyos CLI."""

from __future__ import annotations

import json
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
