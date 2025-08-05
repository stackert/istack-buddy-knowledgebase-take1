import { SlackKnowledgeBase } from "../../../src/index";

async function showAllRecords() {
  console.log("=== SHOWING ALL DATABASE RECORDS ===\n");

  const knowledgeBase = new SlackKnowledgeBase();

  try {
    // Initialize the knowledge base
    await knowledgeBase.initialize();
    console.log("Connected to database");

    // Get all messages
    const allMessages = await knowledgeBase.getAllMessages();

    console.log(`\nSLACK MESSAGES TABLE (${allMessages.length} records)
${"=".repeat(80)}`);

    if (allMessages.length === 0) {
      console.log("No messages found in database");
    } else {
      allMessages.forEach((message, index) => {
        const deletedInfo = message.deletedAtMs
          ? `\n    Deleted: ${new Date(message.deletedAtMs).toISOString()}`
          : "";
        const embeddingInfo = message.embedding
          ? `\n    Embedding: [${message.embedding.length} dimensions]`
          : "";

        console.log(`\n[${index + 1}] Message ID: ${message.id}
    Channel: ${message.channelId}
    Thread: ${message.threadId || "N/A"}
    Author: ${message.authorId}
    Date: ${new Date(message.slackMessageDateMs).toISOString()}
    Text: "${message.messageText}"
    Issue Resolved: ${message.isIssueResolved}
    Created: ${new Date(message.createdAtMs).toISOString()}
    Updated: ${new Date(
      message.updatedAtMs
    ).toISOString()}${deletedInfo}${embeddingInfo}`);
      });
    }

    // Get statistics
    const stats = await knowledgeBase.getMessageStats();

    console.log(`\nDATABASE STATISTICS
${"=".repeat(80)}
Total Messages: ${stats.totalMessages}
Resolved Issues: ${stats.resolvedIssues}
Unresolved Issues: ${stats.unresolvedIssues}
Deleted Messages: ${stats.deletedMessages}
Channels: ${stats.channels.join(", ")}`);

    // Show conversation chunks (stored as special messages)
    const chunkMessages = allMessages.filter(
      (msg) =>
        msg.authorId === "SYSTEM_CHUNK" ||
        msg.messageText.startsWith("[CONVERSATION CHUNK]")
    );

    if (chunkMessages.length > 0) {
      console.log(`\nCONVERSATION CHUNKS (${chunkMessages.length} records)
${"=".repeat(80)}`);

      chunkMessages.forEach((chunk, index) => {
        console.log(`\n[${index + 1}] Chunk ID: ${chunk.id}
    Channel: ${chunk.channelId}
    Thread: ${chunk.threadId || "N/A"}
    Date: ${new Date(chunk.slackMessageDateMs).toISOString()}
    Text: "${chunk.messageText}"
    Created: ${new Date(chunk.createdAtMs).toISOString()}`);
      });
    } else {
      console.log(`\nCONVERSATION CHUNKS: No chunks found`);
    }

    console.log(`\nRecord display completed!`);
  } catch (error) {
    console.error("Failed to show records:", error);
    console.error("\nThis could be due to:");
    console.error("- PostgreSQL not running");
    console.error("- Incorrect database credentials in .env-dev");
    console.error("- Database tables not created");
  } finally {
    await knowledgeBase.disconnect();
    console.log("\nConnection closed");
  }
}

if (require.main === module) {
  showAllRecords().catch(console.error);
}

export { showAllRecords };
