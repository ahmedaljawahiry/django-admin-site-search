document.addEventListener('alpine:init', () => {
    /**
     * Global state for toggling search modal.
     */
    Alpine.store('search', {
        isOpen: false,
        toggle() { this.isOpen = !this.isOpen },
        close() { this.isOpen = false }
    })

    /**
     * Capture keyboard events to toggle search modal.
     */
    document.addEventListener('keydown', (event) => {
      if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
          Alpine.store('search').toggle();
          event.preventDefault();
      } else if (event.key === 'Escape') {
          Alpine.store('search').close();
      }
    });

    /**
     * Appends an 's' if the count is not one. Only used if the response has no counts_text.
     */
    function pluralise(word, count) {
        return `${count} ${word}${count !== 1 ? 's' : ''}`
    }

    /**
     * Retrieves the admin search path from the script element's data-search-path attribute.
     *
     * This method allows us to reverse admin:index in the template.
     */
    function getSearchPath() {
        const scriptElement = document.getElementById('admin-site-search-script');

        let path = scriptElement?.dataset.searchPath;
        if (!path) {
            path = "/admin/search/";
            console.warn("admin-site-search", `Failed to detect admin search path (default=${path})`);
        }

        return path;
    }

    /**
     * Retrieves the (translated) texts from the script element's data-text-* attributes, falling
     * back to English if they're missing (e.g. if head.html has been overridden).
     */
    function getTexts() {
        const data = document.getElementById('admin-site-search-script')?.dataset ?? {};

        return {
            minChars: data.textMinChars || 'Enter {count} or more characters...',
            searching: data.textSearching || 'Searching...',
            noResults: data.textNoResults || 'No results for "{query}"',
            error: data.textError || 'An unexpected error occurred',
        };
    }

    /**
     * State/functions for performing searches.
     */
    Alpine.data('siteSearch', () => {
        const adminSearchPath = getSearchPath();
        const minChars = 2;
        const resultsEmpty = { apps: [] };
        const texts = getTexts();
        const minCharsText = texts.minChars.replace('{count}', minChars);

        return {
            /**
             * Value inputted into search box.
             */
            value: '',
            /**
             * Help text, updated before/during search.
             */
            helpText: minCharsText,
            /**
             * Whether a search is pending or in progress, i.e. whether to display the spinner.
             */
            isSearching: false,
            /**
             * Text displaying number of results.
             */
            countText: '',
            /**
             * Results array, updated on value change.
             */
            results: resultsEmpty,
            /**
             * Fetch search results from /<admin_path>/search/.
             */
            async fetchResults() {
                const response = await fetch(`${adminSearchPath}?q=${encodeURIComponent(this.value)}`);
                return await response.json();
            },
            /**
             * Perform a search, if the min number of chars are entered, and update loading/error helpText.
             * This should be debounced/throttled to avoid excessive requests.
             */
            async onInputDebounce() {
                if (this.value.length < minChars) {
                    this.results = resultsEmpty;
                } else {
                    this.helpText = texts.searching;
                    this.isSearching = true;
                    try {
                        const data = await this.fetchResults();
                        this.results = data.results;

                        const countApps = data.counts.apps;
                        const countModels = data.counts.models;
                        const countObjects = data.counts.objects;

                        if (data.errors?.length > 0) {
                            console.warn('Errors occurred during search', data.errors);
                        }

                        if (countApps > 0 || countModels > 0 || countObjects > 0) {
                            // counts_text is missing if the search view has been overridden
                            this.helpText = data.counts_text ?? `Showing ${pluralise('app', countApps)}, 
                            ${pluralise('model', countModels)}, 
                            and ${pluralise('object', countObjects)}`;
                        } else {
                            // replacer function, so that "$" in the query isn't treated as a pattern
                            this.helpText = texts.noResults.replace('{query}', () => this.value);
                        }
                    } catch (e) {
                        this.helpText = texts.error;
                        console.error("admin-site-search", e);
                    } finally {
                        this.isSearching = false;
                    }
                }
            },
            /**
             * Updates the helpText value, based on the number of chars inputted.
             */
            onInputInstant() {
                this.results = resultsEmpty;
                if (this.value.length > 0) {
                    if (this.value.length < minChars) {
                        this.helpText = minCharsText;
                        this.isSearching = false;
                    } else {
                        this.helpText = texts.searching;
                        this.isSearching = true;
                    }
                }
            },
            /**
             * Returns an array of link/result elements inside the search results.
             */
            linkElements() {
                return Array.from(document.getElementById('search-site-results').querySelectorAll('a'));
            },
            /**
             * Moves focus to the search input.
             */
            focusOnInput() {
                document.getElementById('search-site-input').focus();
            },
            /**
             * Moves focus to the link with the given index (can be 'last').
             */
            focusOnLink({ index }) {
                const linkElements = this.linkElements();
                if (linkElements.length > 0) {
                    if (index === 'last') {
                        index = linkElements.length - 1;
                    }
                    linkElements[index].focus();
                }
            },
            /**
             * Moves focus to the next/previous link if arrow down/up, or moves focus to input
             * if a non-navigation character pressed.
             */
            onKeyDown(event) {
                const el = event.currentTarget;
                const key = event.key;

                if (["ArrowDown", "ArrowUp"].includes(key)) {
                    event.preventDefault();
                    const linkElements = this.linkElements();
                    let goToIndex;

                    if (key === "ArrowDown") {
                        // move to next result, or the first if we're at the end
                        goToIndex = (linkElements.indexOf(el) + 1) % linkElements.length;
                    } else {
                        // move to the previous result, or the last if we're at the start
                        const previous = linkElements.indexOf(el) - 1;
                        goToIndex = previous === -1 ? linkElements.length - 1 : previous;
                    }

                    linkElements[goToIndex].focus();
                } else if (!["Tab", "Shift", "Enter"].includes(key)) {
                    event.preventDefault();
                    // move focus back to input if user starts typing
                    this.focusOnInput();
                }
            },
        }
    })
})