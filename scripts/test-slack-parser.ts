import * as fs from "fs";
import * as path from "path";
import {
  SlackDataParser,
  ParsedSlackMessage,
} from "../src/utils/slackDataParser";

async function testSlackParser() {
  console.log("Testing Slack data parser with sample data...\n");

  // Read all JSON files from the artifacts directory
  const artifactsDir = path.resolve(
    __dirname,
    "../docs-living/10000-data-loading/artifacts/slack-conversation"
  );
  const files = fs
    .readdirSync(artifactsDir)
    .filter((file) => file.endsWith(".json"));

  console.log(`Found ${files.length} Slack log files`);

  const allMessages: ParsedSlackMessage[] = [];

  // Parse all files and collect messages
  for (const file of files) {
    const filePath = path.join(artifactsDir, file);
    console.log(`\n--- Processing ${file} ---`);

    try {
      const fileContent = fs.readFileSync(filePath, "utf8");
      const eventData = JSON.parse(fileContent);

      const parsedMessage = SlackDataParser.parseSlackEvent(eventData);

      if (parsedMessage) {
        allMessages.push(parsedMessage);
        console.log(`✓ Parsed message:`);
        console.log(`  - Channel: ${parsedMessage.channelId}`);
        console.log(`  - Author: ${parsedMessage.authorId}`);
        console.log(`  - Thread: ${parsedMessage.threadId || "N/A"}`);
        console.log(`  - Text: "${parsedMessage.messageText}"`);
        console.log(`  - Is Parent: ${parsedMessage.isThreadParent}`);
      } else {
        console.log(`✗ No valid message found in ${file}`);
      }
    } catch (error) {
      console.error(`Failed to process ${file}:`, error);
    }
  }

  console.log(`\n=== PARSING SUMMARY ===`);
  console.log(`Total messages parsed: ${allMessages.length}`);

  if (allMessages.length > 0) {
    // Group messages by thread
    const threadGroups = SlackDataParser.groupMessagesByThread(allMessages);
    console.log(`Conversation threads: ${threadGroups.size}`);

    // Show thread details
    for (const [threadKey, threadMessages] of threadGroups) {
      console.log(`\nThread: ${threadKey}`);
      console.log(`  Messages: ${threadMessages.length}`);

      // Create chunks
      const chunks = SlackDataParser.createConversationChunks(
        threadMessages,
        3,
        1
      );
      console.log(`  Chunks: ${chunks.length}`);

      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        console.log(`    Chunk ${i + 1}: ${chunk.messages.length} messages`);
        console.log(`    Text: "${chunk.chunkText.substring(0, 100)}..."`);
      }
    }
  }

  console.log(`\n✅ Parser test completed successfully!`);
}

if (require.main === module) {
  testSlackParser().catch(console.error);
}

export { testSlackParser };
