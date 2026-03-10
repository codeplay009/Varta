**following below folder structure:**

project-root/
├─ frontend/
│  ├─ src/
│  │  ├─ components/
│  │  ├─ pages/
│  │  ├─ services/
│  │  ├─ hooks/
│  │  ├─ context/
│  │  ├─ utils/
│  │  ├─ App.jsx
│  │  ├─ main.jsx
│  │  └─ index.css
│  └─ .env
└─ backend/
   ├─ src/
   │  ├─ routes/
   │  ├─ controllers/
   │  ├─ models/
   │  ├─ middleware/
   │  └─ server.js
   └─ .env


**Varta Project Functionalities**

1. User Authentication
- User signup with full name, email, and password
- User login with email and password
- JWT-based authentication for protected access
- Fetch current logged-in user details
- Logout from the current device/client

2. Password Recovery
- Forgot password using registered email
- OTP generation for password reset
- OTP expiry handling
- Reset password using email, OTP, and new password
- SMTP email support for sending OTP
- Development fallback: OTP can be logged in backend console if SMTP is not configured

3. Protected Backend Access
- Protected routes using Bearer token
- Auth middleware verifies JWT token
- Unauthorized access is blocked for protected APIs

4. Chat System
- View all conversations of the logged-in user
- Create or open a direct conversation with another user
- Add contact using participant email
- Open a conversation and fetch its messages
- Send messages in a conversation
- Conversations are sorted by recent activity on backend

5. Chat UI Features
- Chat sidebar showing all conversations
- Select a user/conversation from the right panel
- Message window opens for the active conversation
- Sent messages appear immediately in the chat window
- Conversation state stored in browser localStorage
- Hidden/deleted conversations tracked in localStorage

6. Contact Management
- Add a new contact by email
- Delete/hide a contact conversation from the UI

7. Theme Support
- Theme toggle available
- Dark and light theme support on login page
- Dark and light theme support on left chat panel
- Dark and light theme support on right sidebar panel

8. Navigation and Routing
- Login route
- Chat route
- Redirect to login if user is not authenticated
- Redirect authenticated user to chat page

9. Utility and System Features
- Health check endpoint
- Protected ping endpoint for auth testing
- MongoDB-based data storage
- User model
- Conversation model
- Message model




