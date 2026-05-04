# Digital Gratitude Journal - Final MERN Merged Version

This final version merges the beautiful `test4` static website design with the MERN stack backend.

## What is included

- React + Vite frontend
- Node.js + Express backend
- MongoDB Atlas support
- JWT authentication
- Login and signup pages with botanical image UI
- Saved login cards after logout
- Dashboard with the same polished botanical/glass design style
- Journal entry creation
- Journal history
- Mood graph
- Mindful breathing timer with lotus/moon animation
- Chat and posts UI
- Profile editing
- Dark mode
- Floating glass dock navigation
- Animated petals and background effects

## Run Backend

```bash
cd server
npm install
```

Create `.env` inside `server`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_secret_key
CLIENT_URL=http://localhost:5173
```

Run:

```bash
npm start
```

You should see:

```txt
API running on port 5000
```

## Run Frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Open:

```txt
http://localhost:5173
```

## Important

Keep both terminals running:

- Backend: `server` on port 5000
- Frontend: `client` on port 5173

If MongoDB Atlas SRV gives DNS issue, use the direct shard connection string you tested earlier.
