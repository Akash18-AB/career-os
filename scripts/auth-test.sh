#!/usr/bin/env bash

set -euo pipefail

BASE_URL="http://localhost:3000/api/v1/auth"
COOKIE_JAR=$(mktemp)
RESPONSE=$(mktemp)

trap 'rm -f "$COOKIE_JAR" "$RESPONSE"' EXIT

EMAIL="test-$(python3 -c 'import uuid; print(uuid.uuid4().hex)')@example.com"
PASSWORD="CareerOSTest123!"

check_status() {
    local name="$1"
    local expected="$2"
    shift 2

    local actual
    actual=$(curl -sS -o "$RESPONSE" -w "%{http_code}" "$@")

    if [[ "$actual" != "$expected" ]]; then
        echo "FAIL: $name (expected $expected, received $actual)"
        exit 1
    fi

    echo "PASS: $name ($actual)"
}

refresh_token() {
    TOKEN=$(curl -fsS \
        -b "$COOKIE_JAR" \
        -c "$COOKIE_JAR" \
        "$BASE_URL/csrf" |
        python3 -c 'import json,sys; print(json.load(sys.stdin)["token"])')
}

echo "Running CareerOS authentication tests..."

refresh_token

check_status "User registration" 201 \
    -b "$COOKIE_JAR" -c "$COOKIE_JAR" \
    -H "Content-Type: application/json" \
    -H "X-CSRF-TOKEN: $TOKEN" \
    -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" \
    "$BASE_URL/register"

check_status "Duplicate email" 409 \
    -b "$COOKIE_JAR" \
    -H "Content-Type: application/json" \
    -H "X-CSRF-TOKEN: $TOKEN" \
    -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" \
    "$BASE_URL/register"

check_status "Invalid password" 400 \
    -b "$COOKIE_JAR" \
    -H "Content-Type: application/json" \
    -H "X-CSRF-TOKEN: $TOKEN" \
    -d "{\"email\":\"$EMAIL\",\"password\":\"123\"}" \
    "$BASE_URL/register"

check_status "Missing CSRF token" 403 \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" \
    "$BASE_URL/register"

check_status "Incorrect login password" 401 \
    -b "$COOKIE_JAR" -c "$COOKIE_JAR" \
    -H "X-CSRF-TOKEN: $TOKEN" \
    --data-urlencode "email=$EMAIL" \
    --data-urlencode "password=WrongPassword123!" \
    "$BASE_URL/login"

refresh_token

check_status "Successful login" 204 \
    -b "$COOKIE_JAR" -c "$COOKIE_JAR" \
    -H "X-CSRF-TOKEN: $TOKEN" \
    --data-urlencode "email=$EMAIL" \
    --data-urlencode "password=$PASSWORD" \
    "$BASE_URL/login"

check_status "Authenticated user profile" 200 \
    -b "$COOKIE_JAR" \
    "$BASE_URL/me"

python3 -c '
import json, sys

with open(sys.argv[1]) as file:
    user = json.load(file)

assert user["email"] == sys.argv[2]
assert user["id"]
assert user["createdAt"]
assert "password" not in user
assert "passwordHash" not in user
assert "password_hash" not in user
' "$RESPONSE" "$EMAIL"

echo "PASS: User profile contents"

refresh_token

check_status "Successful logout" 204 \
    -X POST \
    -b "$COOKIE_JAR" -c "$COOKIE_JAR" \
    -H "X-CSRF-TOKEN: $TOKEN" \
    "$BASE_URL/logout"

check_status "Access after logout" 401 \
    -b "$COOKIE_JAR" \
    "$BASE_URL/me"

check_status "Unauthorized access" 401 \
    "$BASE_URL/me"

echo "All authentication tests passed."