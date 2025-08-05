import * as fs from "fs";
import * as path from "path";
import { SlackKnowledgeBase } from "../src/index";
import {
  SlackDataParser,
  ParsedSlackMessage,
} from "../src/utils/slackDataParser";

async function loadSlackData() {
  console.log("Loading Slack data from artifacts...");

  const knowledgeBase = new SlackKnowledgeBase();

  try {
    // Initialize the knowledge base
    await knowledgeBase.initialize();
    console.log("✓ Knowledge base initialized");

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
    const processedFiles = new Set<string>();

    // Parse all files and collect messages
    for (const file of files) {
      const filePath = path.join(artifactsDir, file);
      console.log(`Processing ${file}...`);

      try {
        const fileContent = fs.readFileSync(filePath, "utf8");
        const eventData = JSON.parse(fileContent);

        const parsedMessage = SlackDataParser.parseSlackEvent(eventData);

        if (parsedMessage) {
          allMessages.push(parsedMessage);
          processedFiles.add(file);
        }
      } catch (error) {
        console.error(`Failed to process ${file}:`, error);
      }
    }

    console.log(
      `✓ Parsed ${allMessages.length} messages from ${processedFiles.size} files`
    );

    // Group messages by thread to avoid duplication
    const threadGroups = SlackDataParser.groupMessagesByThread(allMessages);
    console.log(`✓ Grouped into ${threadGroups.size} conversation threads`);

    let totalMessagesStored = 0;
    let totalChunksCreated = 0;

    // Process each thread
    for (const [threadKey, threadMessages] of threadGroups) {
      console.log(
        `\nProcessing thread ${threadKey} with ${threadMessages.length} messages`
      );

      // Store individual messages
      for (const message of threadMessages) {
        const messageInput = SlackDataParser.toSlackMessageInput(message);
        await knowledgeBase.createMessage(messageInput);
        totalMessagesStored++;
      }

      // Create and store conversation chunks
      const chunks = SlackDataParser.createConversationChunks(
        threadMessages,
        3,
        1
      );

      for (const chunk of chunks) {
        // Store chunk in conversation_chunks table
        await storeConversationChunk(knowledgeBase, threadKey, chunk);
        totalChunksCreated++;
      }
    }

    console.log(`\n✅ Data loading completed!`);
    console.log(`   - ${totalMessagesStored} individual messages stored`);
    console.log(`   - ${totalChunksCreated} conversation chunks created`);
    console.log(`   - ${threadGroups.size} conversation threads processed`);

    // Show statistics
    const stats = await knowledgeBase.getMessageStats();
    console.log(`\n📊 Final Statistics:`);
    console.log(`   - Total messages: ${stats.totalMessages}`);
    console.log(`   - Channels: ${stats.channels.join(", ")}`);
  } catch (error) {
    console.error("❌ Failed to load Slack data:", error);
  } finally {
    await knowledgeBase.disconnect();
    console.log("Connection closed");
  }
}

async function storeConversationChunk(
  knowledgeBase: SlackKnowledgeBase,
  threadKey: string,
  chunk: { messages: ParsedSlackMessage[]; chunkText: string }
) {
  // For now, we'll store chunks as special messages
  // In the future, we'll create a separate conversation_chunks table
  const chunkMessage = {
    channelId: chunk.messages[0].channelId,
    threadId: threadKey,
    authorId: "SYSTEM_CHUNK",
    slackMessageDateMs: chunk.messages[0].slackMessageDateMs,
    messageText: `[CONVERSATION CHUNK]\n${chunk.chunkText}`,
    isIssueResolved: false,
  };

  await knowledgeBase.createMessage(chunkMessage);
}

if (require.main === module) {
  loadSlackData().catch(console.error);
}

export { loadSlackData };
