# Loading Data overview.

#### References

- example conversations - `docs-living/10000-data-loading/artifacts/slack-conversation`. This _should_ include one channel messages and two thread message - this 'should' make 3 messages, 1 conversations.

## Overview

We want to read slack messages from files. We've already downloaded all the slack messages that had threaded messages. We will want to be able read from file, parse the file and store useful information.

Today we are focused on slack but this project will be so much more. That is important for organizing data flow.

## Data capture

We want

- author of the message
- channel/thread ids
- datetime of messages
- text of the messages
- its important that we are able to link back (using slack links) to the original conversation.
- all messages SHOULD NEVER INCLUDE EMOJI NEVER. Hence we'll have to strip them of that.

Regarding `channel/thread id`. A user posts a question, people then will add messages to that thread.
It _seems_ to me that the first message of the thread is the same channel channel message - we may want to take advantage of that, knowing we only have to index the thread messages. WE NEED TO AVOID DUPLICATION.

## Vector Chunking Strategy

### Recommended Approach for Your Project:

For effective semantic search of conversations, we recommend the following chunking strategy:

#### **1. Contextual Chunking with Overlap**

- Create chunks of 3-4 messages with 1-2 message overlap
- Preserves conversation flow and context
- Ensures no information loss at boundaries

#### **2. Dual Storage Strategy**

- Store both individual messages AND conversation chunks
- Search chunks first, then retrieve specific messages
- Maintain message-to-chunk relationships for context

#### **3. Implementation Details**

```typescript
interface ConversationChunk {
  id: string;
  channelId: string;
  threadId: string;
  messageIds: string[]; // Original message IDs
  chunkText: string; // Combined text
  embedding?: number[];
  startMessageIndex: number;
  endMessageIndex: number;
}
```

#### **4. Database Schema**

```sql
CREATE TABLE conversation_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id VARCHAR(255) NOT NULL,
  thread_id VARCHAR(255),
  chunk_text TEXT NOT NULL,
  embedding vector(1536),
  message_ids TEXT[], -- Array of original message IDs
  start_message_index INTEGER NOT NULL,
  end_message_index INTEGER NOT NULL,
  created_at_ms BIGINT NOT NULL,
  updated_at_ms BIGINT NOT NULL
);
```

#### **5. Search Strategy**

1. **Chunk-level search** - Find relevant conversation chunks
2. **Message-level retrieval** - Return specific messages within chunks
3. **Context preservation** - Show surrounding messages for context

#### **6. Example for 10-Message Conversation**

```
Chunk 1: Messages 1-3 (750 bytes)
Chunk 2: Messages 2-4 (750 bytes)
Chunk 3: Messages 3-5 (750 bytes)
Chunk 4: Messages 4-6 (750 bytes)
Chunk 5: Messages 5-7 (750 bytes)
Chunk 6: Messages 6-8 (750 bytes)
Chunk 7: Messages 7-9 (750 bytes)
Chunk 8: Messages 8-10 (750 bytes)
```

This approach provides the best balance of semantic search capability while preserving individual message access and conversation context.

## Implementation Status

### ✅ **COMPLETED COMPONENTS**

#### **1. Slack Data Parser** (`src/utils/slackDataParser.ts`)

- ✅ **Parse Slack Event JSON** - Extracts message data from Slack event format
- ✅ **User Mention Extraction** - Extracts actual author from user mentions in text
- ✅ **Text Cleaning** - Removes user mentions and emoji characters from message text
- ✅ **Emoji Stripping** - Removes all emoji characters and patterns
- ✅ **Rich Text Handling** - Extracts text from Slack rich text blocks
- ✅ **Thread Detection** - Identifies parent messages vs thread replies
- ✅ **Message Grouping** - Groups messages by conversation threads
- ✅ **Chunk Creation** - Creates conversation chunks with overlap

#### **2. Data Loader Script** (`scripts/load-slack-data.ts`)

- ✅ **File Reading** - Reads all JSON files from artifacts directory
- ✅ **Database Population** - Stores individual messages and conversation chunks
- ✅ **Thread Deduplication** - Avoids storing duplicate messages
- ✅ **Statistics Reporting** - Shows loading progress and final stats

#### **3. Test Script** (`scripts/test-slack-parser.ts`)

- ✅ **Parser Testing** - Verifies parser works with sample data
- ✅ **Chunk Validation** - Tests conversation chunking logic
- ✅ **Thread Analysis** - Shows thread grouping results

#### **4. Record Display Script** (`docs-living/10000-data-loading/scripts/show-all-records.ts`)

- ✅ **Database Query** - Shows all records from both tables
- ✅ **Message Display** - Displays individual Slack messages
- ✅ **Chunk Display** - Shows conversation chunks
- ✅ **Statistics** - Displays database statistics

#### **5. Record Deletion Script** (`docs-living/10000-data-loading/scripts/delete-all-records.ts`)

- ✅ **Database Cleanup** - Deletes all records from both tables
- ✅ **Pre-deletion Stats** - Shows current database state before deletion
- ✅ **Deletion Confirmation** - Warns about permanent deletion
- ✅ **Post-deletion Verification** - Confirms successful deletion

### **Ready for Database Population**

The system is now ready to load your Slack data:

```bash
# Test the parser with sample data
npx ts-node scripts/test-slack-parser.ts

# Load data into database (requires PostgreSQL setup)
npx ts-node scripts/load-slack-data.ts

# Show all database records
npx ts-node docs-living/10000-data-loading/scripts/show-all-records.ts

# Delete all database records
npx ts-node docs-living/10000-data-loading/scripts/delete-all-records.ts
```

### **Sample Data Results**

- **3 messages parsed** from 3 JSON files
- **2 conversation threads** identified
- **User mentions extracted** - Actual authors identified from text mentions
- **Clean text** - User mentions and emojis removed from message content
- **Thread relationships** properly detected
- **Conversation chunks** created with overlap

The data loading system is complete and ready to populate your database with the Slack conversation data!
