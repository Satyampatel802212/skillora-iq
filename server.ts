import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mammoth from 'mammoth';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-helium';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function handleGeminiError(res: express.Response, err: unknown, fallbackMessage: string) {
  const message = err instanceof Error ? err.message : String(err);
  if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
    res.status(401).json({
      error: 'Gemini API authentication failed. Check the GEMINI_API_KEY configured in Settings > Secrets.',
    });
    return;
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    res.status(429).json({
      error: 'Gemini API rate limit reached. Please wait a moment and try again.',
    });
    return;
  }
  console.error('[SkillLens API error]', message);
  res.status(500).json({ error: fallbackMessage });
}

function normalizeSkillList(skills: unknown): string[] {
  if (!Array.isArray(skills)) return [];
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of skills) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      cleaned.push(trimmed);
    }
  }
  return cleaned;
}

const app = express();
app.use(express.json({ limit: '15mb' }));

// Extract required skills from a raw job description
app.post('/api/extract-jd', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets to extract skills automatically.',
    });
    return;
  }

  const jobDescription = typeof req.body?.jobDescription === 'string' ? req.body.jobDescription.trim() : '';
  const jobTitle = typeof req.body?.jobTitle === 'string' ? req.body.jobTitle.trim() : '';

  if (!jobDescription || jobDescription.length < 15) {
    res.status(400).json({ error: 'Please provide a fuller job description (at least 15 characters).' });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      system_instruction:
        'You extract concise, canonical technical and domain skills required by a job description. Avoid soft fluff unless essential. Return between 6 and 14 crisp skill labels (e.g., "Python", "FastAPI", "PostgreSQL", "LLM Orchestration", "pgvector").',
      input: `Job Title: ${jobTitle || 'Unspecified'}\n\nJob Description:\n${jobDescription.slice(0, 12000)}`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            suggestedTitle: {
              type: 'string',
              description: 'Clean job title inferred from the description if none was supplied.',
            },
            skills: {
              type: 'array',
              items: { type: 'string' },
              description: 'Canonical list of required skills extracted from the job description.',
            },
            summary: {
              type: 'string',
              description: 'One short sentence describing the role scope.',
            },
          },
          required: ['skills'],
        },
      },
    });

    const raw = interaction.output_text?.trim() || '{}';
    const parsed = JSON.parse(raw) as { suggestedTitle?: string; skills?: string[]; summary?: string };
    const skills = normalizeSkillList(parsed.skills).slice(0, 18);

    res.json({
      skills,
      suggestedTitle: typeof parsed.suggestedTitle === 'string' ? parsed.suggestedTitle.trim() : undefined,
      summary: typeof parsed.summary === 'string' ? parsed.summary.trim() : undefined,
    });
  } catch (err) {
    handleGeminiError(res, err, 'Failed to extract skills from the job description.');
  }
});

// Parse an uploaded resume file (PDF, DOCX, TXT) and extract candidate name + skills
app.post('/api/parse-resume', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets to parse uploaded resumes.',
    });
    return;
  }

  const fileName = typeof req.body?.fileName === 'string' ? req.body.fileName.trim() : 'resume.txt';
  const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : 'text/plain';
  const contentBase64 = typeof req.body?.contentBase64 === 'string' ? req.body.contentBase64 : '';
  const textContent = typeof req.body?.textContent === 'string' ? req.body.textContent : '';

  if (!contentBase64 && !textContent) {
    res.status(400).json({ error: 'Resume file content is empty.' });
    return;
  }

  const lowerName = fileName.toLowerCase();
  const isPdf = mimeType === 'application/pdf' || lowerName.endsWith('.pdf');
  const isDocx =
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    lowerName.endsWith('.docx');

  try {
    let inputBlocks: Array<
      | { type: 'text'; text: string }
      | { type: 'document'; mime_type: string; data: string }
    >;

    if (isPdf && contentBase64) {
      inputBlocks = [
        {
          type: 'document',
          mime_type: 'application/pdf',
          data: contentBase64,
        },
        {
          type: 'text',
          text: `Extract the candidate name, a crisp canonical list of all technical and domain skills present in this resume (${fileName}), and a concise one-sentence background summary.`,
        },
      ];
    } else if (isDocx && contentBase64) {
      const buffer = Buffer.from(contentBase64, 'base64');
      const extracted = await mammoth.extractRawText({ buffer });
      const docxText = extracted.value.trim();
      if (!docxText) {
        res.status(400).json({ error: 'Could not read any text from the uploaded DOCX file.' });
        return;
      }
      inputBlocks = [
        {
          type: 'text',
          text: `Resume File: ${fileName}\n\n${docxText.slice(0, 18000)}\n\nExtract the candidate name, canonical list of technical and domain skills, and a concise one-sentence background summary.`,
        },
      ];
    } else {
      const plain = textContent || (contentBase64 ? Buffer.from(contentBase64, 'base64').toString('utf8') : '');
      if (!plain.trim()) {
        res.status(400).json({ error: 'Could not read any text from the uploaded resume.' });
        return;
      }
      inputBlocks = [
        {
          type: 'text',
          text: `Resume File: ${fileName}\n\n${plain.slice(0, 18000)}\n\nExtract the candidate name, canonical list of technical and domain skills, and a concise one-sentence background summary.`,
        },
      ];
    }

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      system_instruction:
        'You are a precise resume parser. Extract the candidate full name (fall back to a clean name inferred from the filename if absent), 6 to 20 canonical skill names using standard industry spellings (e.g., "Python", "FastAPI", "PostgreSQL", "React", "Docker", "NLP", "LLM Orchestration", "pgvector", "AsyncIO", "SQLAlchemy"), and a concise one-sentence candidate summary.',
      input: inputBlocks,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            candidateName: { type: 'string' },
            skills: {
              type: 'array',
              items: { type: 'string' },
            },
            summary: { type: 'string' },
          },
          required: ['candidateName', 'skills'],
        },
      },
    });

    const raw = interaction.output_text?.trim() || '{}';
    const parsed = JSON.parse(raw) as { candidateName?: string; skills?: string[]; summary?: string };

    const inferredFallbackName = fileName
      .replace(/\.(pdf|docx|txt|md)$/i, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\b(resume|cv|backend|frontend|nlp|engineer)\b/gi, '')
      .trim();

    res.json({
      candidateName:
        (typeof parsed.candidateName === 'string' && parsed.candidateName.trim()) ||
        inferredFallbackName ||
        'Candidate',
      skills: normalizeSkillList(parsed.skills).slice(0, 24),
      summary: typeof parsed.summary === 'string' ? parsed.summary.trim() : '',
    });
  } catch (err) {
    handleGeminiError(res, err, 'Failed to parse the uploaded resume.');
  }
});

