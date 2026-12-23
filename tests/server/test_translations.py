"""Tests verifying that texts are translated into the active language"""

from pathlib import Path

import pytest
from django.test import override_settings
from django.urls import reverse

from dev.football.core.factories import GroupFactory
from tests import request_search


@pytest.fixture(autouse=True)
def french(client_super_admin):
    """Requests French pages, using the test-only translations in ./locale"""
    client_super_admin.defaults["HTTP_ACCEPT_LANGUAGE"] = "fr"
    with override_settings(LOCALE_PATHS=[Path(__file__).parent / "locale"]):
        yield


def test_templates(client_super_admin):
    """Verify that template texts are translated, and escaped"""
    content = client_super_admin.get(reverse("admin:index")).content.decode()

    assert "Recherche rapide..." in content
    assert 'placeholder="Rechercher..."' in content
    assert 'aria-label="rechercher sur le &quot;site&quot;"' in content
    # inside a JS string
    assert r"isMac ? 'Touche \u0027Commande\u0027' : 'Control'" in content


def test_script_texts(client_super_admin):
    """Verify that the texts used by search.js are translated, and escaped"""
    content = client_super_admin.get(reverse("admin:index")).content.decode()

    assert 'data-text-searching="Recherche en cours..."' in content
    assert 'data-text-no-results="Aucun résultat pour &quot;{query}&quot;"' in content
    # no translation, so falls back to English
    assert 'data-text-error="An unexpected error occurred"' in content


@pytest.mark.parametrize(
    "objects,expected",
    [
        (1, "Résultats : 1 application, 1 modèle et 1 objet"),
        (2, "Résultats : 1 application, 1 modèle et 2 objets"),
    ],
)
def test_search(client_super_admin, objects, expected):
    """Verify that suffixes and counts are translated, with the language's plural rules"""
    for i in range(objects):
        GroupFactory(name=f"Internal {i}")

    data = request_search(client_super_admin, query="internal").json()

    app = data["results"]["apps"][0]
    assert app["suffix"] == "- application"
    assert app["models"][0]["suffix"] == "- modèle"
    assert data["counts_text"] == expected


def test_search_zero(client_super_admin):
    """Verify that zero is singular, unlike in English"""
    data = request_search(client_super_admin, query="").json()

    assert data["counts_text"] == "Résultats : 0 application, 0 modèle et 0 objet"
