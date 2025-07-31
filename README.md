# PostgreSQL + pgvector Knowledge Base

A TypeScript-based vector database system for storing and searching Slack conversations using **PostgreSQL with pgvector**. This is a **local-only** solution for sensitive data that requires no external cloud dependencies.

## Features

- **Vector similarity search** using pgvector extension
- **Full-text search** capabilities
- **Soft delete** functionality
- **Issue tracking** (resolved/unresolved flags)
- **Local deployment only** - no external dependencies
- **Production-ready** with proper error handling

## Project Structure

```
src/
├── database/
│   └── postgresConnection.ts    # PostgreSQL connection with pgvector
├── repositories/
│   └── slackMessageRepository.ts # SQL-based CRUD operations
├── services/
│   └── slackDataProcessor.ts    # Text processing and issue detection
├── types/
│   └── slack.ts                 # PostgreSQL-adapted interfaces
├── utils/
│   └── dataLoader.ts            # Slack data loading utilities
├── config/
│   └── vectorSearch.ts          # pgvector configuration

```

## Prerequisites

- PostgreSQL 12+ with pgvector extension
- Node.js 16+
- TypeScript

## Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd istack-buddy-knowledge-base-take2
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up PostgreSQL with pgvector**

   ```bash
   # Install pgvector extension
   # (Follow pgvector installation guide for your OS)
   ```

4. **Configure environment**
   ```bash
   # Copy and edit the environment file
   cp .env-dev .env-dev
   # Edit .env-dev with your PostgreSQL credentials
   ```

## Environment Configuration

Create `.env-dev` with your PostgreSQL settings:

```env
# PostgreSQL Configuration
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=istackbuddy-goof-kb
POSTGRES_USER=istackbuddy-goof
POSTGRES_PASSWORD=password

# Vector Configuration
VECTOR_DIMENSION=1536

# Application Configuration
NODE_ENV=development
```

## Usage

### Basic Usage

```typescript
import { SlackKnowledgeBase, SlackMessageInput } from "./src/index";

const knowledgeBase = new SlackKnowledgeBase();

// Initialize
await knowledgeBase.initialize();

// Create a message
const message: SlackMessageInput = {
  channelId: "general",
  authorId: "user123",
  slackMessageDateMs: Date.now(),
  messageText: "How do I set up authentication?",
  isIssueResolved: false,
};

const createdMessage = await knowledgeBase.createMessage(message);

// Search messages
const searchResults = await knowledgeBase.searchMessages("authentication");

// Find unresolved issues
const issues = await knowledgeBase.findUnresolvedIssues();

// Mark issue as resolved
await knowledgeBase.markIssueAsResolved(createdMessage.id);

// Get statistics
const stats = await knowledgeBase.getMessageStats();

// Clean up
await knowledgeBase.disconnect();
```

### Running Examples

```bash
# Run basic usage example
npx ts-node docs-living/00000-temp-dev-debug/script/basic-usage.ts

# Run simple demo
npx ts-node docs-living/00000-temp-dev-debug/script/simple-demo.ts
```

### Running Scripts

```bash
# Run scripts from project root
npx ts-node scripts/path/to/script.ts

# Run debug scripts
npx ts-node docs-living/dev-debug-scripts/path/to/script.ts
```

## API Reference

### SlackKnowledgeBase

#### Core Methods

- `initialize()`: Connect to database and set up tables
- `disconnect()`: Close database connection
- `createMessage(message)`: Create a new Slack message
- `findMessageById(id)`: Find message by ID
- `findMessagesByChannel(channelId)`: Find all messages in a channel
- `findMessagesByThread(threadId)`: Find all messages in a thread
- `updateMessage(id, updates)`: Update a message
- `markIssueAsResolved(id)`: Mark an issue as resolved
- `deleteMessage(id)`: Soft delete a message

#### Search Methods

- `searchMessages(searchText)`: Full-text search
- `findSimilarMessages(embedding)`: Vector similarity search
- `findUnresolvedIssues()`: Find all unresolved issues

#### Statistics

- `getMessageStats()`: Get message statistics
- `loadExistingData(messages)`: Bulk load messages

## Database Schema

```sql
CREATE TABLE slack_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id VARCHAR(255) NOT NULL,
  thread_id VARCHAR(255),
  author_id VARCHAR(255) NOT NULL,
  slack_message_date_ms BIGINT NOT NULL,
  message_text TEXT NOT NULL,
  embedding vector(1536),
  is_issue_resolved BOOLEAN DEFAULT false,
  created_at_ms BIGINT NOT NULL,
  updated_at_ms BIGINT NOT NULL,
  deleted_at_ms BIGINT
);
```

## Vector Search

The system supports vector similarity search using pgvector:

```typescript
// Generate embedding (from OpenAI, Cohere, etc.)
const embedding = await generateEmbedding("help with authentication");
const similarMessages = await knowledgeBase.findSimilarMessages(embedding);
```

## Error Handling

- **DIE HARD** if environment file fails to load
- **DIE HARD** if required environment variables missing
- Graceful handling of pgvector extension unavailability
- Proper connection error handling
- No emojis in error messages

## Development

### Project Structure Guidelines

- All project code goes in `src/` directory
- All scripts go in `scripts/` directory
- All intermediary files go in `tmp/`
- Run scripts from project root as `npx ts-node scripts/path/to/script.ts`

### Environment Management

- Use `.env-dev`, `.env-test`, `.env-live` pattern (NEVER `.env`)
- **DIE HARD** if environment file fails to load
- No emojis in logging messages

## Testing

```bash
# Run tests
npm test

# Run specific test
npm test -- --grep "database operations"
```

## Success Criteria

✅ **Local PostgreSQL** with pgvector working  
✅ **Vector similarity search** functional  
✅ **Full-text search** working  
✅ **CRUD operations** complete  
✅ **Environment management** robust  
✅ **Error handling** comprehensive  
✅ **No emojis** in logging  
✅ **Project root execution** working

## License

MIT
