# GHC Network - Quick Start Guide

## 🚀 Getting Started

### Prerequisites

- Node.js v18+ installed
- MongoDB Atlas account (or MongoDB local instance)
- Google Generative AI API key
- npm or yarn package manager

---

## 📦 Installation

### 1. Clone & Setup Backend

```bash
cd backend
npm install
```

### 2. Configure Environment Variables

Create `backend/touch.env`:

```
JWT_SECRET=your_super_secret_jwt_key_min_32_chars
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/ghc-network
GEMINI_KEY=your_google_gemini_api_key
PORT=5000
```

### 3. Setup Frontend

```bash
cd frontend
npm install
```

---

## 🎬 Running the Application

### Start Backend Server

```bash
cd backend
npm start
# Or use: node server.js
```

**Expected Output:**

```
--- DEBUG CHECK ---
Secret Key from Env: your_jwt_secret
Mongo URI: mongodb+srv://...
-------------------
✅ GHC Memory Connected (MongoDB)
🚀 GHC Brain on port 5000
```

### Start Frontend Dev Server

In a new terminal:

```bash
cd frontend
npm run dev
```

**Expected Output:**

```
  VITE v... ready in ... ms

  ➜  Local:   http://localhost:5173/
  ➜  press h to show help
```

---

## 🌐 Accessing the Application

Open your browser and go to:

```
http://localhost:5173
```

You should see the GHC landing page with the navigation bar.

---

## 🧪 Testing the Flow

### 1. Register a Seeker Account

- Click "Sign Up / Login"
- Select "Register"
- Choose role: **Seeker**
- Enter email: `seeker@example.com`
- Enter password: `secure123456` (min 8 chars)
- Click Register

### 2. Register a Solver Account

- Log out from seeker account
- Click "Sign Up / Login"
- Select "Register"
- Choose role: **Solver**
- Enter email: `solver@example.com`
- Enter password: `secure123456`
- Click Register

### 3. Setup Solver Profile (Optional)

- Go to Share page
- Update: Name, Bio (expertise), Skills
- Click "Publish Solver Profile"

### 4. Create a Problem Match (As Seeker)

- Go to Solve page
- Enter a problem: "I need help with solar energy setup"
- Click Search
- If solver exists, you'll see matches with relevance scores
- Click "Accept" on a match
- Review the AI-generated collaboration plan
- Click "Initialize Connection"

### 5. Chat with Your Partner

- Go to Dashboard
- Select the project from the list
- Chat window appears
- Type and send messages
- Both parties can see chat history

### 6. Complete Project

- Click project status button to change status
- "In Progress" → "Completed"

---

## 🔧 Useful Commands

### Backend

```bash
# Start server
node server.js

# Check MongoDB connection
# Look for: ✅ GHC Memory Connected (MongoDB)

# Reindex embeddings (if needed)
curl -X POST http://localhost:5000/api/reindex-embeddings \
  -H "Authorization: your_jwt_token"
```

### Frontend

```bash
# Development
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

---

## 🔑 API Testing with cURL

### Register

```bash
curl -X POST http://localhost:5000/api/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "secure123456",
    "role": "Seeker"
  }'
```

### Login

```bash
curl -X POST http://localhost:5000/api/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "secure123456"
  }'
```

### Get Profile

```bash
curl -X GET http://localhost:5000/api/profile \
  -H "Authorization: your_jwt_token"
```

### Match Problem

```bash
curl -X POST http://localhost:5000/api/match-problem \
  -H "Content-Type: application/json" \
  -H "Authorization: your_jwt_token" \
  -d '{
    "problemDescription": "I need help with renewable energy"
  }'
```

---

## 🐛 Troubleshooting

### "Port 5000 already in use"

```bash
# Find process using port 5000
lsof -i :5000

# Kill the process
kill -9 <PID>
```

### "MongoDB Connection Failed"

- Check `MONGO_URI` in `touch.env`
- Verify IP whitelist in MongoDB Atlas
- Ensure connection string format is correct
- Check network connectivity

### "JWT Token Expired"

- Log out and log back in
- Clear localStorage: `localStorage.clear()`

### "No Gemini API Response"

- Verify `GEMINI_KEY` is correct
- Check API quota in Google Cloud Console
- Ensure network connectivity

### "Embeddings Not Generated"

- Vector search requires MongoDB Atlas Vector Search index
- Fallback uses keyword matching
- Run reindex-embeddings endpoint

---

## 📚 Project Structure

```
ghc-network/
├── backend/
│   ├── server.js          # Main Express app
│   ├── touch.env          # Environment variables
│   ├── models/
│   │   ├── User.js
│   │   ├── Project.js
│   │   └── Message.js
│   ├── utils/
│   │   ├── ai_logic.js    # Gemini AI functions
│   │   └── chat_logic.js
│   ├── users.json         # Fallback user storage
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── pages/
│   │   │   ├── Landing.jsx
│   │   │   ├── Solve.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Share.jsx
│   │   │   └── Scale.jsx
│   │   ├── components/
│   │   │   ├── AuthModal.jsx
│   │   │   ├── ChatWindow.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   └── context/
│   │       └── AuthContext.jsx
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
└── IMPLEMENTATION.md      # Features documentation
```

---

## 📖 API Documentation

Full API documentation available in comments within `backend/server.js`

### Key Endpoints

- `POST /api/register` - Register new user
- `POST /api/login` - Login & get JWT token
- `POST /api/match-problem` - Find solver matches
- `POST /api/create-project` - Create project
- `POST /api/chat/send` - Send message
- `GET /api/projects` - List user projects
- `GET /api/chat/history` - Get project messages

---

## 🔐 Security Notes

1. **Always use HTTPS in production**
2. **Rotate JWT_SECRET regularly**
3. **Never commit `touch.env` to git** (add to `.gitignore`)
4. **Validate all inputs on backend**
5. **Use environment variables for sensitive data**
6. **Enable CORS properly for production domains**

---

## 📝 Useful Links

- [MongoDB Setup](https://www.mongodb.com/cloud/atlas)
- [Google Generative AI API](https://ai.google.dev/)
- [Express.js Docs](https://expressjs.com/)
- [React Docs](https://react.dev/)
- [Tailwind CSS Docs](https://tailwindcss.com/)

---

## 🎯 Next Development Steps

1. Set up proper error logging (Winston, Morgan)
2. Add request rate limiting
3. Implement WebSocket for real-time chat
4. Add user search/discovery
5. Create admin dashboard
6. Add payment integration
7. Setup CI/CD pipeline
8. Deploy to production (Heroku, AWS, GCP, etc.)

---

## 💬 Support & Issues

If you encounter issues:

1. Check the console for error messages
2. Review MongoDB connection logs
3. Verify all environment variables are set
4. Check browser DevTools Network tab
5. Review backend server logs for API errors

---

**Ready to use! Start building amazing connections! 🚀**
