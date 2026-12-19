# AI Arch Designer

AI Arch Designer is a web application foundation for describing software
requirements and designing architecture diagrams. The repository is split into
a Next.js frontend and a FastAPI backend.

## Project structure

```text
AI_ARCH_DESIGNER/
|-- backend/
|   |-- app/
|   |   |-- __init__.py
|   |   `-- main.py
|   `-- requirements.txt
|-- frontend/
|   |-- src/app/
|   |   |-- globals.css
|   |   |-- layout.tsx
|   |   `-- page.tsx
|   |-- src/components/
|   |   `-- architecture-editor.tsx
|   |-- package.json
|   `-- ...
|-- .env.example
`-- README.md
```

## Prerequisites

- Node.js 20.9 or later and npm
- Python 3.11 or later and pip

## Run the frontend

```powershell
Set-Location frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Run the backend

From the project root, create and activate a virtual environment, then install
the backend dependencies:

```powershell
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1
Set-Location backend
python -m pip install -r requirements.txt
uvicorn app.main:app --reload
```

The FastAPI application is available at [http://localhost:8000](http://localhost:8000).
Interactive API documentation will be available at
[http://localhost:8000/docs](http://localhost:8000/docs).

## Start both services

From the project root, run the launcher in PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File .\run-app.ps1
```

It opens separate windows for the backend and frontend and installs their
dependencies only if they are missing. Open
[http://localhost:3000](http://localhost:3000); the backend API docs are at
[http://localhost:8000/docs](http://localhost:8000/docs). Close each service
window to stop it.

## Configuration

The frontend uses the same hostname as the open page on port `8000` by default,
so its sign-in cookie works whether you open `localhost` or `127.0.0.1`. Set
`NEXT_PUBLIC_API_BASE_URL` in `frontend/.env.local` only when the backend is at a
different address. AI model settings are entered in the app under **Settings**
rather than stored in environment variables.

## Accounts and security

You can open the editor and work as a guest without creating an account.
Signing in lets you save and reopen projects; choose
**Sign in** in the top bar when needed. The sign-in screen also offers
**Continue without signing in**. An existing session is restored automatically.
Use **Log out** in the top bar to end it. Passwords are stored as salted scrypt
hashes. Sessions use random, server-side tracked tokens in HTTP-only,
SameSite=Lax cookies; projects are private to the signed-in account. Existing
projects without an owner are assigned to the first account created after upgrading.

For HTTPS deployments, set `SESSION_COOKIE_SECURE=true` in the backend process
environment and configure `CORS_ALLOWED_ORIGINS` as a comma-separated list of
trusted frontend origins. Email verification, password reset, and sign-in
rate limiting are not implemented; do not expose account creation to untrusted
networks.

To run model analysis:

1. Start Ollama locally and pull a model, or obtain credentials for an
   OpenAI-compatible provider.
2. Open **Settings** in the app, select a model from the dropdown (or choose
   **Other** to enter a custom model ID), and enter the matching endpoint.
   OpenAI-compatible providers require your own API key.
3. Use **Run Analysis** to send the requirements and current diagram to the
   FastAPI backend.

The API key is held in browser memory and sent in the request authorization
header. The backend does not persist or log it. Analysis sends only the
requirements, component names/descriptions, and connections to the configured
user-selected model endpoint; no app-owned model or API key is used. Model
settings and diagram changes reset when the page is refreshed.
Ollama endpoints are restricted to local hosts; remote OpenAI-compatible
endpoints must use HTTPS. Never place secrets in requirements or component
descriptions.

AI analysis is available to guests using their own configured model. It accepts
only a bounded architecture schema, sends no chat history, and uses a fixed
system prompt that treats diagram content as untrusted input. Model tools are
never enabled; responses must match a strict JSON schema and are rendered as
text, not executed. Context is capped at 6,000 characters, output at 400 tokens,
provider responses at 32 KB, and requests at 5 per minute / 30 per day per
signed-in account or guest IP address. Rate limits are held in process memory;
they reset on restart and are not shared across multiple workers. Prompt
injection cannot be eliminated by prompting alone. For production, add shared
rate limiting, sign-in protections, network egress/DNS controls, and monitoring.
The backend is a local-development starter, not a hardened public service.

## Current scope

The frontend includes a responsive architecture dashboard and an interactive
diagram editor. You can drag nodes, create directed connections by dragging
between node handles, edit or delete selected nodes and connections, and use
the local diagram-command assistant to add, remove, rename, or connect supported
components. These commands are processed locally and are not sent to an AI
model. Select a component to change its name, description, shape, palette color,
or custom color. Select a connection to edit its label, path shape, line pattern,
color, width, and arrow direction (forward, reverse, both, or none). The canvas
sidebar keeps the selected component or connection properties available while
you edit; the placeholder technology-stack panel has been removed.
Connection arrows indicate flow direction; use **Flow: On/Off** to optionally
animate traffic along connections, and click an edge to inspect and change its
label. The component library includes application, security, data, operations,
and infrastructure nodes plus expanded AWS, Azure, and Google Cloud service
catalogs. Component and shape sections can be collapsed independently. The
Shapes section includes squares, rectangles, rounded rectangles, circles,
ellipses, database cylinders, queues, pills, hexagons, clouds, diamonds,
parallelograms, and document shapes. Users can also upload custom SVG, PNG, JPG,
or WebP icons (up to 1 MB) and add them to the diagram. The top-bar theme
control switches between light and dark themes and remembers the preference in
the browser.

Use the canvas **Export** menu to download the diagram as PNG, SVG, or PDF, or
export its editable definition as JSON, Mermaid source, or Markdown
documentation. With **Flow: On**, the menu also offers a 3-second animated GIF
with moving flow indicators. PNG, SVG, and PDF remain static snapshots.

Use **New Project** to create a project, **My Projects** to open or delete saved
projects, and **Save** to persist the current title, requirements, node
positions, connections, viewport, and flow-animation preference to SQLite. The
backend creates `backend/ai_arch_designer.db` automatically when it starts.

The AI model settings are user-supplied; the app does not ship a model or API
key. **Run Analysis** calls the configured provider and fills **AI
Recommendations** with its response. Click **Get AI recommendations** in the
recommendation card to start an analysis; if no model is configured, the app
opens **Settings** first. Model settings and the local chat history remain in
browser memory and reset on refresh. Authentication protects the project and
analysis APIs, but the app remains a development starter and needs the listed
account protections before public deployment.
