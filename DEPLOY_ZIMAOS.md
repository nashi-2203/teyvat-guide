# Polaris Guide — ZimaOS deployment

This service runs independently from the existing Polaris Server. It uses FastAPI and Python's built-in SQLite module; PostgreSQL and Docker are not required.

## Target layout

Place the repository in a persistent RAID-backed folder, for example:

`/media/RAID 1/AppData/PolarisGuide`

The application stores its database and uploaded images under the data directory configured by `POLARIS_DATA_DIR`. Keep that directory on RAID storage and include it in backups.

## First-time setup

Run these commands from the repository directory. Replace the example values with your own strong secrets.

```bash
sudo mkdir -p "/media/RAID 1/AppData/PolarisGuide"
sudo chown -R northstar:samba "/media/RAID 1/AppData/PolarisGuide"
cd "/media/RAID 1/AppData/PolarisGuide"
git clone https://github.com/nashi-2203/teyvat-guide.git .
python3 -m venv .venv
. .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r server/requirements.txt
mkdir -p "/media/RAID 1/AppData/PolarisGuide/data"
umask 077
cat > .env <<EOF
POLARIS_DATA_DIR="/media/RAID 1/AppData/PolarisGuide/data"
POLARIS_SECRET_KEY="$(python -c 'import secrets; print(secrets.token_urlsafe(48))')"
EOF
set -a; . ./.env; set +a
python server/main.py create-admin --username YOUR_ADMIN_USERNAME
```

Save the generated `POLARIS_SECRET_KEY` securely. It must remain the same across restarts or existing sessions will be invalidated. Do not commit it to GitHub.

Start the service:

```bash
set -a; . ./.env; set +a
. .venv/bin/activate
uvicorn server.main:app --host 0.0.0.0 --port 8001
```

Check `http://SERVER-IP:8001/api/health` and `http://SERVER-IP:8001/docs`.

## Security and production notes

- The first administrator is created from the command line; there is no public admin registration.
- Public registration creates ordinary user accounts only.
- Passwords are stored as PBKDF2-SHA256 hashes; session cookies are HttpOnly and signed.
- Set `POLARIS_COOKIE_SECURE=1` when the site is served through HTTPS.
- Put the service behind HTTPS before exposing it to the public internet.
- Back up the SQLite database and uploads directory together. SQLite WAL mode is enabled.
- This is the backend foundation. The existing browser-local CMS and login scripts still need to be migrated to these API endpoints before their edits become centrally shared.
