# 🔐 Secure JWT Authentication Service

A robust, containerized **Node.js authentication service** featuring:

* RS256 Asymmetric JWT Signing
* Refresh Token Rotation
* Token Revocation
* Brute‑Force Protection (Rate Limiting)
* PostgreSQL Session Storage
* Dockerized Deployment

---

# 🚀 1. Getting Started

## 📌 Prerequisites

Ensure you have installed:

* Docker
* Docker Compose
* Git

---

## 📥 Clone Repository

```bash
git clone https://github.com/sai1432-ss/StatelessJWT-Authentication
cd StatelessJWT-Authentication
```

---

## ⚙️ Environment Setup

Create the environment file from the template:

```bash
cp .env.example .env
```

You may edit `.env` if required.

---

# 🐳 2. Launching the Service

The application is fully containerized. This command will:

* Build the Node.js service
* Generate RSA key pairs
* Start PostgreSQL
* Launch the authentication API

```bash
docker-compose up --build
```

API Base URL:

```
http://localhost:8080
```

Check running containers:

```bash
docker ps
```

---

# 🛠 Database Verification

You can inspect database tables directly inside the container.

Access PostgreSQL CLI:

```bash
docker exec -it securejwtauthenticationservice-db-1 psql -U postgres -d auth_db
```

Useful SQL commands:

```sql
SELECT * FROM users;
SELECT * FROM refresh_tokens;
```

Exit PostgreSQL:

```sql
\q
```

---

# 📡 API Reference

Base URL:

```
http://localhost:8080
```

---

## 👤 1. Register User

Endpoint:

```
POST /auth/register
```

Example Request:

```bash
curl -X POST http://localhost:8080/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"hi","email":"asdf@123","password":"Password123!"}'
```

---

## 🔑 2. Login (Issues Tokens)

Endpoint:

```
POST /auth/login
```

Example Request:

```bash
curl -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"hi","password":"Password123!"}'
```

Behavior:

* Generates **Access Token (15 minutes)**
* Generates **Refresh Token (7 days)**
* Signed using **RS256 asymmetric keys**

Security:

* Protected by rate limiting
* Maximum **5 failed attempts per minute**

---

## 👨‍💻 3. Get Profile (Protected Route)

Endpoint:

```
GET /api/profile
```

Example:

```bash
curl http://localhost:8080/api/profile \
  -H "Authorization: Bearer <access_token>"
```

Response:

Returns:

* user id
* username
* email
* roles

---

## 🔄 4. Refresh Token

Endpoint:

```
POST /auth/refresh
```

Example:

```bash
curl -X POST http://localhost:8080/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refresh_token":"<token>"}'
```

Behavior:

* Rotates session
* Issues brand‑new access token

---

## 🔎 5. Verify Token (Public Endpoint)

Endpoint:

```
GET /api/verify-token
```

Example:

```bash
curl "http://localhost:8080/api/verify-token?token=<access_token>"
```

Behavior:

* Verifies token signature
* Returns decoded claims

No login required.

---

## 🚪 6. Logout (Token Revocation)

Endpoint:

```
POST /auth/logout
```

Example:

```bash
curl -X POST http://localhost:8080/auth/logout \
  -H "Content-Type: application/json" \
  -d '{"refresh_token":"<token>"}'
```

Behavior:

* Deletes refresh token from database
* Prevents further token refresh

---

# 🧪 Automated Testing

---

## 🔄 Full Authentication Flow

Test sequence:

```
Register → Login → Profile → Refresh → Logout
```

Run automated script inside container:

```bash
docker exec -it securejwtauthenticationservice-app-1 ./test-auth-flow.sh
```

---

## 🛡 Rate Limiting Test

Run this command **6 times quickly**:

```bash
curl -i -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"hi","password":"wrongpassword"}'
```

Expected result:

```
429 Too Many Requests
```

This verifies brute‑force protection.

---

# 📊 Security Features

* RS256 Asymmetric JWT Signing
* Secure Refresh Token Rotation
* Database‑Stored Refresh Tokens
* Token Revocation Support
* Rate Limiting (Brute‑Force Protection)
* Dockerized Secure Environment

---

# 🛑 Stop the System

Stop containers:

```bash
docker-compose down
```

Clean reset (remove volumes):

```bash
docker-compose down -v
```

---

# 🏁 System Ready

The Secure JWT Authentication Service is production‑style testable and designed for secure API authentication workflows.
