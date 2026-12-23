# Dev

This directory holds a basic Django project, with multiple apps and models, 
to allow for easy local development and testing.

The theme is "football"; hence the "player", "stadiums", "teams" apps. 

[Factories](https://factoryboy.readthedocs.io/en/stable/orms.html) are configured for each model, 
for testing, and to populate your local database.

All commands below are run from the root of the repository, unless stated otherwise.

## Setup

Install [tox](https://tox.wiki), then create and activate a virtual environment for a Python/Django version listed in 
[tox.ini](../tox.ini). For example, for Python 3.14 and Django 6.1:

```sh
tox --devenv venv-py314-dj61 -e py314-dj61
source venv-py314-dj61/bin/activate
```

This installs the package in editable mode, along with the test dependencies.

## Running the server

Create the database and test data (only needed once), then start the server:

```sh
python dev/manage.py migrate
python dev/manage.py testdata
python dev/manage.py runserver
```

The admin is at http://localhost:8000/admin/. Log in with the username `playwright` and password 
`playwright-e2e-testing`.

## Running tests

### Server

```sh
python -m pytest tests/server   # in the active virtual environment
tox -e py314-dj61               # a specific Python/Django version
tox -f py314                    # all Django versions, for a Python version
```

### Browser

These use [Playwright](https://playwright.dev/python/), and need the server to be running, with test data, in another 
terminal:

```sh
python -m playwright install chromium   # only needed once
python -m pytest tests/browser
```

To use another browser, install it and add e.g. `--browser firefox`.

## Translations

The package only provides English texts; users 
[provide their own translations](../README.md#translations), using `admin_site_search/locale/en` as a template.

When adding or changing texts:

1. Run `django-admin makemessages -l en` from the `admin_site_search/` directory (requires 
[gettext](https://www.gnu.org/software/gettext/)), and commit the updated `.po` file. Leave each `msgstr` empty.
2. List the texts in the release notes. Translations are matched on the exact English text, so changed texts are 
displayed in English until users update their translations.

### Spanish example

`dev/locale` contains Spanish translations, set up as a user of the package would. To view them, start the 
server, then either set your browser's preferred language to Spanish, or run this in the browser's console and refresh:

```js
document.cookie = "django_language=es; path=/"   // use "en" to switch back
```

After editing the `.po` file, run `python manage.py compilemessages -l es` from this directory, restart the server, and 
commit both the `.po` and `.mo` files.

### Test translations

The French translations in `tests/server/locale` are only used by tests. After editing them, run `msgfmt` to update the 
`.mo` file, and commit both.
