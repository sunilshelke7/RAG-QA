<div align="center">

# 🤖 RAG Q&A System

### Production-Ready Retrieval-Augmented Generation with FastAPI & LangChain

[![Python](https://img.shields.io/badge/Python-3.12+-blue.svg)](https://www.python.org/downloads/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.109+-00a393.svg)](https://fastapi.tiangolo.com)
[![LangChain](https://img.shields.io/badge/LangChain-0.3+-1C3C3C.svg)](https://python.langchain.com)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](#📄-license)
[![CI/CD](https://img.shields.io/badge/CI%2FCD-GitHub%20Actions-2088FF.svg)](https://github.com/features/actions)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED.svg)](https://www.docker.com/)
[![AWS](https://img.shields.io/badge/AWS-EC2%20%2B%20ECR-FF9900.svg)](https://aws.amazon.com/ec2/)

[Live Demo](#-live-demo) •
[Features](#-features) •
[Quick Start](#-quick-start) •
[API Docs](#-api-endpoints) •
[Docker](#-docker-deployment) •
[Deployment](#-deployment) •
[Testing](#-testing)

<img src="https://raw.githubusercontent.com/PKief/vscode-material-icon-theme/main/icons/folder-app.svg" width="200"/>

</div>

---

## 📖 Overview

A **production-ready** RAG (Retrieval-Augmented Generation) system that enables intelligent Q&A over your documents. Built with a modern AI stack, Docker containerization, and automated CI/CD workflows.

- **Project Owner**: Sunil Shelke
- **Release Date**: December 2, 2026

---

## 🌐 Live Demo

Try the live application deployed on **AWS EC2**:

- 🖥️ **Web UI:** http://54.91.189.189:8000/ *(upload a PDF, TXT, or CSV and ask questions)*
- 🌐 **Swagger API Docs:** http://54.91.189.189:8000/docs *(test endpoints interactively with **Try it out**)*
- ❤️ **Health Check:** http://54.91.189.189:8000/health
- ✅ **Readiness Check (Qdrant DB):** http://54.91.189.189:8000/health/ready

### Quick Test via Terminal (`curl`)

```bash
# 1. Check health
curl http://54.91.189.189:8000/health

# 2. Upload a document
curl -X POST "http://54.91.189.189:8000/documents/upload" \
  -F "file=@sample.pdf"

# 3. Ask a question
curl -X POST "http://54.91.189.189:8000/query" \
  -H "Content-Type: application/json" \
  -d '{
    "question": "Summarize the uploaded document",
    "include_sources": true,
    "enable_evaluation": false
  }'
```

### 🎯 What is RAG?

RAG combines the power of **retrieval** (finding relevant information) with **generation** (creating coherent answers) to provide accurate, context-aware responses to your questions based on your own documents.

### 🌟 Key Highlights

- 🚀 **Production Ready**: Docker + CI/CD + AWS deployment
- 🧠 **Smart AI**: Powered by OpenAI GPT-4o-mini & LangChain
- 📊 **Observable**: LangSmith integration for full tracing
- ✅ **Evaluated**: RAGAS metrics for answer quality
- 🔒 **Secure**: Non-root Docker, API validation, error handling
- ⚡ **Fast**: Async operations, streaming responses
- 📈 **Scalable**: Cloud-native architecture

---

## ✨ Features

### 📄 Document Management
- ✅ Upload **PDF**, **TXT**, and **CSV** files
- ✅ Automatic text extraction and chunking
- ✅ Smart document splitting with overlap
- ✅ Vector storage in Qdrant Cloud

### 💬 Intelligent Q&A
- ✅ Natural language questions
- ✅ Context-aware answers
- ✅ Source attribution (see which docs were used)
- ✅ Streaming responses for real-time feedback
- ✅ Multiple query modes (standard, search-only)

### 🔍 Observability & Quality
- ✅ **LangSmith Tracing**: Full chain visibility, token tracking, cost analysis
- ✅ **RAGAS Evaluation**: Faithfulness & answer relevancy metrics
- ✅ **Structured Logging**: Comprehensive error tracking
- ✅ **Health Checks**: Readiness & liveness endpoints

### 🛠️ Developer Experience
- ✅ **Auto-generated Swagger docs** at `/docs`
- ✅ **Type-safe** Pydantic models
- ✅ **Comprehensive tests** with pytest
- ✅ **Hot reload** in development
- ✅ **CI/CD pipeline** with GitHub Actions

---

## 🏗️ Architecture

```mermaid
graph LR
    A[👤 User] -->|Upload Docs| B[FastAPI]
    A -->|Ask Question| B
    B --> C[📝 Document Processor]
    C --> D[🔢 OpenAI Embeddings]
    D --> E[(Qdrant Vector DB)]
    B --> F[🔍 RAG Chain]
    F --> E
    F --> G[🤖 OpenAI GPT-4o-mini]
    G --> H[📊 RAGAS Evaluator]
    F --> I[📈 LangSmith]
    H --> A
```

### Tech Stack

| Component | Technology | Purpose |
|-----------|------------|---------|
| 🐍 Language | **Python 3.12** | Modern Python with type hints |
| 🚀 API Framework | **FastAPI** | High-performance async API |
| 🧠 RAG Framework | **LangChain** | LLM orchestration |
| 🗄️ Vector DB | **Qdrant Cloud** | Semantic search |
| 🔢 Embeddings | **text-embedding-3-small** | Document encoding |
| 🤖 LLM | **GPT-4o-mini** | Answer generation |
| 📊 Evaluation | **RAGAS** | Quality metrics |
| 🔍 Observability | **LangSmith** | Tracing & monitoring |
| 🐳 Container | **Docker** | Containerization |
| ☁️ Cloud | **AWS EC2 & ECR** | Container registry & compute hosting |
| 🔄 CI/CD | **GitHub Actions** | Automated pipeline |

---

## 🚀 Quick Start

### Prerequisites

- 🐍 Python 3.12+
- 🔑 OpenAI API key ([Get one](https://platform.openai.com/api-keys))
- 🗄️ Qdrant Cloud account ([Sign up](https://cloud.qdrant.io/))

### 1️⃣ Clone & Install

```bash
# Clone repository
git clone https://github.com/sunilshelke7/RAG-QA.git
cd RAG-QA

# Install with UV (recommended)
uv sync

# Or with pip
pip install -r requirements.txt
```

### 2️⃣ Configure Environment

```bash
# Copy environment template
cp .env.example .env

# Edit with your credentials
```

**Required variables:**
```bash
OPENAI_API_KEY=sk-proj-your-key-here
QDRANT_URL=https://your-cluster.qdrant.io
QDRANT_API_KEY=your-qdrant-api-key
```

**Optional - LangSmith Observability:**
```bash
LANGSMITH_TRACING=true
LANGSMITH_API_KEY=lsv2_pt_your-key-here
LANGSMITH_PROJECT=rag-qa-production
```

### 3️⃣ Run Application

```bash
# Development mode with hot reload
uvicorn app.main:app --reload

# Or using Python
python -m app.main
```

### 4️⃣ Access API & UI

- 🖥️ **Web UI**: http://localhost:8000/
- 🌐 **Swagger UI**: http://localhost:8000/docs
- 📚 **ReDoc**: http://localhost:8000/redoc
- 🔍 **Health Check**: http://localhost:8000/health

---

## 📝 API Endpoints

### Document Management

| Endpoint | Method | Description | Example |
|----------|--------|-------------|---------|
| 📤 `/documents/upload` | POST | Upload document | [See below](#upload-a-document) |
| ℹ️ `/documents/info` | GET | Get collection stats | `curl /documents/info` |
| 🗑️ `/documents/collection` | DELETE | Delete all documents | `curl -X DELETE /documents/collection` |

### Query & Search

| Endpoint | Method | Description | Features |
|----------|--------|-------------|----------|
| 💬 `/query` | POST | Ask a question | Sources, Evaluation |
| 🌊 `/query/stream` | POST | Streaming response | Real-time tokens |
| 🔍 `/query/search` | POST | Search only | No generation |

### Health & Monitoring

| Endpoint | Method | Description |
|----------|--------|-------------|
| ❤️ `/health` | GET | Basic health check |
| ✅ `/health/ready` | GET | Readiness with DB status |

---

## 💡 Usage Examples

### Upload a Document

```bash
curl -X POST "http://localhost:8000/documents/upload" \
  -H "Content-Type: multipart/form-data" \
  -F "file=@research_paper.pdf"
```

**Response:**
```json
{
  "message": "Document uploaded and processed successfully",
  "filename": "research_paper.pdf",
  "chunks_created": 42,
  "document_ids": ["uuid-1", "uuid-2", "..."]
}
```

### Ask a Question

```bash
curl -X POST "http://localhost:8000/query" \
  -H "Content-Type: application/json" \
  -d '{
    "question": "What is the main contribution of this paper?",
    "include_sources": true,
    "enable_evaluation": false
  }'
```

**Response:**
```json
{
  "question": "What is the main contribution of this paper?",
  "answer": "The main contribution is...",
  "sources": [
    {
      "content": "Excerpt from page 3...",
      "metadata": {"source": "research_paper.pdf", "page": 3}
    }
  ],
  "processing_time_ms": 1234.5
}
```

### Query with RAGAS Evaluation

```bash
curl -X POST "http://localhost:8000/query" \
  -H "Content-Type: application/json" \
  -d '{
    "question": "Summarize the methodology",
    "include_sources": true,
    "enable_evaluation": true
  }'
```

**Response includes evaluation scores:**
```json
{
  "question": "Summarize the methodology",
  "answer": "The methodology involves...",
  "sources": ["..."],
  "processing_time_ms": 3456.7,
  "evaluation": {
    "faithfulness": 0.95,
    "answer_relevancy": 0.87,
    "evaluation_time_ms": 1200.5,
    "error": null
  }
}
```

---

## 🐳 Docker Deployment

### Using Docker Compose (Recommended)

```bash
# Build and run
docker compose up --build

# Run in detached mode
docker compose up -d

# View logs
docker compose logs -f rag-api

# Stop
docker compose down
```

### Using Docker Directly

```bash
# Build image
docker build -t rag-qa-system .

# Run container
docker run -p 8000:8000 --env-file .env rag-qa-system

# Run with custom port
docker run -p 3000:8000 --env-file .env rag-qa-system
```

---

## ☁️ Deployment

### Amazon EC2 + ECR (Automated via GitHub Actions)

Automated deployment with GitHub Actions (`.github/workflows/deploy.yml`):

1️⃣ **Setup AWS Resources**
```bash
# Ensure ECR repository exists
aws ecr create-repository --repository-name rag-qa-system-hybrid --region us-east-1
```
Launch an Ubuntu EC2 instance (`us-east-1`, >= 20 GiB EBS) with security group ports **22 (SSH)** and **8000 (TCP)** open.

2️⃣ **Configure GitHub Secrets**

Add these secrets in `Settings → Secrets and variables → Actions`:

- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`
- `EC2_HOST` (EC2 Public IPv4 address)
- `EC2_USER` (`ubuntu`)
- `EC2_SSH_KEY` (contents of your `.pem` key file)
- `OPENAI_API_KEY`
- `QDRANT_URL`
- `QDRANT_API_KEY`
- `LANGSMITH_API_KEY` (optional)

3️⃣ **Deploy**

```bash
# Push to main branch
git push origin main

# GitHub Actions automatically:
# ✅ Builds Docker image & pushes to Amazon ECR
# ✅ Installs Docker on EC2 if needed & logs in to ECR
# ✅ Pulls the image, restarts rag-qa-api on port 8000, and checks /health
```

4️⃣ **Access Your API**

- **Web UI:** http://54.91.189.189:8000/
- **Swagger UI:** http://54.91.189.189:8000/docs

---

## 🧪 Testing

### Run All Tests

```bash
# Install dev dependencies
uv sync --extra dev
# Or with pip:
pip install -r requirements-dev.txt

# Run tests with coverage
pytest --cov=app --cov-report=html
```

### Run Specific Tests

```bash
# Test health endpoints
pytest tests/test_health.py -v

# Test document endpoints
pytest tests/test_documents.py -v

# Test query endpoints
pytest tests/test_query.py -v

# Test RAGAS evaluator
pytest tests/test_ragas_evaluator.py -v
```

### Code Quality

```bash
# Format code
uv run black app/ tests/

# Lint code
uv run ruff check app/ tests/

# Fix linting issues
uv run ruff check app/ tests/ --fix

# Type checking
uv run mypy app/
```

---

## ⚙️ Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| **Required** |||
| `OPENAI_API_KEY` | - | OpenAI API key |
| `QDRANT_URL` | - | Qdrant Cloud URL |
| `QDRANT_API_KEY` | - | Qdrant API key |
| **Document Processing** |||
| `COLLECTION_NAME` | `rag_documents` | Vector collection name |
| `CHUNK_SIZE` | `1000` | Text chunk size |
| `CHUNK_OVERLAP` | `200` | Chunk overlap tokens |
| **AI Models** |||
| `EMBEDDING_MODEL` | `text-embedding-3-small` | OpenAI embedding model |
| `LLM_MODEL` | `gpt-4o-mini` | OpenAI chat model |
| `LLM_TEMPERATURE` | `0.0` | LLM temperature (0-2) |
| **RAGAS Evaluation** |||
| `RAGAS_LLM_MODEL` | (uses `LLM_MODEL`) | Model for evaluation |
| `RAGAS_TIMEOUT_SECONDS` | `30.0` | Evaluation timeout |
| **LangSmith Observability** |||
| `LANGSMITH_TRACING` | `false` | Enable LangSmith tracing |
| `LANGSMITH_API_KEY` | - | LangSmith API key |
| `LANGSMITH_PROJECT` | `rag-qa-production` | Project name |
| **API Settings** |||
| `API_HOST` | `0.0.0.0` | API host |
| `API_PORT` | `8000` | API port |
| `LOG_LEVEL` | `INFO` | Logging level |

---

## 📊 Project Structure

```text
RAG-QA/
├── 📁 app/                         # Application code
│   ├── main.py                     # FastAPI app entry
│   ├── config.py                   # Configuration
│   ├── 📁 api/
│   │   ├── 📁 routes/              # API endpoints
│   │   │   ├── health.py           # Health checks
│   │   │   ├── documents.py        # Document management
│   │   │   └── query.py            # Q&A endpoints
│   │   └── schemas.py              # Pydantic models
│   ├── 📁 core/                    # Business logic
│   │   ├── document_processor.py   # Doc loading & chunking
│   │   ├── embeddings.py           # Embedding service
│   │   ├── vector_store.py         # Qdrant operations
│   │   ├── rag_chain.py            # RAG orchestration
│   │   └── ragas_evaluator.py      # Quality evaluation
│   └── 📁 utils/
│       └── logger.py               # Logging setup
├── 📁 static/                      # Bootstrap 5 Web UI
│   ├── index.html
│   ├── css/custom.css
│   └── js/
├── 📁 sample_data/                 # Sample documents folder
├── 📁 tests/                       # Test suite
│   ├── conftest.py                 # Pytest fixtures
│   ├── test_health.py              # Health endpoint tests
│   ├── test_documents.py           # Document tests
│   ├── test_query.py               # API tests
│   └── test_ragas_evaluator.py     # Evaluation tests
├── 📁 .github/workflows/           # CI/CD pipelines
│   ├── ci.yml                      # Continuous Integration
│   └── deploy.yml                  # Deployment to AWS
├── .dockerignore                   # Docker build exclusions
├── Dockerfile                      # Production container
├── docker-compose.yml              # Local container setup
├── pyproject.toml                  # Project config (UV)
├── pytest.ini                      # Pytest configuration
├── requirements.txt                # Python dependencies
├── requirements-dev.txt            # Dev dependencies
├── uv.lock                         # Locked dependencies
├── .env.example                    # Environment template
├── .gitignore                      # Git ignore rules
└── README.md                       # This file
```

---

## 🔄 CI/CD Pipeline

### Continuous Integration (`.github/workflows/ci.yml`)

Runs on every push and pull request:

1. ✅ **Code Quality**
   - Ruff linting
   - Black formatting check
2. ✅ **Testing**
   - Unit tests with pytest
   - Coverage reports uploaded
3. ✅ **Docker Build**
   - Multi-stage build
   - Container app load verification
4. ✅ **Security**
   - Bandit security scan
   - Dependency vulnerability check (Safety)

### Continuous Deployment (`.github/workflows/deploy.yml`)

Deploys to Amazon EC2 on push to `main`:

1. 🏗️ **Build & Push**
   - Build Docker image
   - Tag with commit SHA + latest
   - Push to AWS ECR
2. 🚀 **Deploy**
   - SSH into EC2, ensure Docker & swap are ready, and log in to ECR
   - Pull new image and restart `rag-qa-api` container on port 8000
3. ✅ **Verify**
   - Health check endpoint probe on `http://<EC2_HOST>:8000/health`

---

## 📚 Additional Resources

### Documentation
- 📖 [FastAPI Docs](https://fastapi.tiangolo.com/)
- 🦜 [LangChain Docs](https://python.langchain.com/)
- 🗄️ [Qdrant Docs](https://qdrant.tech/documentation/)
- 🤖 [OpenAI API Docs](https://platform.openai.com/docs)
- 📊 [RAGAS Docs](https://docs.ragas.io/)
- 🔍 [LangSmith Docs](https://docs.smith.langchain.com/)

### Tutorials & Guides
- 🎓 [Building Production RAG Systems](https://www.anthropic.com/research/building-rag-systems)
- 🚀 [FastAPI Best Practices](https://github.com/zhanymkanov/fastapi-best-practices)
- 🐳 [Docker Best Practices](https://docs.docker.com/develop/dev-best-practices/)

---

## 📄 License

This project is licensed under the **MIT License**.

```text
MIT License

Copyright (c) 2026 Sunil Shelke

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.
```

---

## 🙏 Acknowledgments

Built with open-source tools:

- 🚀 [FastAPI](https://fastapi.tiangolo.com/) - Modern web framework
- 🦜 [LangChain](https://python.langchain.com/) - LLM framework
- 🗄️ [Qdrant](https://qdrant.tech/) - Vector database
- 🤖 [OpenAI](https://openai.com/) - AI models
- 🐳 [Docker](https://www.docker.com/) - Containerization
- ☁️ [AWS](https://aws.amazon.com/) - Cloud infrastructure
- 📊 [RAGAS](https://docs.ragas.io/) - RAG evaluation
- 🔍 [LangSmith](https://smith.langchain.com/) - Observability

---

## 💬 Support

- 👤 **Owner / Maintainer**: Sunil Shelke
- 💬 **Issues**: [GitHub Issues](https://github.com/sunilshelke7/RAG-QA/issues)

---

<div align="center">

### ⭐ Star this repo if you find it helpful!

**Maintained by Sunil Shelke**

[Report Bug](https://github.com/sunilshelke7/RAG-QA/issues) •
[Request Feature](https://github.com/sunilshelke7/RAG-QA/issues)

</div>
