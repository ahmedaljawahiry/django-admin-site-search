# Dev

This directory holds a basic Django project, with multiple apps and models, 
to allow for easy local development and testing.

The theme is "football"; hence the "player", "stadiums", "teams" apps. 

[Factories](https://factoryboy.readthedocs.io/en/stable/orms.html) are configured for each model, 
for testing, and to populate your local database.

## Translations

The package only provides English texts; users 
[provide their own translations](../README.md#translations), using `admin_site_search/locale/en` as a template.

When adding or changing texts:

1. Run `django-admin makemessages -l en` from the `admin_site_search/` directory (requires 
[gettext](https://www.gnu.org/software/gettext/)), and commit the updated `.po` file. Leave each `msgstr` empty.
2. List the texts in the release notes. Translations are matched on the exact English text, so changed texts are 
displayed in English until users update their translations.

The French translations in `tests/server/locale` are only used by tests. After editing them, run `msgfmt` to update the 
`.mo` file, and commit both.
