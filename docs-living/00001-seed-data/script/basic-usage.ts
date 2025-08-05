import { SlackKnowledgeBase, SlackMessageInput } from "../../../src/index";

async function basicUsageExample() {
  const knowledgeBase = new SlackKnowledgeBase();

  try {
    // Initialize the knowledge base
    console.log("Initializing knowledge base...");
    await knowledgeBase.initialize();

    // Create some sample messages
    const sampleMessages: SlackMessageInput[] = [
      {
        channelId: "general",
        authorId: "user1",
        slackMessageDateMs: Date.now(),
        messageText: "How do I set up authentication in our app?",
        isIssueResolved: false,
      },
      {
        channelId: "general",
        authorId: "user2",
        slackMessageDateMs: Date.now() + 1000,
        messageText: "I need help with the database connection",
        isIssueResolved: false,
      },
      {
        channelId: "support",
        authorId: "user3",
        slackMessageDateMs: Date.now() + 2000,
        messageText: "The login page is not working properly",
        isIssueResolved: false,
      },
      {
        channelId: "general",
        authorId: "user1",
        slackMessageDateMs: Date.now() + 3000,
        messageText: "Authentication is now working! Thanks for the help.",
        isIssueResolved: true,
      },
    ];

    // Load sample data
    console.log("Loading sample messages...");
    await knowledgeBase.loadExistingData(sampleMessages);

    // Get statistics
    console.log("\n--- Message Statistics ---");
    const stats = await knowledgeBase.getMessageStats();
    console.log(`Total messages: ${stats.totalMessages}`);
    console.log(`Resolved issues: ${stats.resolvedIssues}`);
    console.log(`Unresolved issues: ${stats.unresolvedIssues}`);
    console.log(`Channels: ${stats.channels.join(", ")}`);

    // Search for messages
    console.log("\n--- Text Search Results ---");
    const searchResults = await knowledgeBase.searchMessages("authentication");
    console.log(
      `Found ${searchResults.length} messages containing 'authentication':`
    );
    searchResults.forEach((msg) => {
      console.log(`- [${msg.channelId}] ${msg.authorId}: ${msg.messageText}`);
    });

    // Find unresolved issues
    console.log("\n--- Unresolved Issues ---");
    const unresolvedIssues = await knowledgeBase.findUnresolvedIssues();
    console.log(`Found ${unresolvedIssues.length} unresolved issues:`);
    unresolvedIssues.forEach((issue) => {
      console.log(
        `- [${issue.channelId}] ${issue.authorId}: ${issue.messageText}`
      );
    });

    // Find messages by channel
    console.log("\n--- Messages in General Channel ---");
    const generalMessages = await knowledgeBase.findMessagesByChannel(
      "general"
    );
    console.log(`Found ${generalMessages.length} messages in general channel:`);
    generalMessages.forEach((msg) => {
      console.log(`- ${msg.authorId}: ${msg.messageText}`);
    });

    // Mark an issue as resolved
    if (unresolvedIssues.length > 0) {
      console.log("\n--- Marking Issue as Resolved ---");
      const firstIssue = unresolvedIssues[0];
      const success = await knowledgeBase.markIssueAsResolved(firstIssue.id);
      if (success) {
        console.log(`Marked issue "${firstIssue.messageText}" as resolved`);
      }
    }

    // Update a message
    console.log("\n--- Updating Message ---");
    if (generalMessages.length > 0) {
      const firstMessage = generalMessages[0];
      const success = await knowledgeBase.updateMessage(firstMessage.id, {
        messageText: firstMessage.messageText + " (updated)",
      });
      if (success) {
        console.log("Message updated successfully");
      }
    }

    // Get updated statistics
    console.log("\n--- Updated Statistics ---");
    const updatedStats = await knowledgeBase.getMessageStats();
    console.log(`Total messages: ${updatedStats.totalMessages}`);
    console.log(`Resolved issues: ${updatedStats.resolvedIssues}`);
    console.log(`Unresolved issues: ${updatedStats.unresolvedIssues}`);
  } catch (error) {
    console.error("Error in basic usage example:", error);
  } finally {
    // Clean up
    await knowledgeBase.disconnect();
    console.log("\nKnowledge base disconnected");
  }
}

// Run the example if this file is executed directly
if (require.main === module) {
  basicUsageExample().catch(console.error);
}

export { basicUsageExample };
