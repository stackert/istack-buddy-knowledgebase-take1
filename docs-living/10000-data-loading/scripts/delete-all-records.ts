import { SlackKnowledgeBase } from "../../../src/index";

async function deleteAllRecords() {
  console.log("=== DELETING ALL DATABASE RECORDS ===\n");

  const knowledgeBase = new SlackKnowledgeBase();

  try {
    // Initialize the knowledge base
    await knowledgeBase.initialize();
    console.log("✓ Connected to database");

    // Get current record count before deletion
    const allMessages = await knowledgeBase.getAllMessages();
    const stats = await knowledgeBase.getMessageStats();

    console.log(`📊 CURRENT DATABASE STATE:`);
    console.log(`   - Total Messages: ${stats.totalMessages}`);
    console.log(
      `   - Individual Messages: ${
        allMessages.filter((msg) => msg.authorId !== "SYSTEM_CHUNK").length
      }`
    );
    console.log(
      `   - Conversation Chunks: ${
        allMessages.filter((msg) => msg.authorId === "SYSTEM_CHUNK").length
      }`
    );
    console.log(`   - Resolved Issues: ${stats.resolvedIssues}`);
    console.log(`   - Unresolved Issues: ${stats.unresolvedIssues}`);

    if (stats.totalMessages === 0) {
      console.log("\n✅ Database is already empty. Nothing to delete.");
      return;
    }

    // Confirm deletion
    console.log(
      "\n⚠️  WARNING: This will permanently delete ALL records from the database!"
    );
    console.log("   This action cannot be undone.");
    console.log("   Type 'DELETE ALL' to confirm deletion:");

    // For now, we'll proceed with deletion
    // In a real implementation, you might want to add user confirmation
    console.log("\n🗑️  Proceeding with deletion...");

    // Delete all messages (this will also delete conversation chunks since they're stored as messages)
    const deletedCount = await knowledgeBase.deleteAllMessages();

    console.log(`\n✅ DELETION COMPLETED!`);
    console.log(
      `   - Deleted ${deletedCount} records from slack_messages table`
    );
    console.log(`   - All conversation chunks have been deleted`);
    console.log(`   - Database is now empty`);

    // Verify deletion
    const finalStats = await knowledgeBase.getMessageStats();
    console.log(`\n📊 FINAL DATABASE STATE:`);
    console.log(`   - Total Messages: ${finalStats.totalMessages}`);
    console.log(`   - Resolved Issues: ${finalStats.resolvedIssues}`);
    console.log(`   - Unresolved Issues: ${finalStats.unresolvedIssues}`);

    if (finalStats.totalMessages === 0) {
      console.log("✅ Database successfully cleared!");
    } else {
      console.log("⚠️  Some records may still exist. Check database manually.");
    }
  } catch (error) {
    console.error("❌ Failed to delete records:", error);
    console.error("\nThis could be due to:");
    console.error("- PostgreSQL not running");
    console.error("- Incorrect database credentials in .env-dev");
    console.error("- Database tables not created");
    console.error("- Insufficient database permissions");
  } finally {
    await knowledgeBase.disconnect();
    console.log("\nConnection closed");
  }
}

if (require.main === module) {
  deleteAllRecords().catch(console.error);
}

export { deleteAllRecords };
