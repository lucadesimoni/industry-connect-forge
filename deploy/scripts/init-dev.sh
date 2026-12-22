#!/usr/bin/env bash
# Create DEVELOPMENT secrets for the stack: a throw-away CA, broker server
# certificate, client certificates per ACL role, the Mosquitto password file and
# deploy/.env with random passwords. For production use your PKI and a secret store.
set -euo pipefail
cd "$(dirname "$0")/.."
SECRETS=secrets
if [ -e "$SECRETS" ] || [ -e .env ]; then
  echo "secrets/ or .env already exist - remove them first to regenerate." >&2; exit 1
fi
umask 077
mkdir -p "$SECRETS/certs" "$SECRETS/mosquitto" "$SECRETS/clients" "$SECRETS/proxy"
rand() { openssl rand -hex 16; }
MONGO_PASSWORD=$(rand); MQTT_BASYX_PASSWORD=$(rand); BASYX_API_PASSWORD=$(rand); MQTT_VIEWER_PASSWORD=$(rand)

cat > .env <<ENV
MONGO_USER=basyx
MONGO_PASSWORD=$MONGO_PASSWORD
MQTT_BASYX_PASSWORD=$MQTT_BASYX_PASSWORD
# Origin(s) of the Connect Forge web app allowed to call BaSyx from the browser (comma separated)
BASYX_CORS_ALLOWED_ORIGINS=http://localhost:8080
BASYX_EXTERNAL_URL=https://localhost:8443
# Login for the AAS API behind the HTTPS proxy (https://localhost:8443), used in "Push to BaSyx"
BASYX_API_USER=forge
BASYX_API_PASSWORD=$BASYX_API_PASSWORD
# Read-only login for the live UNS view in the app (wss://localhost:8884, user uns-viewer)
MQTT_VIEWER_PASSWORD=$MQTT_VIEWER_PASSWORD
ENV

cd "$SECRETS/certs"
openssl req -x509 -newkey rsa:2048 -nodes -days 825 -subj "/CN=connect-forge-dev-ca" -keyout ca.key -out ca.crt 2>/dev/null
sign() { # $1 CN, $2 out prefix, $3 extfile content
  openssl req -newkey rsa:2048 -nodes -subj "/CN=$1" -keyout "$2.key" -out "$2.csr" 2>/dev/null
  printf '%s\n' "$3" > "$2.ext"
  openssl x509 -req -in "$2.csr" -CA ca.crt -CAkey ca.key -CAcreateserial -days 825 -out "$2.crt" -extfile "$2.ext" 2>/dev/null
  rm -f "$2.csr" "$2.ext"
}
sign localhost server "subjectAltName=DNS:localhost,DNS:mosquitto,IP:127.0.0.1"
cd ../clients
for role in edge-stans-hall3-line01 scada-primary track-and-trace mobile-gateway uns-reader monitoring; do
  (cd ../certs && sign "$role" "../clients/$role" "basicConstraints=CA:FALSE")
done
cd ../..

# Proxy login (nginx auth_basic), SHA-512 crypt hash
printf 'forge:%s\n' "$(openssl passwd -6 "$BASYX_API_PASSWORD")" > "$SECRETS/proxy/htpasswd"

# Mosquitto password file, hashed by mosquitto_passwd: "basyx" (internal
# listener) and "uns-viewer" (read-only, wss listener for the app's live view)
if command -v mosquitto_passwd >/dev/null; then
  mosquitto_passwd -b -c "$SECRETS/mosquitto/passwd" basyx "$MQTT_BASYX_PASSWORD"
  mosquitto_passwd -b "$SECRETS/mosquitto/passwd" uns-viewer "$MQTT_VIEWER_PASSWORD"
else
  # run as the calling user so the file is owned by it (chmod below must work)
  docker run --rm --user "$(id -u):$(id -g)" -v "$PWD/$SECRETS/mosquitto:/out" eclipse-mosquitto:2.0.18 \
    sh -c 'mosquitto_passwd -b -c /out/passwd basyx "$1" && mosquitto_passwd -b /out/passwd uns-viewer "$2"' _ \
    "$MQTT_BASYX_PASSWORD" "$MQTT_VIEWER_PASSWORD"
fi
# The broker container runs as user "mosquitto" (uid 1883) and must read the
# mounted files. Dev setup: make exactly those readable; CA key and client keys
# stay private (600). In production, chown the files to uid 1883 instead.
chmod 755 "$SECRETS" "$SECRETS/certs" "$SECRETS/mosquitto" "$SECRETS/proxy"
chmod 644 "$SECRETS/certs/ca.crt" "$SECRETS/certs/server.crt" "$SECRETS/certs/server.key" "$SECRETS/mosquitto/passwd" "$SECRETS/proxy/htpasswd"
echo "Created deploy/.env and deploy/secrets/ (dev only). Client certificates: deploy/secrets/clients/"