// Generate gap rationales and curated learning courses for missing skills
app.post('/api/analyze-gaps', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets to generate tailored gap insights and courses.',
    });
    return;
  }

  const jobTitle = typeof req.body?.jobTitle === 'string' ? req.body.jobTitle.trim() : 'Target Role';
  const requiredSkills = normalizeSkillList(req.body?.requiredSkills);
  const candidateName = typeof req.body?.candidateName === 'string' ? req.body.candidateName.trim() : 'Candidate';
  const candidateSkills = normalizeSkillList(req.body?.candidateSkills);
  const missingSkills = normalizeSkillList(req.body?.missingSkills);

  if (missingSkills.length === 0) {
    res.json({ gapInsights: [], courses: [], totalWeeks: 0 });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      system_instruction:
        'You are a technical hiring advisor creating practical skill-gap rationales and concrete, realistic upskilling curricula. Keep notes concise (6-12 words) and ramp estimates realistic (1-3 weeks per skill). Generate 3 prioritized learning modules (Course, Hands-on Lab, or Capstone Project) targeting the candidate missing skills.',
      input: JSON.stringify({
        jobTitle,
        requiredSkills,
        candidateName,
        candidateSkills,
        missingSkills,
      }),
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            gapInsights: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  skill: { type: 'string' },
                  note: { type: 'string', description: 'Short reason the skill matters for this role.' },
                  rampWeeks: { type: 'number' },
                  rampLabel: { type: 'string', description: 'e.g., Est. 2 wks ramp-up' },
                },
                required: ['skill', 'note', 'rampWeeks', 'rampLabel'],
              },
            },
            courses: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  skill: { type: 'string' },
                  hours: { type: 'number' },
                  title: { type: 'string' },
                  provider: { type: 'string', description: 'Provider · Format, e.g., DeepLearning.AI · Course' },
                  desc: { type: 'string' },
                  priority: { type: 'string', description: 'Priority 1, Priority 2, Priority 3' },
                },
                required: ['skill', 'hours', 'title', 'provider', 'desc', 'priority'],
              },
            },
            totalWeeks: { type: 'number' },
          },
          required: ['gapInsights', 'courses', 'totalWeeks'],
        },
      },
    });

    const raw = interaction.output_text?.trim() || '{}';
    const parsed = JSON.parse(raw) as {
      gapInsights?: Array<{ skill: string; note: string; rampWeeks: number; rampLabel: string }>;
      courses?: Array<{ skill: string; hours: number; title: string; provider: string; desc: string; priority: string }>;
      totalWeeks?: number;
    };

    res.json({
      gapInsights: Array.isArray(parsed.gapInsights) ? parsed.gapInsights : [],
      courses: Array.isArray(parsed.courses) ? parsed.courses.slice(0, 6) : [],
      totalWeeks: typeof parsed.totalWeeks === 'number' ? Math.max(1, Math.round(parsed.totalWeeks)) : missingSkills.length * 2,
    });
  } catch (err) {
    handleGeminiError(res, err, 'Failed to generate gap analysis and learning path recommendations.');
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((req, res) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SkillLens server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SkillLens server:', err);
  process.exit(1);
});
