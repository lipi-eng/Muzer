# Muzer
A full-stack social media application with real-time chat functionality built with modern web technologies.

## Features

- **User Authentication** - Secure login and registration
- **Real-time Chat** - Instant messaging with Socket.io
- **Scalable Architecture** - Redis pub-sub for WebSocket scaling
- **Modern UI** - Responsive React.js frontend
- **Database Management** - Prisma ORM with PostgreSQL

## Tech Stack

- **Frontend**: React.js, Socket.io-client
- **Backend**: Express.js, Socket.io, Prisma ORM
- **Database**: PostgreSQL
- **Cache/Pub-Sub**: Redis
- **Authentication**: JWT

## Project Structure

```
social-media-app/
├── client/                 # React.js frontend
├── server/                 # Express.js backend
├── prisma/                 # Database schema and migrations
├── docker-compose.yml      # Development environment
└── README.md
```

## Quick Start

1. **Clone and install dependencies**
   ```bash
   npm install
   cd client && npm install
   cd ../server && npm install
   ```

2. **Start development environment**
   ```bash
   docker-compose up -d  # Start PostgreSQL and Redis
   ```

3. **Setup database**
   ```bash
   cd server
   npx prisma migrate dev
   npx prisma generate
   ```

4. **Start the application**
   ```bash
   # Terminal 1 - Backend
   cd server && npm run dev

   # Terminal 2 - Frontend
   cd client && npm start
   ```

5. **Access the app**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

## Environment Variables

Create `.env` files in both client and server directories:

**server/.env**
```
DATABASE_URL="postgresql://user:password@localhost:5432/socialmedia"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="your-jwt-secret"
PORT=5000
```

**client/.env**
```
REACT_APP_API_URL=http://localhost:5000
REACT_APP_SOCKET_URL=http://localhost:5000
```

## API Endpoints

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/posts` - Get all posts
- `POST /api/posts` - Create new post
- `GET /api/messages` - Get chat messages
- `POST /api/messages` - Send message

## Socket Events

- `join_room` - Join chat room
- `send_message` - Send message to room
- `receive_message` - Receive new message
- `user_online` - User comes online
- `user_offline` - User goes offline

## Development

- Backend runs on port 5000
- Frontend runs on port 3000
- PostgreSQL on port 5432
- Redis on port 6379
