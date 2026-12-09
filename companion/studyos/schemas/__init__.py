"""Pydantic schema registry for StudyOS."""

from pydantic import BaseModel

from studyos.schemas.common import Localized, SyncRecord
from studyos.schemas.data import (
    AchievementState,
    AssessmentResult,
    DailyLog,
    Enrollment,
    FlashcardDeck,
    FlashcardItem,
    FsrsCardState,
    MilestoneState,
    Profile,
    RoadmapData,
    StudySession,
)
from studyos.schemas.track import (
    PlacementBandRule,
    PlacementQuestion,
    PlacementSection,
    PlacementTest,
    ResourceItem,
    ResourceList,
    RoadmapPhaseTemplate,
    RoadmapTaskTemplate,
    RoadmapTemplate,
    RoadmapWeekTemplate,
    Track,
)

EXPORTABLE_SCHEMAS: dict[str, type[BaseModel]] = {
    "track": Track,
    "resources": ResourceList,
    "roadmap-template": RoadmapTemplate,
    "placement-test": PlacementTest,
    "profile": Profile,
    "enrollment": Enrollment,
    "daily-log": DailyLog,
    "roadmap": RoadmapData,
    "assessment": AssessmentResult,
    "flashcard-deck": FlashcardDeck,
    "achievements": AchievementState,
}

__all__ = [
    "AchievementState",
    "AssessmentResult",
    "DailyLog",
    "EXPORTABLE_SCHEMAS",
    "Enrollment",
    "FlashcardDeck",
    "FlashcardItem",
    "FsrsCardState",
    "Localized",
    "MilestoneState",
    "PlacementBandRule",
    "PlacementQuestion",
    "PlacementSection",
    "PlacementTest",
    "Profile",
    "ResourceItem",
    "ResourceList",
    "RoadmapData",
    "RoadmapPhaseTemplate",
    "RoadmapTaskTemplate",
    "RoadmapTemplate",
    "RoadmapWeekTemplate",
    "StudySession",
    "SyncRecord",
    "Track",
]
