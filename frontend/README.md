# knowmeAI frontend

The portfolio chat uses React, JavaScript, plain CSS, and Vite. Run these commands from the `knowmeAI` directory in two PowerShell terminals.

## Run locally

In the first terminal, start FastAPI from the directory containing `Resume.pdf`. The backend reads `GROQ_API_KEY` from the project’s `.env` file.

```powershell
Set-Location .\backend
..\.venv\Scripts\python.exe -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

In the second terminal, start Vite and open the local URL it prints.

```powershell
Set-Location .\frontend
npm.cmd ci
npm.cmd run dev
```

Use `npm.cmd run lint` to check the code and `npm.cmd run build` to create the production files in `dist`.

## How a question reaches FastAPI

1. In `src/App.jsx`, typing updates `question`. Clicking Send or pressing Enter submits the form. `handleSubmit` passes the text to `sendQuestion`.
2. `sendQuestion` trims the text and adds the question to `messages` with `isLoading: true`. React shows the question and “Preparing an answer…”.
3. `fetch` sends just the current question, for example `{"question":"What skills do you have?"}`, to `POST /api/chat`. In development, `vite.config.js` forwards it to `POST http://127.0.0.1:8000/chat`.
4. FastAPI reads the resume and reuses the last parsed result in memory if the text matches. The first question after a server restart or a resume change takes longer because Groq parses the resume first.
5. The browser requests `Accept: text/plain`. FastAPI streams Groq’s answer, and `sendQuestion` adds each chunk to the same message. `ChatMessage` renders the growing Markdown reply. If the connection breaks, Retry replaces the partial answer. Other clients can still request the default JSON response with an `answer` field.

The suggestions in `src/Profile.jsx` call the same `sendQuestion` function. Retry also passes the original message index so the reply stays in place. The conversation lives in React state and clears on refresh or New chat.

## Production routing

Serve the contents of `frontend/dist` at the site root. Configure the web server to proxy `POST /api/chat` to the FastAPI service’s `POST /chat` endpoint, preserving the JSON body, content type, HTTP status, and response. Apply this rule before any fallback to `index.html`. The Vite development proxy runs only during local development.

Forward the `Accept` header and disable response buffering for this route so each chunk reaches the browser immediately. Keep the API key and resume on the FastAPI server. Allow time for parsing the resume and generating an answer when configuring the proxy timeout.

## Welcome illustration

The built-in ImageGen tool generated [the welcome illustration](src/assets/assistant.webp) with this prompt.

> Wide, text-free illustration for a portfolio chat welcome screen. A friendly white robot with a navy smiling visor and blue headphones waves from behind a pale blue laptop with a four-point star. Small steaming mug on the left, potted plant on the right, a few floating sparkles. Crisp hand-drawn navy outlines, cobalt blue accents and subtle blue shading on pure white. Compact 2:1 composition, no frame.
