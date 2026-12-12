# Polaris Guide FastAPI backend

The `server/` folder contains the ZimaOS backend foundation for the existing static Polaris Guide frontend.

- FastAPI serves the existing website and API from one origin.
- SQLite is provided by Python's built-in `sqlite3` module.
- User registration and login use server-side accounts.
- Only the command-line-created admin receives the admin role.
- Admin APIs support nested content tiles/articles, editing, deletion, and image uploads.
- Data and uploads live outside the code tree when `POLARIS_DATA_DIR` is configured.

See [ZimaOS deployment](DEPLOY_ZIMAOS.md) for installation and startup commands.

The current static frontend still uses its legacy browser-local storage. Do not consider the migration complete until the frontend login and CMS have been switched to the API.
