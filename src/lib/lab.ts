/**
 * Links to the interactive C# Jupyter notebook for this course.
 *
 * The notebook runs .NET Interactive (C#), which needs a .NET runtime rather than JupyterLite/Pyodide.
 * Students can open it right in the browser with GitHub Codespaces (configured in .devcontainer/devcontainer.json),
 * launch it on MyBinder (via the root Dockerfile), or download the .ipynb for local VS Code Polyglot Notebooks.
 */

export const REPO = 'shaia/linked-list-hebrew';
export const NOTEBOOK_FILE = 'linked_lists_csharp_notebook_he.ipynb';

/** Opens the repository in GitHub Codespaces with .NET 9 + Polyglot Notebooks preinstalled. */
export const CODESPACES_URL = `https://codespaces.new/${REPO}?quickstart=1`;

/** Fallback zero-login runner via MyBinder + Dockerfile. */
export const BINDER_URL = `https://mybinder.org/v2/gh/${REPO}/HEAD?labpath=${NOTEBOOK_FILE}`;

/** Direct link to view or download the raw notebook on GitHub. */
export const GITHUB_NOTEBOOK_URL = `https://github.com/${REPO}/blob/master/${NOTEBOOK_FILE}`;
