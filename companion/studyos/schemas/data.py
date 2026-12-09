"""Personal learning data schemas (stored in private studyos-data repo)."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

from studyos.schemas.common import Localized, SyncRecord


class Profile(BaseModel):
    """Learner profile and preferences (data/profile.json)."""

    schemaVersion: Literal[1] = 1
    displayName: str = Field(default="Learner", min_length=1)
    locale: Literal["vi", "en"] = "vi"
    theme: Literal["light", "dark", "system"] = "system"
    dailyMinutes: int = Field(default=90, ge=15, le=480)
    adaptiveMode: bool = True
    timezone: str = "Asia/Ho_Chi_Minh"
    dayCutoffHour: int = Field(default=4, ge=0, le=6)
    pomodoroMinutes: int = Field(default=25, ge=5, le=90)
    breakMinutes: int = Field(default=5, ge=1, le=30)


class Enrollment(SyncRecord):
    """Active or paused track enrollment (data/enrollments/<track>.json)."""

    schemaVersion: Literal[1] = 1
    trackId: str = Field(pattern=r"^[a-z0-9-]+$")
    active: bool = True
    currentLevel: str = Field(min_length=1)
    targetLevel: str = Field(min_length=1)
    startedAt: str = Field(min_length=1)


class StudySession(SyncRecord):
    """Single logged focus/study session."""

    trackId: str = Field(pattern=r"^[a-z0-9-]+$")
    taskId: str | None = None
    skill: str | None = None
    startedAt: str = Field(min_length=1)
    endedAt: str = Field(min_length=1)
    durationMinutes: int = Field(ge=1, le=600)
    mode: Literal["pomodoro", "free", "practice"] = "pomodoro"
    notes: str = ""


class DailyLog(BaseModel):
    """Daily study log file (data/logs/YYYY/MM/YYYY-MM-DD.json)."""

    schemaVersion: Literal[1] = 1
    date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    sessions: list[StudySession] = Field(default_factory=list)


class MilestoneState(SyncRecord):
    """Learner progress for a single roadmap task."""

    taskId: str = Field(min_length=1)
    status: Literal["pending", "in_progress", "done", "skipped"] = "pending"
    completedAt: str | None = None
    evidenceRef: str | None = None


class RoadmapData(BaseModel):
    """Personalised track roadmap state (data/roadmaps/<track>.json)."""

    schemaVersion: Literal[1] = 1
    trackId: str = Field(pattern=r"^[a-z0-9-]+$")
    currentLevel: str = Field(min_length=1)
    targetLevel: str = Field(min_length=1)
    milestones: list[MilestoneState] = Field(default_factory=list)


class AssessmentResult(SyncRecord):
    """Placement, checkpoint, or mock test result (data/assessments/<track>/...)."""

    schemaVersion: Literal[1] = 1
    trackId: str = Field(pattern=r"^[a-z0-9-]+$")
    kind: Literal["placement", "mock", "checkpoint"] = "placement"
    takenAt: str = Field(min_length=1)
    score: float = Field(ge=0)
    maxScore: float = Field(gt=0)
    estimatedLevel: str = Field(min_length=1)
    skillBreakdown: dict[str, float] = Field(default_factory=dict)
    summary: str = ""


class FsrsCardState(BaseModel):
    """Persisted FSRS scheduling state compatible with ts-fsrs."""

    due: str = Field(min_length=1)
    stability: float = Field(ge=0)
    difficulty: float = Field(ge=0)
    elapsedDays: int = Field(ge=0)
    scheduledDays: int = Field(ge=0)
    reps: int = Field(ge=0)
    lapses: int = Field(ge=0)
    state: Literal[0, 1, 2, 3] = 0
    lastReview: str | None = None


class FlashcardItem(SyncRecord):
    """Individual flashcard inside a deck."""

    trackId: str = Field(pattern=r"^[a-z0-9-]+$")
    front: str = Field(min_length=1)
    back: str = Field(min_length=1)
    example: str = ""
    tags: list[str] = Field(default_factory=list)
    fsrs: FsrsCardState | None = None


class FlashcardDeck(BaseModel):
    """Flashcard deck file (data/flashcards/<deck>.json)."""

    schemaVersion: Literal[1] = 1
    deckId: str = Field(pattern=r"^[a-z0-9-]+$")
    trackId: str = Field(pattern=r"^[a-z0-9-]+$")
    title: Localized
    cards: list[FlashcardItem] = Field(default_factory=list)


class AchievementState(BaseModel):
    """Unlocked achievement badges (data/achievements.json)."""

    schemaVersion: Literal[1] = 1
    unlocked: dict[str, str] = Field(default_factory=dict)


class PracticeSubmission(SyncRecord):
    """Saved interactive practice submission (data/practice/<track>/<id>.json)."""

    schemaVersion: Literal[1] = 1
    trackId: str = Field(pattern=r"^[a-z0-9-]+$")
    exerciseId: str = Field(min_length=1)
    kind: Literal["python-code", "ielts-reading", "ielts-writing", "ielts-listening"]
    submittedAt: str = Field(min_length=1)
    durationSeconds: int = Field(ge=0)
    codeAnswer: str | None = None
    writingText: str | None = None
    wordCount: int | None = Field(default=None, ge=0)
    mcqAnswers: dict[str, int] = Field(default_factory=dict)
    passedTests: int | None = Field(default=None, ge=0)
    totalTests: int | None = Field(default=None, ge=0)
    scorePercent: float | None = Field(default=None, ge=0, le=100)
    aiFeedback: str | None = None
