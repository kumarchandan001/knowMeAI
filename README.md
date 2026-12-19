# knowMeAI

knowMeAI is Chandan Kumar’s interactive portfolio. Recruiters can ask about his skills, projects, education, and experience, then read the answer as it streams into the chat.

## Live Demo

https://knowmeai.onrender.com

Try asking **“How did you use Python in your projects?”** The assistant uses the résumé as its source. When the résumé lacks an answer, the prompt instructs the assistant to say so.

![The knowMeAI portfolio with Chandan’s profile, four suggested questions, and a chat composer](docs/portfolio.png)

## How it works

1. **Ask a question.** The React interface sends the current question to FastAPI. Chat history stays in browser memory, so each question should include the context it needs.
2. **Read the résumé.** On each request, pypdf extracts the PDF text. When the text changes or the server restarts, Groq converts it into structured data that Pydantic validates. FastAPI caches the last successful parse in memory.
3. **Stream the reply.** The backend sends the structured résumé and question to `openai/gpt-oss-20b` through Groq. React renders Markdown paragraphs, lists, and tables as the text arrives.

Scroll up to pause automatic scrolling. If the connection drops, **Retry** replaces the partial answer in place. **New chat** cancels the active request and clears the conversation.

## Run locally

These PowerShell instructions use Git, Python 3.14, uv, Node.js 24, and npm. You’ll also need a PDF résumé with selectable text and a [Groq API key](https://console.groq.com/keys).

### 1. Clone the repository and install Python dependencies

```powershell
git clone https://github.com/kumarchandan001/knowMeAI.git
Set-Location knowMeAI
uv sync --locked
```

### 2. Supply the two local files

| Path from the repository root | Contents |
| --- | --- |
| `.env` | A line containing `GROQ_API_KEY=your_groq_api_key`, with your key in place of the placeholder |
| `backend/Resume.pdf` | The résumé the assistant should use, with this exact filename |

Git ignores both files. The PDF stays on the server, and the backend sends its extracted text to Groq for parsing. Use a résumé whose details you’re comfortable sharing with visitors.

### 3. Start FastAPI

Run the server from `backend` so it can find `Resume.pdf`.

```powershell
Set-Location backend
..\.venv\Scripts\python.exe -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

### 4. Start the frontend

Open a second PowerShell terminal at the repository root.

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev
```

Open the URL Vite prints, usually [localhost:5173](http://localhost:5173). Select a suggested question or type your own. Press **Enter** to send and **Shift + Enter** to insert a line break. The first reply can take longer while the backend parses the résumé.

## Chat API

Vite forwards `POST /api/chat` to `POST http://127.0.0.1:8000/chat`. Each request uses `Content-Type: application/json` and contains one question.

```json
{
  "question": "What technical skills do you have?"
}
```

| Request header | Response |
| --- | --- |
| `Accept: text/plain` | A UTF-8 stream containing the answer as Markdown |
| `Accept: application/json` or omitted | A JSON object with the complete answer in the `answer` field |

You can test the endpoint in the [local FastAPI docs](http://127.0.0.1:8000/docs).

## Development and deployment

Run these commands from `frontend` to lint the JavaScript and build the production site.

```powershell
npm.cmd run lint
npm.cmd run build
```

Serve `frontend/dist` at the site root. Forward `POST /api/chat` to FastAPI’s `/chat` route, preserve the `Accept` header, and disable response buffering so visitors see each chunk as it arrives. See the [frontend guide](frontend/README.md#production-routing) for the proxy setup.

## Customize the portfolio

Replacing `backend/Resume.pdf` changes the information available to the assistant. The profile shown in the browser comes from the frontend source files.

| What to change | File |
| --- | --- |
| Name, initials, and suggested questions | [Profile.jsx](frontend/src/Profile.jsx) |
| Welcome message, input placeholder, and accessible label | [App.jsx](frontend/src/App.jsx) |
| Browser tab title | [index.html](frontend/index.html) |
| Résumé schema, model, and interview prompts | [main.py](backend/main.py) |
