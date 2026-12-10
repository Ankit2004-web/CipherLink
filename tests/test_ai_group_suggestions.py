"""Tests for AI group name / description suggestion helpers."""

from src.ai_group_suggestions import (
    generate_group_description_suggestions,
    generate_group_name_suggestions,
)


def test_name_suggestions_for_study():
    suggestions = generate_group_name_suggestions("study")
    assert 3 <= len(suggestions) <= 5
    assert all(len(s) <= 50 for s in suggestions)
    assert len({s.casefold() for s in suggestions}) == len(suggestions)
    joined = " ".join(suggestions).casefold()
    assert "study" in joined or "exam" in joined or "focus" in joined


def test_name_suggestions_ignore_short_input():
    assert generate_group_name_suggestions("a") == []
    assert generate_group_name_suggestions("  ") == []


def test_name_suggestions_goa_trip():
    suggestions = generate_group_name_suggestions("Goa trip")
    assert suggestions
    assert any("goa" in s.casefold() for s in suggestions)


def test_description_suggestions_respect_limit():
    suggestions = generate_group_description_suggestions("Weekend Getaway")
    assert 1 <= len(suggestions) <= 3
    assert all(len(s) <= 120 for s in suggestions)


def test_description_improve_uses_existing():
    suggestions = generate_group_description_suggestions(
        "Project Hub",
        "Team notes and updates",
    )
    assert suggestions
    assert all(len(s) <= 120 for s in suggestions)
