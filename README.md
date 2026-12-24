# AI Mental Health Buddy

A full-stack AI-powered mental health assistant for students.

[**Live Demo**](https://ai-mental-health-buddy.vercel.app/)

## Features
- Real-time chat interface
- AI-powered emotional support
- Clean and responsive UI
- Dark mode toggle (defaults to Light mode)
- Built with React + Node.js

## Tech Stack
- Frontend: React + Tailwind
- Backend: Node.js + Express
- AI: OpenRouter (LLaMA 3)

## Setup

### Backend
cd backend
npm install
npm start

### Frontend
cd frontend
npm install
npm run dev

## Notes on Session Deletion
`DELETE /api/session/:sessionId` validates that `sessionId` is a UUID and deletes the matching session from MongoDB. Anyone who possesses the `sessionId` can delete that session; this is acceptable for now because the ID is a random UUID stored only in the user's browser, but it should move to per-user authentication in the future.
