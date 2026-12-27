# Skillora IQ

Skillora IQ (also presented in the app as **SkillLens**) is a resume and job-description workbench for recruiters and hiring teams. It parses resumes, extracts required skills, ranks candidates by role fit, explains skill gaps, and creates practical onboarding plans.

## Features

- Extract skills and summary details from PDF, DOCX, TXT, or pasted resume content
- Extract a role title, summary, and required skills from a job description
- Rank candidates against the active requisition
- Compare matched and missing skills for each candidate
- Generate gap rationales and estimated ramp-up time
- Build prioritized learning modules for missing skills
- Customize requisitions, required skills, and candidate profiles
- Persist work locally in the browser
- Share onboarding plans as text

## Tech Stack

- React 19
- TypeScript
- Vite 8
- Tailwind CSS 4
- Express
- Google Gemini API through `@google/genai`
- Mammoth for DOCX text extraction
- Bun or npm for package management

## Prerequisites

- Node.js 22 or later
- A Google Gemini API key
- Bun or npm

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/Satyampatel802212/skillora-iq.git
cd skillora-iq
```

### 2. Install dependencies

Using Bun:

```bash
bun install
```

Using npm:

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file from the example:

```bash
cp .env.example .env
```

Set `GEMINI_API_KEY` in `.env`:

```env
GEMINI_API_KEY="your-gemini-api-key"
```

`APP_URL` is optional for local development and is used when the app is deployed behind a hosted URL.

### 4. Start the development server

Using Bun:

```bash
bun run dev
```

Using npm:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Production Build

Build the React application:

```bash
bun run build
```

Then start the Express server in production mode:

```bash
NODE_ENV=production bun run start
```

With npm:

```bash
npm run build
NODE_ENV=production npm start
```

The server listens on port `3000` by default. Set `PORT` to use another port:

```bash
PORT=8080 NODE_ENV=production bun run start
```

## Available Scripts

| Script | Description |
| --- | --- |
| `dev` | Runs the Express server with Vite middleware |
| `start` | Starts the server |
| `build` | Creates a production build in `dist/` |
| `preview` | Runs the Vite preview server |
| `lint` | Runs TypeScript type checking |
| `clean` | Removes generated build output |

## API Endpoints

The Express server exposes the following Gemini-powered endpoints:

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/extract-jd` | `POST` | Extract required skills and a summary from a job description |
| `/api/parse-resume` | `POST` | Parse candidate name, skills, and summary from resume content |
| `/api/analyze-gaps` | `POST` | Generate missing-skill gap insights and learning modules |

All three endpoints require `GEMINI_API_KEY`.

## Project Structure

```text
skillora-iq/
├── server.ts                 # Express server and Gemini API routes
├── src/
│   ├── App.tsx               # Main application state and routing
│   ├── components/           # Intake, reports, learning paths, and modals
│   ├── data/seed.ts          # Seed requisitions and course catalogs
│   ├── utils/matching.ts     # Candidate matching and ramp-up calculations
│   └── types.ts              # Shared TypeScript types
├── design/                   # HTML design references
├── public/                   # Static public assets
├── vite.config.ts            # Vite configuration
└── package.json
```

## Data Storage

Requisitions, candidates, active selections, and included learning modules are stored in the browser under the `skilllens_state_v1` local-storage key. No application database is required.

## Development Notes

- Run `bun run lint` or `npm run lint` for TypeScript validation.
- Resume uploads are sent to the server as base64 content or plain text.
- PDF files are processed by the Gemini API.
- DOCX files are converted to plain text with Mammoth before parsing.
- The application includes local fallback matching, gap, and course data when AI-generated results are unavailable.

## License

No license has been declared for this repository.
