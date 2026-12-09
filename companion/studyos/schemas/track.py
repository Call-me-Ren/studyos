"""Track Pack schemas (public subject definitions)."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

from studyos.schemas.common import Localized

ExerciseType = Literal[
    "mcq",
    "fill-blank",
    "short-answer",
    "predict-output",
    "essay",
    "code",
    "audio-response",
    "timed-reading",
    "listening",
    "flashcard",
]


class Track(BaseModel):
    """Track Pack manifest (tracks/<slug>/track.json)."""

    schemaVersion: Literal[1] = 1
    id: str = Field(pattern=r"^[a-z0-9-]+$")
    name: Localized
    description: Localized
    color: str = Field(pattern=r"^#[0-9A-Fa-f]{6}$")
    icon: str = Field(min_length=1)
    skills: list[str] = Field(min_length=1)
    levels: list[str] = Field(min_length=1)
    modules: list[str] = Field(default_factory=list)


class ResourceItem(BaseModel):
    """A single curated external learning resource."""

    id: str = Field(min_length=1)
    title: Localized
    type: Literal["website", "book", "video", "course", "app", "docs"]
    url: str = Field(pattern=r"^https?://.+")
    level: str = Field(min_length=1)
    free: bool
    language: Literal["en", "vi", "bilingual"]
    skills: list[str] = Field(default_factory=list)
    notes: Localized | None = None


class ResourceList(BaseModel):
    """Curated resource catalog for a track (tracks/<slug>/resources.json)."""

    schemaVersion: Literal[1] = 1
    trackId: str = Field(pattern=r"^[a-z0-9-]+$")
    resources: list[ResourceItem] = Field(default_factory=list)


class RoadmapTaskTemplate(BaseModel):
    """Template task inside a roadmap week."""

    id: str = Field(min_length=1)
    title: Localized
    skill: str = Field(min_length=1)
    level: str = Field(min_length=1)
    estMinutes: int = Field(ge=5, le=300)
    exerciseType: ExerciseType | None = None
    resourceRefs: list[str] = Field(default_factory=list)


class RoadmapWeekTemplate(BaseModel):
    """Template week inside a roadmap phase."""

    week: int = Field(ge=1)
    title: Localized
    tasks: list[RoadmapTaskTemplate] = Field(min_length=1)


class RoadmapPhaseTemplate(BaseModel):
    """Template phase inside a track roadmap."""

    id: str = Field(min_length=1)
    title: Localized
    weeks: list[RoadmapWeekTemplate] = Field(min_length=1)


class RoadmapTemplate(BaseModel):
    """Public roadmap template (tracks/<slug>/roadmap.template.json)."""

    schemaVersion: Literal[1] = 1
    trackId: str = Field(pattern=r"^[a-z0-9-]+$")
    phases: list[RoadmapPhaseTemplate] = Field(min_length=1)


class PlacementQuestion(BaseModel):
    """Single diagnostic item inside a placement test."""

    id: str = Field(min_length=1)
    type: Literal["mcq", "predict-output", "short-answer", "self-rating"] = "mcq"
    skill: str = Field(min_length=1)
    level: str = Field(min_length=1)
    prompt: Localized
    codeSnippet: str | None = None
    passage: str | None = None
    options: list[str] = Field(default_factory=list)
    correctIndex: int | None = Field(default=None, ge=0)
    explanation: Localized | None = None
    points: int = Field(default=1, ge=1, le=5)


class PlacementSection(BaseModel):
    """Section grouping diagnostic questions by skill or stage."""

    id: str = Field(min_length=1)
    title: Localized
    instructions: Localized
    questions: list[PlacementQuestion] = Field(min_length=1)


class PlacementBandRule(BaseModel):
    """Maps a percentage score threshold (0-100) to an estimated level and weeks to skip."""

    minPercent: float = Field(ge=0, le=100)
    level: str = Field(min_length=1)
    skipMaxLevel: str | None = None
    recommendation: Localized


class PlacementTest(BaseModel):
    """Placement test definition (tracks/<slug>/placement/test.json)."""

    schemaVersion: Literal[1] = 1
    trackId: str = Field(pattern=r"^[a-z0-9-]+$")
    title: Localized
    description: Localized
    estimatedMinutes: int = Field(ge=5, le=90)
    sections: list[PlacementSection] = Field(min_length=1)
    scoringRules: list[PlacementBandRule] = Field(min_length=1)


PracticeExerciseKind = Literal[
    "python-code",
    "ielts-reading",
    "ielts-writing",
    "ielts-listening",
]


class PythonTestCase(BaseModel):
    """Automated Python assertion test evaluated against learner solution."""

    id: str = Field(min_length=1)
    description: Localized
    assertionCode: str = Field(min_length=1)


class PracticeQuestion(BaseModel):
    """Multiple-choice question for IELTS Reading or Listening practice."""

    id: str = Field(min_length=1)
    prompt: Localized
    options: list[str] = Field(min_length=2)
    correctIndex: int = Field(ge=0)
    explanation: Localized | None = None


class PracticeExercise(BaseModel):
    """Single interactive practice item inside a Track Pack."""

    schemaVersion: Literal[1] = 1
    id: str = Field(pattern=r"^[a-z0-9-]+$")
    trackId: str = Field(pattern=r"^[a-z0-9-]+$")
    kind: PracticeExerciseKind
    title: Localized
    instructions: Localized
    level: str = Field(min_length=1)
    estMinutes: int = Field(ge=3, le=120)
    starterCode: str | None = None
    testCases: list[PythonTestCase] = Field(default_factory=list)
    solutionHint: Localized | None = None
    passage: str | None = None
    transcript: str | None = None
    speechText: str | None = None
    wordTargetMin: int | None = Field(default=None, ge=50, le=1000)
    writingTaskType: Literal["task1", "task2"] | None = None
    questions: list[PracticeQuestion] = Field(default_factory=list)


class PracticeExerciseSet(BaseModel):
    """Collection of interactive exercises (tracks/<slug>/exercises/*.json)."""

    schemaVersion: Literal[1] = 1
    trackId: str = Field(pattern=r"^[a-z0-9-]+$")
    exercises: list[PracticeExercise] = Field(min_length=1)
