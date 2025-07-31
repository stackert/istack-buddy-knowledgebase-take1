import { SlackKnowledgeBase, SlackMessageInput } from "../../../src/index";

async function simpleDemo() {
  console.log("=== Slack Knowledge Base Demo ===\n");

  const kb = new SlackKnowledgeBase();

  try {
    // Initialize
    await kb.initialize();
    console.log("✓ Knowledge base initialized");

    // Add sample data
    const messages: SlackMessageInput[] = [
      {
        channelId: "help",
        authorId: "alice",
        slackMessageDateMs: Date.now(),
        messageText: "How do I reset my password?",
        isIssueResolved: false,
      },
      {
        channelId: "help",
        authorId: "bob",
        slackMessageDateMs: Date.now() + 1000,
        messageText: "The API is returning 500 errors",
        isIssueResolved: false,
      },
      {
        channelId: "general",
        authorId: "charlie",
        slackMessageDateMs: Date.now() + 2000,
        messageText: "Password reset worked, thanks!",
        isIssueResolved: true,
      },
    ];

    for (const msg of messages) {
      await kb.createMessage(msg);
    }
    console.log("✓ Sample data loaded");

    // Show stats
    const stats = await kb.getMessageStats();
    console.log(`\n📊 Statistics:`);
    console.log(`   Total messages: ${stats.totalMessages}`);
    console.log(`   Unresolved issues: ${stats.unresolvedIssues}`);
    console.log(`   Channels: ${stats.channels.join(", ")}`);

    // Search
    const searchResults = await kb.searchMessages("password");
    console.log(`\n🔍 Search for "password": ${searchResults.length} results`);
    searchResults.forEach((msg) => {
      console.log(`   - ${msg.authorId}: ${msg.messageText}`);
    });

    // Unresolved issues
    const issues = await kb.findUnresolvedIssues();
    console.log(`\n🚨 Unresolved issues: ${issues.length}`);
    issues.forEach((issue) => {
      console.log(`   - ${issue.authorId}: ${issue.messageText}`);
    });

    // Resolve an issue
    if (issues.length > 0) {
      await kb.markIssueAsResolved(issues[0].id);
      console.log("✓ Marked first issue as resolved");
    }

    console.log("\n✅ Demo completed successfully!");
  } catch (error) {
    console.error("❌ Demo failed:", error);
  } finally {
    await kb.disconnect();
  }
}

if (require.main === module) {
  simpleDemo().catch(console.error);
}

export { simpleDemo };
