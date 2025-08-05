import { SlackKnowledgeBase } from "../src/index";
import { EmbeddingsFaker } from "./EmbeddingsFaker";

async function exampleUsage() {
  console.log("=== EMBEDDINGS FAKER WITH KNOWLEDGE BASE EXAMPLE ===\n");

  const knowledgeBase = new SlackKnowledgeBase();
  const embeddingsFaker = new EmbeddingsFaker();

  try {
    // Initialize the knowledge base
    await knowledgeBase.initialize();
    console.log("Connected to database");

    // Example 1: Create messages with embeddings
    console.log("1. Creating messages with fake embeddings:");

    const messages = [
      {
        channelId: "general",
        authorId: "user1",
        slackMessageDateMs: Date.now(),
        messageText: "How do I set up authentication?",
        isIssueResolved: false,
      },
      {
        channelId: "general",
        authorId: "user2",
        slackMessageDateMs: Date.now(),
        messageText: "Authentication setup guide for new users",
        isIssueResolved: false,
      },
      {
        channelId: "support",
        authorId: "user3",
        slackMessageDateMs: Date.now(),
        messageText: "What's the weather like today?",
        isIssueResolved: true,
      },
    ];

    const createdMessages = [];
    for (const message of messages) {
      // Generate embedding for the message text
      const embedding = embeddingsFaker.generateEmbedding(message.messageText);

      // Create the message with embedding
      const createdMessage = await knowledgeBase.createMessage({
        ...message,
        embedding: embedding,
      });

      createdMessages.push(createdMessage);
      console.log(
        `Created message: "${message.messageText}" with embedding [${embedding.length} dimensions]`
      );
    }

    console.log();

    // Example 2: Search using vector similarity
    console.log("2. Searching with vector similarity:");

    const searchQuery = "authentication setup";
    const searchEmbedding = embeddingsFaker.generateEmbedding(searchQuery);

    console.log(`Search query: "${searchQuery}"`);
    console.log(`Generated embedding: [${searchEmbedding.length} dimensions]`);

    const similarMessages = await knowledgeBase.findSimilarMessages(
      searchEmbedding
    );

    console.log(`Found ${similarMessages.length} similar messages:`);
    similarMessages.forEach((msg, index) => {
      console.log(
        `${index + 1}. "${msg.messageText}" (Channel: ${msg.channelId})`
      );
    });

    console.log();

    // Example 3: Batch embedding generation for existing messages
    console.log("3. Adding embeddings to existing messages:");

    const allMessages = await knowledgeBase.getAllMessages();
    const messagesWithoutEmbeddings = allMessages.filter(
      (msg) => !msg.embedding
    );

    console.log(
      `Found ${messagesWithoutEmbeddings.length} messages without embeddings`
    );

    for (const message of messagesWithoutEmbeddings) {
      const embedding = embeddingsFaker.generateEmbedding(message.messageText);

      await knowledgeBase.updateMessage(message.id, {
        embedding: embedding,
      });

      console.log(`Added embedding to message: "${message.messageText}"`);
    }

    console.log();

    // Example 4: Show final statistics
    console.log("4. Final database statistics:");
    const stats = await knowledgeBase.getMessageStats();

    console.log(`Total Messages: ${stats.totalMessages}`);
    console.log(
      `Messages with Embeddings: ${
        allMessages.filter((m) => m.embedding).length
      }`
    );
    console.log(`Resolved Issues: ${stats.resolvedIssues}`);
    console.log(`Unresolved Issues: ${stats.unresolvedIssues}`);

    console.log("\n=== EXAMPLE COMPLETE ===");
  } catch (error) {
    console.error("Error in example:", error);
  } finally {
    await knowledgeBase.disconnect();
    console.log("Connection closed");
  }
}

// Run the example if this file is executed directly
if (require.main === module) {
  exampleUsage().catch(console.error);
}

export { exampleUsage };
