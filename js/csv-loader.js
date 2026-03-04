/**
 * csv-loader.js
 * Fetches and parses CSV master data using PapaParse.
 */

/**
 * Generic CSV loader using PapaParse (available as global `Papa`).
 * @param {string} url - Path to the CSV file.
 * @returns {Promise<Array<Object>>} Parsed rows as array of objects.
 */
function loadCSV(url) {
  return fetch(url)
    .then((res) => {
      if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
      return res.text();
    })
    .then((text) => {
      const result = Papa.parse(text, {
        header: true,
        skipEmptyLines: true,
      });
      if (result.errors.length > 0) {
        console.warn('CSV parse warnings:', result.errors);
      }
      return result.data;
    });
}

/**
 * Loads group definitions.
 * @returns {Promise<Array<{group_name: string}>>}
 */
export function loadGroups() {
  return loadCSV('data/groups.csv');
}

/**
 * Loads phrase definitions.
 * @returns {Promise<Array<{group_name: string, japanese: string, english: string}>>}
 */
export function loadPhrases() {
  return loadCSV('data/phrases.csv');
}
