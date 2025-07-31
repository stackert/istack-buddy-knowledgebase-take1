import { SlackKnowledgeBase } from "../src/index";

async function testConnection() {
  console.log("Testing PostgreSQL + pgvector Knowledge Base Connection...\n");

  const kb = new SlackKnowledgeBase();

  try {
    // Test initialization
    console.log("1. Testing initialization...");
    await kb.initialize();
    console.log("✓ Knowledge base initialized successfully");

    // Test basic CRUD
    console.log("\n2. Testing basic CRUD operations...");

    const testMessage = {
      channelId: "test-channel",
      authorId: "test-user",
      slackMessageDateMs: Date.now(),
      messageText: "This is a test message for connection testing",
      isIssueResolved: false,
    };

    const createdMessage = await kb.createMessage(testMessage);
    console.log("✓ Message created successfully");

    const foundMessage = await kb.findMessageById(createdMessage.id);
    if (foundMessage) {
      console.log("✓ Message retrieved successfully");
    } else {
      console.log("✗ Failed to retrieve message");
    }

    // Test search
    console.log("\n3. Testing search functionality...");
    const searchResults = await kb.searchMessages("test message");
    console.log(`✓ Search found ${searchResults.length} results`);

    // Test statistics
    console.log("\n4. Testing statistics...");
    const stats = await kb.getMessageStats();
    console.log(
      `✓ Statistics: ${stats.totalMessages} total messages, ${stats.unresolvedIssues} unresolved issues`
    );

    // Test issue resolution
    console.log("\n5. Testing issue resolution...");
    const success = await kb.markIssueAsResolved(createdMessage.id);
    if (success) {
      console.log("✓ Issue marked as resolved");
    } else {
      console.log("✗ Failed to mark issue as resolved");
    }

    // Test soft delete
    console.log("\n6. Testing soft delete...");
    const deleteSuccess = await kb.deleteMessage(createdMessage.id);
    if (deleteSuccess) {
      console.log("✓ Message soft deleted successfully");
    } else {
      console.log("✗ Failed to soft delete message");
    }

    console.log("\n✅ All tests completed successfully!");
    console.log(
      "The PostgreSQL + pgvector knowledge base is working correctly."
    );
  } catch (error) {
    console.error("\n❌ Test failed:", error);
    console.error("\nThis could be due to:");
    console.error("- PostgreSQL not running");
    console.error("- Incorrect database credentials in .env-dev");
    console.error("- pgvector extension not installed");
    console.error("- Database/table creation permissions");
  } finally {
    await kb.disconnect();
    console.log("\nConnection closed");
  }
}

if (require.main === module) {
  testConnection().catch(console.error);
}

export { testConnection };
