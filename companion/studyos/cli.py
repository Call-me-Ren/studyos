"""StudyOS companion CLI."""

from __future__ import annotations

import json
import re
import sqlite3
import subprocess
import tempfile
import zipfile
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
    FlashcardItem,
    Localized,
    PlacementTest,
    PracticeExerciseSet,
    PracticeSubmission,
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

        decks_dir = pack / "decks"
        if decks_dir.exists():
            for deck_file in sorted(decks_dir.glob("*.json")):
                errors.extend(_validate_model(deck_file, FlashcardDeck))

        exercises_dir = pack / "exercises"
        if exercises_dir.exists():
            for ex_file in sorted(exercises_dir.glob("*.json")):
                errors.extend(_validate_model(ex_file, PracticeExerciseSet))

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
        ("practice", PracticeSubmission),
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
    json_summary: Annotated[
        bool,
        typer.Option("--json-summary", help="Print JSON summary to stdout for automations."),
    ] = False,
) -> None:
    """Summarize logged study minutes, practice attempts, and assessments into a weekly report."""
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

    practice_count = 0
    practice_scores: list[float] = []
    practice_dir = data_dir / "practice"
    if practice_dir.exists():
        for pf in sorted(practice_dir.rglob("*.json")):
            sub = PracticeSubmission.model_validate(_load_json(pf))
            if sub.deleted:
                continue
            practice_count += 1
            if sub.scorePercent is not None:
                practice_scores.append(sub.scorePercent)

    latest_assessments: dict[str, str] = {}
    assessments_dir = data_dir / "assessments"
    if assessments_dir.exists():
        for af in sorted(assessments_dir.rglob("*.json")):
            ass = AssessmentResult.model_validate(_load_json(af))
            if not ass.deleted:
                latest_assessments[ass.trackId] = f"{ass.estimatedLevel} ({ass.kind})"

    now = datetime.now(UTC)
    iso_year, iso_week, _ = now.isocalendar()
    report_dir = data_dir / "reports" / "weekly"
    report_dir.mkdir(parents=True, exist_ok=True)
    report_path = report_dir / f"{iso_year}-W{iso_week:02d}.md"

    avg_practice = (
        round(sum(practice_scores) / len(practice_scores), 1) if practice_scores else None
    )

    lines = [
        f"# StudyOS Weekly Report — {iso_year}-W{iso_week:02d}",
        "",
        f"- Generated: {now.isoformat()}",
        f"- Total sessions: {session_count}",
        f"- Total study time: {total_minutes} minutes ({total_minutes / 60:.1f} hours)",
        f"- Practice submissions: {practice_count}"
        + (f" (avg {avg_practice}%)" if avg_practice is not None else ""),
        "",
        "## Breakdown by track",
    ]
    for track_id, mins in sorted(by_track.items()):
        lines.append(f"- **{track_id}**: {mins} minutes ({mins / 60:.1f} hours)")

    if latest_assessments:
        lines.extend(["", "## Latest assessments"])
        for track_id, summary in sorted(latest_assessments.items()):
            lines.append(f"- **{track_id}**: {summary}")

    report_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    if json_summary:
        typer.echo(
            json.dumps(
                {
                    "week": f"{iso_year}-W{iso_week:02d}",
                    "reportPath": str(report_path),
                    "totalSessions": session_count,
                    "totalMinutes": total_minutes,
                    "byTrack": by_track,
                    "practiceCount": practice_count,
                    "averagePracticePercent": avg_practice,
                    "latestAssessments": latest_assessments,
                }
            )
        )
    else:
        typer.echo(f"Wrote weekly report to {report_path}")


def _strip_html(raw: str) -> str:
    return re.sub(r"<[^>]+>", "", raw).replace("&nbsp;", " ").strip()


@app.command("import-anki")
def import_anki(
    apkg_path: Annotated[Path, typer.Argument(help="Path to an Anki .apkg archive.")],
    track_id: Annotated[str, typer.Option("--track", help="Target StudyOS track ID.")] = "ielts",
    deck_id: Annotated[str, typer.Option("--deck-id", help="Output deck ID.")] = "imported-anki",
    out_dir: Annotated[
        Path,
        typer.Option("--out-dir", help="Target flashcards directory."),
    ] = REPO_ROOT / "data" / "flashcards",
) -> None:
    """Import an Anki .apkg file into StudyOS FlashcardDeck JSON format."""
    if not apkg_path.exists():
        typer.echo(f"File not found: {apkg_path}", err=True)
        raise typer.Exit(code=1)

    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        with zipfile.ZipFile(apkg_path, "r") as zf:
            names = zf.namelist()
            db_name = next(
                (n for n in ("collection.anki21", "collection.anki2") if n in names),
                None,
            )
            if not db_name:
                typer.echo("Invalid .apkg: missing collection.anki2/anki21", err=True)
                raise typer.Exit(code=1)
            extracted = Path(zf.extract(db_name, tmp_dir))

        conn = sqlite3.connect(extracted)
        try:
            rows = conn.execute("SELECT id, flds, tags FROM notes").fetchall()
        finally:
            conn.close()

    now_iso = datetime.now(UTC).isoformat().replace("+00:00", "Z")
    cards: list[FlashcardItem] = []
    for idx, (note_id, flds, tags_raw) in enumerate(rows):
        parts = [_strip_html(p) for p in str(flds).split("\x1f")]
        if len(parts) < 2 or not parts[0] or not parts[1]:
            continue
        tags = [t for t in str(tags_raw).split() if t]
        cards.append(
            FlashcardItem(
                id=f"ANKI{note_id}_{idx}",
                createdAt=now_iso,
                updatedAt=now_iso,
                deleted=False,
                trackId=track_id,
                front=parts[0],
                back=parts[1],
                example=parts[2] if len(parts) > 2 else "",
                tags=tags,
            )
        )

    deck = FlashcardDeck(
        schemaVersion=1,
        deckId=deck_id,
        trackId=track_id,
        title=Localized(vi=f"Bộ thẻ Anki: {deck_id}", en=f"Anki Deck: {deck_id}"),
        cards=cards,
    )
    out_dir.mkdir(parents=True, exist_ok=True)
    target = out_dir / f"{deck_id}.json"
    target.write_text(deck.model_dump_json(indent=2) + "\n", encoding="utf-8")
    typer.echo(f"Imported {len(cards)} card(s) to {target}")


if __name__ == "__main__":
    app()
