# Real-Time Chat App (MERN)

A full-stack real-time messaging application built with the MERN stack. Users can sign up, log in, see who is online, and exchange direct messages with live updates over Socket.io.

**Repository:** [github.com/n-akib/Chat-APP-RealTime-MERN](https://github.com/n-akib/Chat-APP-RealTime-MERN)

---

## Tech stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 19, Vite 7, Socket.io Client |
| **Backend** | Node.js, Express 4 |
| **Real-time** | Socket.io 4 |
| **Database** | MongoDB (Atlas) with Mongoose |
| **Auth** | JWT stored in httpOnly cookies, bcrypt password hashing |
| **API docs** | Swagger UI (`swagger-ui-express`) |

---

## Architecture

The app follows a classic **client–server** split: the React frontend talks to the Express REST API for auth and messages, and maintains a parallel Socket.io connection for online presence and live message delivery.

```mermaid
flowchart LR
  subgraph client [Frontend]
    AuthPage[AuthPage]
    ChatPage[ChatPage]
    SocketClient[Socket.io Client]
  end

  subgraph server [Backend]
    Express[Express REST API]
    SocketServer[Socket.io Server]
    Swagger[Swagger UI /api-docs]
  end

  subgraph data [Data]
    MongoDB[(MongoDB Atlas)]
  end

  AuthPage -->|HTTP + cookies| Express
  ChatPage -->|HTTP + cookies| Express
  ChatPage --> SocketClient
  SocketClient <-->|WebSocket| SocketServer
  Express --> MongoDB
  SocketServer --> Express
  Swagger --- Express
```

### Request flow

1. **Authentication** — Signup/login returns user data and sets a `jwt` httpOnly cookie (15-day expiry).
2. **Protected routes** — `protectRoute` middleware verifies the JWT and attaches the user to `req.user`.
3. **Messaging** — Messages are saved to MongoDB (`Message` + `Conversation` models), then pushed to the receiver via Socket.io if they are online.
4. **Online users** — On connect/disconnect, the server broadcasts `getOnlineUsers` to all clients.

---

## Project structure

```
Chat-APP-RealTime-MERN/
├── backend/
│   ├── config/
│   │   └── db.js                 # MongoDB connection (with retry logic)
│   ├── controllers/
│   │   ├── auth.controller.js    # Signup, login, logout
│   │   ├── message.controller.js # Send & fetch messages
│   │   └── user.controller.js    # User list for sidebar
│   ├── middleware/
│   │   └── protectRoute.js       # JWT auth guard
│   ├── models/
│   │   ├── user.model.js
│   │   ├── message.model.js
│   │   └── conversation.model.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── message.routes.js
│   │   └── user.routes.js
│   ├── socket/
│   │   └── socket.js             # Socket.io server & online-user map
│   ├── utils/
│   │   └── generateTokenAndSetCookie.js
│   ├── swagger.json              # OpenAPI spec
│   ├── server.js                 # App entry point
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── AuthPage.jsx      # Login & signup
│   │   │   └── ChatPage.jsx      # Chat UI & real-time logic
│   │   ├── utils/
│   │   │   ├── api.js            # Fetch wrapper (credentials: include)
│   │   │   └── formatTime.js
│   │   ├── constants/
│   │   │   └── config.js         # API & socket URLs
│   │   ├── App.jsx               # Root shell (auth vs chat)
│   │   ├── App.css
│   │   └── main.jsx
│   ├── .env                      # Local env (not committed)
│   └── package.json
│
└── README.md
```

---

---

## Installation

### Prerequisites

- [Node.js](https://nodejs.org/) 18+ (20+ recommended)
- [npm](https://www.npmjs.com/)
- A [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (or local MongoDB)

### 1. Clone the repository

```bash
git clone https://github.com/n-akib/Chat-APP-RealTime-MERN.git
cd Chat-APP-RealTime-MERN
```

### 2. Backend setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env`:

```env
PORT=
MONGO_DB_URI=mongodb+srv://<username>:<password>@<cluster-url>/chat-app?retryWrites=true&w=majority
JWT_SECRET=your_strong_random_secret_here
NODE_ENV=development
```

Start the backend:

```bash
npm run dev
```

### 3. Frontend setup

Open a **second terminal**:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=
VITE_SOCKET_URL=
```

Start the frontend:

```bash
npm run dev
```

Open the frontend dev server URL in your browser.

### 4. Test the app

1. Sign up with two different accounts (use two browser windows or incognito).
2. Log in on both — you should see each other in the sidebar with online status.
3. Send messages — they should appear in real time for the receiver.

---

## Fork & contribute

### Fork the repo

1. Go to [github.com/n-akib/Chat-APP-RealTime-MERN](https://github.com/n-akib/Chat-APP-RealTime-MERN).
2. Click **Fork** (top right).
3. Clone **your fork**:

```bash
git clone https://github.com/<your-username>/Chat-APP-RealTime-MERN.git
cd Chat-APP-RealTime-MERN
```

4. Follow the [Installation](#installation) steps above.
5. Create a feature branch, commit your changes, and open a pull request:

```bash
git checkout -b feature/my-feature
git add .
git commit -m "Add my feature"
git push -u origin feature/my-feature
```

### Sync your fork with upstream

```bash
git remote add upstream https://github.com/n-akib/Chat-APP-RealTime-MERN.git
git fetch upstream
git checkout main
git merge upstream/main
```

---

## API endpoints

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| `GET` | `/api/ping` | No | Health check |
| `POST` | `/api/auth/signup` | No | Register a new user |
| `POST` | `/api/auth/login` | No | Log in |
| `POST` | `/api/auth/logout` | No | Clear auth cookie |
| `GET` | `/api/users` | Yes | List all users except yourself |
| `GET` | `/api/messages/:id` | Yes | Get conversation with user `:id` |
| `POST` | `/api/messages/send/:id` | Yes | Send a message to user `:id` |

Interactive docs: /api-docs (on your backend host)

### Socket.io events

| Event | Direction | Description |
|-------|-----------|-------------|
| `getOnlineUsers` | Server → Client | Array of online user IDs |
| `newMessage` | Server → Client | New message payload for the receiver |

Clients connect with `?userId=<mongoId>` in the handshake query.

---

## Scripts

### Backend (`backend/`)

| Command | Description |
|---------|-------------|
| `npm run dev` | Start with nodemon (auto-restart) |
| `npm start` | Start in production mode |
| `npm test` | Run Jest + Supertest integration tests |

### Frontend (`frontend/`)

| Command | Description |
|---------|-------------|
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | Production build → `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint |

---

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server port (configure in `.env`) |
| `MONGO_DB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Secret for signing JWT tokens |
| `NODE_ENV` | No | `development` or `production` |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_API_URL` | No | REST API base URL (set in `frontend/.env`) |
| `VITE_SOCKET_URL` | No | Socket.io server URL (set in `frontend/.env`) |

Never commit `.env` files. Use `.env.example` as a template.

---

## Production notes

- Set `NODE_ENV=production` on the backend so cookies use the `secure` flag.
- Update CORS origins in `backend/server.js` and `backend/socket/socket.js` to match your deployed frontend URL.
- Build the frontend with `npm run build` and deploy the `dist/` folder (Vercel, Netlify, etc.).
- Deploy the backend to a Node host (Render, Railway, Fly.io, etc.) with the same env vars.

---

## Testing

The project includes integration tests covering authentication (signup/login) and messaging (send/fetch) endpoints using Jest and Supertest.

### Running the tests

1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Run the test command:
   ```bash
   npm test
   ```

The test runner will automatically configure the test environment to use an isolated test database (`chat_app_integration_test`) and clean it up upon completion.

---

## License

This project is open source. Fork and adapt it for learning or your own use.
