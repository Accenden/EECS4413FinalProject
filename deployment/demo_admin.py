"""Create one new local demo administrator. Never promote an existing account."""
import argparse
import http.cookiejar
import json
import os
from pathlib import Path
import secrets
import subprocess
import urllib.parse
import urllib.request
import uuid

parser = argparse.ArgumentParser()
parser.add_argument("--mac", action="store_true", help="Use the Mac launcher instead of Compose")
args = parser.parse_args()
if args.mac:
    base = Path.home() / "Library/Application Support/EECS4413"
    sql = ["/Library/PostgreSQL/16/bin/psql", "-h", str(base), "-p", "55413"]
    port = 8081
else:
    sql = ["docker", "compose", "exec", "-T", "postgres", "psql", "-U", "ecommerce"]
    port = int(os.getenv("WEB_PORT", "5173"))
sql += ["-X", "-At", "-v", "ON_ERROR_STOP=1", "-d", "ecommerce"]
api = f"http://127.0.0.1:{port}/api"
client = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

def query(statement):
    return subprocess.check_output(sql + ["-c", statement], text=True).strip()

def post(path, body, mime="application/json"):
    csrf = json.load(client.open(api + "/auth/csrf", timeout=10))
    req = urllib.request.Request(api + path, body.encode(),
                                 {csrf["headerName"]: csrf["token"], "Content-Type": mime})
    return client.open(req, timeout=20)

if query("SELECT count(*) FROM users WHERE role='ADMIN' AND enabled") != "0":
    raise SystemExit("An enabled administrator already exists. Use that account.")
username = "demo_" + secrets.token_hex(4)
credentials = {"username": username, "password": secrets.token_urlsafe(24)}
account = json.load(post("/auth/register", json.dumps(credentials)))
account_id = uuid.UUID(account["id"])
if account["username"] != username:
    raise SystemExit("Registration mismatch")
location = Path.home() / (".eecs4413-" + username + ".json")
with os.fdopen(os.open(location, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w") as file:
    json.dump(credentials, file, indent=2)
print("Local demo credentials saved to", location)
changed = query(f"UPDATE users SET role='ADMIN' WHERE id='{account_id}' AND username='{username}' AND enabled")
if changed != "UPDATE 1":
    raise SystemExit("Cannot verify new account. Check the database connection.")
post("/auth/login", urllib.parse.urlencode(credentials), "application/x-www-form-urlencoded")
client.open(api + "/admin/users", timeout=10).close()
print("Verified admin access for", username)
