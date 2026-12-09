"""StudyOS companion CLI."""

from __future__ import annotations

import json
import subprocess
from datetime import UTC, datetime
from pathlib import Path
from typing import Annotated

import typer
from pydantic import BaseModel, ValidationError

from studyos.schemas import (
    EXPORTABLE_SCHEMAS,
    AchievementState,
    AssessmentResult,
    DailyLog,
    Enrollment,
    FlashcardDeck,
    PlacementTest,
    Profile,
    ResourceList,
    RoadmapData,
    RoadmapTemplate,
    Track,
)

app = typer.Typer(help="StudyOS companion CLI for schema export, validation, and git sync.")

REPO_ROOT = Path(__file__).resolve().parents[2]


def _load_json(path: Path) -> object:
    return json.loads(path.read_text(encoding="utf-8"))


def _validate_model(path: Path, model: type[BaseModel]) -> list[str]:
    try:
        data = _load_json(path)
        model.model_validate(data)
        return []
    except (OSError, json.JSONDecodeError, ValidationError) as exc:
        return [f"{path}: {exc}"]


@app.command("export-schema")
def export_schema(
    out_dir: Annotated[
        Path,
        typer.Option(
            "--out-dir",
            help="Output directory for generated JSON Schema files.",
        ),
    ] = REPO_ROOT / "schemas",
) -> None:
    """Export JSON Schema files from Pydantic models (single source of truth)."""
    out_dir.mkdir(parents=True, exist_ok=True)
    for name, model in EXPORTABLE_SCHEMAS.items():
        schema = model.model_json_schema()
        schema["$schema"] = "https://json-schema.org/draft/2020-12/schema"
        target = out_dir / f"{name}.schema.json"
        target.write_text(json.dumps(schema, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        typer.echo(f"Exported {target}")


@app.command("validate-tracks")
def validate_tracks(
    tracks_dir: Annotated[
        Path,
        typer.Option(
            "--tracks-dir",
            help="Path to the public tracks/ directory.",
        ),
    ] = REPO_ROOT / "tracks",
) -> None:
    """Validate all Track Packs under tracks/."""
    if not tracks_dir.exists():
        typer.echo(f"Tracks directory not found: {tracks_dir}", err=True)
        raise typer.Exit(code=1)

    errors: list[str] = []
    pack_dirs = sorted(p for p in tracks_dir.iterdir() if p.is_dir() and not p.name.startswith("."))
    if not pack_dirs:
        typer.echo("No track packs found.", err=True)
        raise typer.Exit(code=1)

    for pack in pack_dirs:
        track_file = pack / "track.json"
        if not track_file.exists():
            errors.append(f"{pack}: missing track.json")
            continue
        errors.extend(_validate_model(track_file, Track))

        resources_file = pack / "resources.json"
        if resources_file.exists():
            errors.extend(_validate_model(resources_file, ResourceList))

        roadmap_file = pack / "roadmap.template.json"
        if roadmap_file.exists():
            errors.extend(_validate_model(roadmap_file, RoadmapTemplate))

        placement_file = pack / "placement" / "test.json"
        if placement_file.exists():
            errors.extend(_validate_model(placement_file, PlacementTest))

    if errors:
        for err in errors:
            typer.echo(f"ERROR: {err}", err=True)
        raise typer.Exit(code=1)

    typer.echo(f"Validated {len(pack_dirs)} track pack(s) successfully.")


@app.command("validate")
def validate_data(
    data_dir: Annotated[
        Path,
        typer.Argument(help="Path to personal data/ directory (studyos-data clone)."),
    ] = REPO_ROOT / "data",
) -> None:
    """Validate personal learning data files in data/."""
    if not data_dir.exists():
        typer.echo(f"Data directory not found: {data_dir} (skipping or clone studyos-data)")
        raise typer.Exit(code=1)

    errors: list[str] = []
    checks: list[tuple[Path, type[BaseModel]]] = []

    if (data_dir / "profile.json").exists():
        checks.append((data_dir / "profile.json", Profile))
    if (data_dir / "achievements.json").exists():
        checks.append((data_dir / "achievements.json", AchievementState))

    for folder, model in [
        ("enrollments", Enrollment),
        ("roadmaps", RoadmapData),
        ("flashcards", FlashcardDeck),
    ]:
        sub = data_dir / folder
        if sub.exists():
            for f in sorted(sub.glob("*.json")):
                checks.append((f, model))

    for folder, model in [
        ("logs", DailyLog),
        ("assessments", AssessmentResult),
    ]:
        sub = data_dir / folder
        if sub.exists():
            for f in sorted(sub.rglob("*.json")):
                checks.append((f, model))

    for file_path, model in checks:
        errors.extend(_validate_model(file_path, model))

    if errors:
        for err in errors:
            typer.echo(f"ERROR: {err}", err=True)
        raise typer.Exit(code=1)

    typer.echo(f"Validated {len(checks)} data file(s) successfully.")


@app.command("sync")
def sync_data(
    data_dir: Annotated[
        Path,
        typer.Argument(help="Path to personal data/ git repository."),
    ] = REPO_ROOT / "data",
    message: Annotated[
        str,
        typer.Option("--message", "-m"),
    ] = "chore(data): sync studyos progress",
) -> None:
    """Pull with rebase, validate schemas, commit, and push studyos-data."""
    if not (data_dir / ".git").exists():
        typer.echo(f"Not a git repository: {data_dir}", err=True)
        raise typer.Exit(code=1)

    subprocess.run(["git", "-C", str(data_dir), "pull", "--rebase"], check=True)
    validate_data(data_dir)

    status = subprocess.run(
        ["git", "-C", str(data_dir), "status", "--porcelain"],
        check=True,
        capture_output=True,
        text=True,
    )
    if not status.stdout.strip():
        typer.echo("No local data changes to push.")
        return

    subprocess.run(["git", "-C", str(data_dir), "add", "."], check=True)
    subprocess.run(["git", "-C", str(data_dir), "commit", "-m", message], check=True)
    subprocess.run(["git", "-C", str(data_dir), "push"], check=True)
    typer.echo("Synced studyos-data successfully.")


@app.command("report")
def weekly_report(
    data_dir: Annotated[
        Path,
        typer.Argument(help="Path to personal data/ directory."),
    ] = REPO_ROOT / "data",
) -> None:
    """Summarize logged study minutes from data/logs/ into a weekly report."""
    logs_dir = data_dir / "logs"
    if not logs_dir.exists():
        typer.echo(f"No logs directory found at {logs_dir}", err=True)
        raise typer.Exit(code=1)

    total_minutes = 0
    by_track: dict[str, int] = {}
    session_count = 0

    for log_file in sorted(logs_dir.rglob("*.json")):
        daily = DailyLog.model_validate(_load_json(log_file))
        for s in daily.sessions:
            if s.deleted:
                continue
            session_count += 1
            total_minutes += s.durationMinutes
            by_track[s.trackId] = by_track.get(s.trackId, 0) + s.durationMinutes

    now = datetime.now(UTC)
    iso_year, iso_week, _ = now.isocalendar()
    report_dir = data_dir / "reports" / "weekly"
    report_dir.mkdir(parents=True, exist_ok=True)
    report_path = report_dir / f"{iso_year}-W{iso_week:02d}.md"

    lines = [
        f"# StudyOS Weekly Report — {iso_year}-W{iso_week:02d}",
        "",
        f"- Generated: {now.isoformat()}",
        f"- Total sessions: {session_count}",
        f"- Total study time: {total_minutes} minutes ({total_minutes / 60:.1f} hours)",
        "",
        "## Breakdown by track",
    ]
    for track_id, mins in sorted(by_track.items()):
        lines.append(f"- **{track_id}**: {mins} minutes ({mins / 60:.1f} hours)")

    report_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    typer.echo(f"Wrote weekly report to {report_path}")


if __name__ == "__main__":
    app()
