# Varta Backend

## Setup

1. Copy env file:
   - `cp .env.example .env` (or copy manually on Windows)
2. Ensure local MongoDB is running.
3. Install dependencies:
   - `npm install`
4. Start server:
   - `npm run dev`

## Base URL

- `http://localhost:5000`

## Endpoints

- `GET /health`
- `POST /api/auth/signup`
  - body: `{ "fullName": "...", "email": "...", "password": "..." }`
- `POST /api/auth/login`
  - body: `{ "email": "...", "password": "..." }`
- `POST /api/auth/forgot-password`
  - body: `{ "email": "..." }`
- `POST /api/auth/reset-password`
  - body: `{ "email": "...", "otp": "123456", "newPassword": "..." }`
- `GET /api/auth/me` (Bearer token required)
- `POST /api/auth/logout` (Bearer token required)
- `GET /api/protected/ping` (Bearer token required)

## Chat Endpoints (Bearer token required)

- `GET /api/chat/conversations`
- `POST /api/chat/conversations/direct`
  - body: `{ "participantId": "<other-user-id>" }` or `{ "participantEmail": "user@example.com" }`
- `GET /api/chat/conversations/:conversationId/messages?limit=50&before=<ISO_DATE>`
- `POST /api/chat/conversations/:conversationId/messages`
  - body: `{ "text": "Hello" }`

## Frontend env hint

Set your frontend API base URL to:

- `VITE_API_URL=http://localhost:5000/api`

## OTP Email Configuration

Add these variables in `backend/.env` for real OTP email delivery:

- `RESET_OTP_VALIDITY_MINUTES=10`
- `RESET_OTP_PEPPER=<random-secret-string>`
- `SMTP_HOST=smtp.gmail.com`
- `SMTP_PORT=587`
- `SMTP_USER=<smtp-username>`
- `SMTP_PASS=<smtp-password-or-app-password>`
- `SMTP_FROM=Varta <your-email@example.com>`

If SMTP is not configured, backend logs OTP in server console for development use.
