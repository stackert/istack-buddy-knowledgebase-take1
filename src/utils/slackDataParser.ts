import { SlackMessageInput } from "../types/slack";

export interface SlackEvent {
  event: {
    user: string;
    type: string;
    ts: string;
    client_msg_id: string;
    text: string;
    team: string;
    thread_ts?: string;
    parent_user_id?: string;
    blocks?: any[];
    channel: string;
    event_ts: string;
  };
  event_id: string;
  event_time: number;
}

export interface ParsedSlackMessage {
  slackMessageId: string;
  channelId: string;
  threadId?: string;
  authorId: string;
  slackMessageDateMs: number;
  messageText: string;
  isThreadParent: boolean;
  originalEvent: SlackEvent;
}

export class SlackDataParser {
  /**
   * Parse a Slack event JSON file and extract message data
   */
  static parseSlackEvent(eventData: any): ParsedSlackMessage | null {
    try {
      const event = eventData.event;

      // Only process message events
      if (event.type !== "app_mention" && event.type !== "message") {
        return null;
      }

      // Extract basic message data
      const slackMessageId = event.client_msg_id || event.ts;
      const channelId = event.channel;
      const slackMessageDateMs = Math.floor(parseFloat(event.ts) * 1000);

      // Handle thread relationships
      const threadId = event.thread_ts || event.ts;
      const isThreadParent = !event.thread_ts; // If no thread_ts, it's a parent message

      // Extract and clean message text, and determine the actual author
      const { cleanedText, actualAuthorId } =
        this.extractAndCleanTextWithAuthor(event);

      return {
        slackMessageId,
        channelId,
        threadId: isThreadParent ? undefined : threadId,
        authorId: actualAuthorId,
        slackMessageDateMs,
        messageText: cleanedText,
        isThreadParent,
        originalEvent: eventData,
      };
    } catch (error) {
      console.error("Failed to parse Slack event:", error);
      return null;
    }
  }

  /**
   * Extract text from Slack event, handling rich text blocks, and determine actual author
   */
  private static extractAndCleanTextWithAuthor(event: any): {
    cleanedText: string;
    actualAuthorId: string;
  } {
    let text = event.text || "";

    // If we have blocks, extract text from rich text blocks
    if (event.blocks && Array.isArray(event.blocks)) {
      text = this.extractTextFromBlocks(event.blocks);
    }

    // Extract user mentions and determine actual author
    const { cleanedText, actualAuthorId } = this.extractUserMentionsAndAuthor(
      text,
      event.user
    );

    // Clean the text (remove emojis, etc.)
    const finalCleanedText = this.cleanMessageText(cleanedText);

    return {
      cleanedText: finalCleanedText,
      actualAuthorId,
    };
  }

  /**
   * Extract user mentions from text and determine the actual author
   */
  private static extractUserMentionsAndAuthor(
    text: string,
    originalAuthorId: string
  ): { cleanedText: string; actualAuthorId: string } {
    // Look for user mentions in the format <@USER_ID>
    const userMentionRegex = /<@([A-Z0-9]+)>/g;
    const mentions: string[] = [];
    let cleanedText = text;

    // Extract all user mentions
    let match;
    while ((match = userMentionRegex.exec(text)) !== null) {
      mentions.push(match[1]);
    }

    // Remove user mentions from text
    cleanedText = cleanedText.replace(/<@[A-Z0-9]+>/g, "");

    // Determine the actual author
    // If there are mentions, use the first one as the actual author
    // Otherwise, use the original author
    const actualAuthorId = mentions.length > 0 ? mentions[0] : originalAuthorId;

    return {
      cleanedText: cleanedText.trim(),
      actualAuthorId,
    };
  }

  /**
   * Extract text from Slack event, handling rich text blocks
   */
  private static extractAndCleanText(event: any): string {
    let text = event.text || "";

    // If we have blocks, extract text from rich text blocks
    if (event.blocks && Array.isArray(event.blocks)) {
      text = this.extractTextFromBlocks(event.blocks);
    }

    // Clean the text
    return this.cleanMessageText(text);
  }

  /**
   * Extract text from Slack rich text blocks
   */
  private static extractTextFromBlocks(blocks: any[]): string {
    let text = "";

    for (const block of blocks) {
      if (block.type === "rich_text" && block.elements) {
        for (const element of block.elements) {
          if (element.type === "rich_text_section" && element.elements) {
            for (const textElement of element.elements) {
              if (textElement.type === "text") {
                text += textElement.text || "";
              } else if (textElement.type === "user") {
                text += `<@${textElement.user_id}>`;
              }
            }
          }
        }
      }
    }

    return text || "";
  }

  /**
   * Clean message text by removing emojis and normalizing
   */
  private static cleanMessageText(text: string): string {
    if (!text) return "";

    // Remove emojis (Unicode emoji characters)
    let cleaned = text.replace(
      /[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu,
      ""
    );

    // Remove common emoji patterns
    cleaned = cleaned.replace(/:[a-zA-Z0-9_+-]+:/g, ""); // :emoji_name:
    cleaned = cleaned.replace(/<:[a-zA-Z0-9_+-]+:[a-zA-Z0-9]+>/g, ""); // <:emoji_name:emoji_id>

    // Clean up extra whitespace
    cleaned = cleaned.replace(/\s+/g, " ").trim();

    return cleaned;
  }

  /**
   * Convert parsed Slack message to our database format
   */
  static toSlackMessageInput(parsed: ParsedSlackMessage): SlackMessageInput {
    return {
      channelId: parsed.channelId,
      threadId: parsed.threadId,
      authorId: parsed.authorId,
      slackMessageDateMs: parsed.slackMessageDateMs,
      messageText: parsed.messageText,
      isIssueResolved: false, // Default to unresolved
    };
  }

  /**
   * Group messages by thread to create conversation chunks
   */
  static groupMessagesByThread(
    messages: ParsedSlackMessage[]
  ): Map<string, ParsedSlackMessage[]> {
    const threadGroups = new Map<string, ParsedSlackMessage[]>();

    for (const message of messages) {
      const threadKey = message.threadId || message.slackMessageId;

      if (!threadGroups.has(threadKey)) {
        threadGroups.set(threadKey, []);
      }

      threadGroups.get(threadKey)!.push(message);
    }

    // Sort messages within each thread by timestamp
    for (const [threadKey, threadMessages] of threadGroups) {
      threadMessages.sort(
        (a, b) => a.slackMessageDateMs - b.slackMessageDateMs
      );
    }

    return threadGroups;
  }

  /**
   * Create conversation chunks from a thread of messages
   */
  static createConversationChunks(
    threadMessages: ParsedSlackMessage[],
    chunkSize: number = 3,
    overlap: number = 1
  ): Array<{ messages: ParsedSlackMessage[]; chunkText: string }> {
    const chunks: Array<{ messages: ParsedSlackMessage[]; chunkText: string }> =
      [];

    for (let i = 0; i < threadMessages.length; i += chunkSize - overlap) {
      const chunkMessages = threadMessages.slice(i, i + chunkSize);

      if (chunkMessages.length === 0) break;

      // Create chunk text by combining messages
      const chunkText = chunkMessages
        .map((msg) => `${msg.authorId}: ${msg.messageText}`)
        .join("\n");

      chunks.push({
        messages: chunkMessages,
        chunkText,
      });

      // If this is the last chunk, break
      if (i + chunkSize >= threadMessages.length) break;
    }

    return chunks;
  }
}
