"""Unit tests for StudyOS Pydantic schemas."""

from __future__ import annotations

import pytest
from pydantic import ValidationError

from studyos.schemas import (
    DailyLog,
    Localized,
    PracticeExercise,
    PracticeExerciseSet,
    PracticeSubmission,
    Profile,
    PythonTestCase,
    ResourceItem,
    ResourceList,
    StudySession,
    Track,
)


def test_track_valid_and_invalid_color() -> None:
    track = Track(
        id="python",
        name=Localized(vi="Lập trình Python", en="Python Programming"),
        description=Localized(vi="Học từ đầu", en="From scratch"),
        color="#3776AB",
        icon="terminal",
        skills=["fundamentals"],
        levels=["L0", "L1"],
        modules=["quiz", "code-exercise"],
    )
    assert track.schemaVersion == 1

    with pytest.raises(ValidationError):
        Track(
            id="bad",
            name=Localized(vi="a", en="b"),
            description=Localized(vi="a", en="b"),
            color="blue",
            icon="code",
            skills=["a"],
            levels=["L0"],
        )


def test_profile_defaults() -> None:
    profile = Profile()
    assert profile.locale == "vi"
    assert profile.dayCutoffHour == 4
    assert profile.timezone == "Asia/Ho_Chi_Minh"


def test_daily_log_and_resource_validation() -> None:
    log = DailyLog(
        date="2026-12-09",
        sessions=[
            StudySession(
                id="01JF1234567890ABCDEFGHJKMN",
                createdAt="2026-12-09T13:00:00Z",
                updatedAt="2026-12-09T13:25:00Z",
                trackId="ielts",
                startedAt="2026-12-09T13:00:00Z",
                endedAt="2026-12-09T13:25:00Z",
                durationMinutes=25,
                mode="pomodoro",
            )
        ],
    )
    assert len(log.sessions) == 1

    resources = ResourceList(
        trackId="ielts",
        resources=[
            ResourceItem(
                id="bc-learnenglish",
                title=Localized(vi="British Council", en="British Council"),
                type="website",
                url="https://learnenglish.britishcouncil.org",
                level="A2-C1",
                free=True,
                language="en",
                skills=["listening", "reading"],
            )
        ],
    )
    assert resources.resources[0].free is True


def test_practice_exercise_and_submission_validation() -> None:
    ex_set = PracticeExerciseSet(
        trackId="python",
        exercises=[
            PracticeExercise(
                id="py-add",
                trackId="python",
                kind="python-code",
                title=Localized(vi="Cộng", en="Add"),
                instructions=Localized(vi="Viết add", en="Write add"),
                level="L0",
                estMinutes=5,
                starterCode="def add(a, b): return a + b",
                testCases=[
                    PythonTestCase(
                        id="t1",
                        description=Localized(vi="Basic", en="Basic"),
                        assertionCode="assert add(2, 3) == 5",
                    )
                ],
            )
        ],
    )
    assert len(ex_set.exercises) == 1

    sub = PracticeSubmission(
        id="01JF1234567890ABCDEFGHJKMN",
        createdAt="2026-12-09T14:00:00Z",
        updatedAt="2026-12-09T14:00:00Z",
        trackId="python",
        exerciseId="py-add",
        kind="python-code",
        submittedAt="2026-12-09T14:00:00Z",
        durationSeconds=95,
        codeAnswer="def add(a, b): return a + b",
        passedTests=1,
        totalTests=1,
        scorePercent=100.0,
    )
    assert sub.passedTests == 1
