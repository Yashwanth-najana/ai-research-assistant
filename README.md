
# AI Research Assistant

An AI-powered research assistant built using TypeScript, Node.js, and Groq API. It uses multiple tools to research technical topics, collect information, generate structured JSON reports, and track token usage and estimated API costs.

## Features

- AI-powered research using Groq.
- Automatic tool selection and execution.
- Local technical knowledge base.
- AWS service database lookup.
- External research using Wikipedia API.
- Multi-tool agent workflow.
- Structured JSON research reports.
- Automatic report saving.
- Token usage tracking.
- Cache usage monitoring.
- Estimated API cost calculation.
- Error handling and input validation.

## Technologies Used

- Node.js
- TypeScript
- Groq API
- OpenAI-compatible tool calling
- Wikipedia API
- dotenv
- tsx

## Project Structure

```text
claude-research-assistant/
│
├── src/
│   ├── tools/
│   │   ├── knowledge.ts
│   │   ├── database.ts
│   │   └── web-search.ts
│   │
│   └── index.ts
│
├── reports/
│   └── research-report.json
│
├── .env
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## Agent Tools

### 1. Knowledge Lookup
Searches the local knowledge base for:
- AWS
- EC2
- S3
- RDS
- Lambda
- Docker
- Kubernetes

### 2. Database Query
Retrieves AWS service records based on categories:
- Compute
- Storage
- Database

### 3. Web Search
Uses the Wikipedia API to retrieve external research information.

## Installation

Clone the repository:

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd claude-research-assistant
```

Install dependencies:

```bash
npm install
```

## Environment Configuration

Create a `.env` file in the project root:

```env
GROQ_API_KEY=your_groq_api_key
```

Never share or commit your API key.

## Run the Application

```bash
npm run dev
```

Enter a research question when prompted.

Example:

```text
Research AWS EC2
```

To exit:

```text
exit
```

## Research Reports

Generated reports are automatically saved inside the `reports/` directory.

Each report contains:

- Research title
- Summary
- Findings
- Sources
- Limitations

Reports are stored in JSON format.

## Usage and Cost Monitoring

The application tracks:

- Total API requests
- Total tokens
- Prompt tokens
- Completion tokens
- Cached prompt tokens
- Cache hit rate
- Estimated API cost

Cost estimates use configured model pricing and may change when provider pricing changes.

## Error Handling

The application includes:

- Missing API key validation
- API request error handling
- Tool execution error handling
- JSON parsing validation
- Report structure validation
- Report saving error handling

## Limitations

- Uses Groq API rather than Anthropic Claude API.
- Web research is limited to Wikipedia search results.
- Local knowledge and database information are limited to predefined records.
- Cache metrics depend on usage information reported by the provider.
- Cost estimates are approximate.

## Future Improvements

- Add more research tools.
- Integrate additional external search providers.
- Improve knowledge retrieval accuracy.
- Add PDF report generation.
- Build a web-based user interface.
- Add research history and report management.

## Author

Developed as an AI research assistant project using TypeScript and Groq.