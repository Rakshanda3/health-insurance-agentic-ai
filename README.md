# Health Insurance Agentic AI

This project is a healthcare insurance question-answering app built with:

- React frontend
- TypeScript API server
- Python MCP-style tools server
- Groq LLM

## Project structure

- `apps/frontend-react` - React frontend
- `apps/api-server` - TypeScript API server
- `apps/mcp-server-python` - Python bridge/tools server
- `data/synthetic` - synthetic claims, members, and prior auth data

## Setup

Create this file:

`apps/api-server/.env`

Example:

```env
OPENAI_API_KEY=your_groq_api_key_here
OPENAI_BASE_URL=https://api.groq.com/openai/v1
OPENAI_MODEL=llama-3.3-70b-versatile
MCP_BRIDGE_URL=http://localhost:9000
WEB_ORIGIN=http://localhost:5173
PORT=3001
```

## Install dependencies

### API server

```bash
cd apps/api-server
npm install
```

### Frontend

```bash
cd apps/frontend-react
npm install
```

### Python server

```bash
cd apps/mcp-server-python
pip install -r requirements.txt
```

## Run the project

Open 3 terminals.

### Terminal 1 - API server

```bash
cd apps/api-server
npm run dev
```

### Terminal 2 - Python bridge server

```bash
cd apps/mcp-server-python
uvicorn bridge_api:app --reload --port 9000
```

### Terminal 3 - Frontend

```bash
cd apps/frontend-react
npm run dev
```

## URLs

- Frontend: `http://localhost:5173`
- API health: `http://localhost:3001/health`
- Python bridge health: `http://127.0.0.1:9000/health`

## Example question

- Question: `Why was claim C-1023 denied?`
- Claim ID: `C-1023`
- Member ID: `M-1001`

## Notes

- The frontend calls the API server
- The API server uses Groq for tool-calling
- The Python server provides claim, member, and prior-auth data
- Data comes from the files in `data/synthetic`
