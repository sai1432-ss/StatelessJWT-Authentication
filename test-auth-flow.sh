#!/bin/bash

# Configuration
API_URL="http://localhost:8080"
# Requirement 14: Register a new, unique user
UNIQUE_USER="user_$(date +%s)"
PASSWORD="Password123!"

echo "--- STARTING AUTHENTICATION FLOW TEST ---"

# 1. Register User
echo "1. Registering: $UNIQUE_USER"
REG_RES=$(curl -s -X POST "$API_URL/auth/register" \
     -H "Content-Type: application/json" \
     -d "{\"username\": \"$UNIQUE_USER\", \"email\": \"$UNIQUE_USER@gmail.com\", \"password\": \"$PASSWORD\"}")
echo "$REG_RES" | jq .

# 2. Login
echo -e "\n2. Logging in..."
LOGIN_RES=$(curl -s -X POST "$API_URL/auth/login" \
     -H "Content-Type: application/json" \
     -d "{\"username\": \"$UNIQUE_USER\", \"password\": \"$PASSWORD\"}")

# Capture tokens using jq
ACCESS_TOKEN=$(echo "$LOGIN_RES" | jq -r .access_token)
REFRESH_TOKEN=$(echo "$LOGIN_RES" | jq -r .refresh_token)
echo "Captured Access and Refresh Tokens."

# 3. Access Profile with Access Token
echo -e "\n3. Accessing /api/profile..."
curl -s -X GET "$API_URL/api/profile" \
     -H "Authorization: Bearer $ACCESS_TOKEN" | jq .

# 4. Refresh Token
echo -e "\n4. Refreshing access token..."
REFRESH_RES=$(curl -s -X POST "$API_URL/auth/refresh" \
     -H "Content-Type: application/json" \
     -d "{\"refresh_token\": \"$REFRESH_TOKEN\"}")

NEW_ACCESS_TOKEN=$(echo "$REFRESH_RES" | jq -r .access_token)
echo "New access token received."

# 5. Verify New Access Token
echo -e "\n5. Accessing /api/profile with NEW token..."
curl -s -X GET "$API_URL/api/profile" \
     -H "Authorization: Bearer $NEW_ACCESS_TOKEN" | jq .

# 6. Logout (Revocation)
echo -e "\n6. Logging out..."
curl -s -i -X POST "$API_URL/auth/logout" \
     -H "Content-Type: application/json" \
     -d "{\"refresh_token\": \"$REFRESH_TOKEN\"}" | grep "HTTP/"

echo -e "\n--- AUTH FLOW TEST COMPLETE ---"