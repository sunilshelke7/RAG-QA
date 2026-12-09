# RAG Q&A System

A Retrieval-Augmented Generation (RAG) question-answering application built with **FastAPI**, **LangChain**, **Qdrant Cloud**, and **OpenAI**.

## Features

- **Document Upload**: Upload PDF, TXT, and CSV files, extract text, split into chunks, and store embeddings in Qdrant Cloud.
- **Intelligent Q&A**: Ask natural language questions over uploaded documents with source attribution and streaming responses (`POST /query`, `POST /query/stream`, `POST /query/search`).
- **Evaluation & Observability**: Optional RAGAS evaluation (`faithfulness`, `answer_relevancy`) and LangSmith tracing.
- **Web UI & API Docs**: Built-in web interface at `/` and interactive Swagger UI at `/docs`.

## Tech Stack

- **Python 3.12+**
- **FastAPI** & **Uvicorn**
- **LangChain** (`langchain`, `langchain-openai`, `langchain-qdrant`)
- **Qdrant Cloud** (`qdrant-client`)
- **OpenAI** (`text-embedding-3-small`, `gpt-4o-mini`)
- **RAGAS** & **LangSmith**

## Quick Start

### 1. Install Dependencies

Using `uv` (recommended):

```bash
uv sync
```

Or using `pip` in a virtual environment:

```bash
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your credentials (`.env` is gitignored and must not be committed):

```bash
cp .env.example .env
```

Required variables in `.env`:

```env
OPENAI_API_KEY=your-openai-api-key
QDRANT_URL=https://your-cluster.qdrant.io
QDRANT_API_KEY=your-qdrant-api-key
```

Optional variables include `COLLECTION_NAME`, `CHUNK_SIZE`, `CHUNK_OVERLAP`, `EMBEDDING_MODEL`, `LLM_MODEL`, `LLM_TEMPERATURE`, `RETRIEVAL_K`, `LOG_LEVEL`, `API_HOST`, `API_PORT`, and LangSmith tracing settings.

### 3. Run the Application

```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Or:

```bash
python -m app.main
```

### 4. Open in Browser

- **Web UI**: http://127.0.0.1:8000/
- **Swagger UI**: http://127.0.0.1:8000/docs
- **ReDoc**: http://127.0.0.1:8000/redoc
- **Health Check**: http://127.0.0.1:8000/health
- **Readiness Check**: http://127.0.0.1:8000/health/ready

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | `GET` | Web UI |
| `/health` | `GET` | Basic health check |
| `/health/ready` | `GET` | Readiness check including Qdrant connectivity |
| `/documents/upload` | `POST` | Upload and index a PDF, TXT, or CSV file |
| `/documents/info` | `GET` | Get Qdrant collection info |
| `/documents/collection` | `DELETE` | Delete all indexed documents |
| `/query` | `POST` | Ask a question with optional sources and RAGAS evaluation |
| `/query/stream` | `POST` | Stream answer tokens |
| `/query/search` | `POST` | Semantic similarity search without generation |

## Running Tests

Install dev dependencies and run `pytest`:

```bash
pip install -r requirements-dev.txt
pytest
```

## Project Structure

```text
rag-qa-project-main/
├── app/
│   ├── main.py                  # FastAPI entry point
│   ├── config.py                # Pydantic settings
│   ├── api/
│   │   ├── schemas.py           # Request/response models
│   │   └── routes/
│   │       ├── health.py        # Health & readiness endpoints
│   │       ├── documents.py     # Document upload & collection endpoints
│   │       └── query.py         # Q&A, streaming, and search endpoints
│   ├── core/
│   │   ├── document_processor.py
│   │   ├── embeddings.py
│   │   ├── vector_store.py
│   │   ├── rag_chain.py
│   │   └── ragas_evaluator.py
│   └── utils/
│       └── logger.py
├── static/                      # Frontend HTML, CSS, and JS
├── sample_data/                 # Sample documents folder
├── tests/                       # Unit tests
├── .env.example                 # Environment template
├── .gitignore                   # Git ignore rules (.env and .venv excluded)
├── pyproject.toml               # Project configuration
├── pytest.ini                   # Pytest configuration
├── requirements.txt             # Runtime dependencies
├── requirements-dev.txt         # Test/dev dependencies
├── uv.lock                      # Locked dependencies
└── README.md
```
