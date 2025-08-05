import { PostgresConnection } from "./database/postgresConnection";
import { SlackMessageRepository } from "./repositories/slackMessageRepository";
import {
  SlackMessageInput,
  SlackMessageWithId,
  MessageStats,
  SearchResult,
} from "./types/slack";

export class SlackKnowledgeBase {
  private connection: PostgresConnection;
  private repository: SlackMessageRepository | null = null;

  constructor() {
    this.connection = new PostgresConnection();
  }

  async initialize(): Promise<void> {
    await this.connection.connect();
    this.repository = new SlackMessageRepository(this.connection.getClient());
    console.log("Slack Knowledge Base initialized");
  }

  async disconnect(): Promise<void> {
    await this.connection.disconnect();
  }

  // Message CRUD operations
  async createMessage(message: SlackMessageInput): Promise<SlackMessageWithId> {
    if (!this.repository) {
      throw new Error(
        "Knowledge base not initialized. Call initialize() first."
      );
    }
    return await this.repository.createMessage(message);
  }

  async findMessageById(id: string): Promise<SlackMessageWithId | null> {
    if (!this.repository) {
      throw new Error(
        "Knowledge base not initialized. Call initialize() first."
      );
    }
    return await this.repository.findById(id);
  }

  async findMessagesByChannel(
    channelId: string
  ): Promise<SlackMessageWithId[]> {
    if (!this.repository) {
      throw new Error(
        "Knowledge base not initialized. Call initialize() first."
      );
    }
    return await this.repository.findByChannelId(channelId);
  }

  async findMessagesByThread(threadId: string): Promise<SlackMessageWithId[]> {
    if (!this.repository) {
      throw new Error(
        "Knowledge base not initialized. Call initialize() first."
      );
    }
    return await this.repository.findByThreadId(threadId);
  }

  async updateMessage(
    id: string,
    updates: Partial<SlackMessageInput>
  ): Promise<boolean> {
    if (!this.repository) {
      throw new Error(
        "Knowledge base not initialized. Call initialize() first."
      );
    }
    return await this.repository.updateMessage(id, updates);
  }

  async markIssueAsResolved(id: string): Promise<boolean> {
    if (!this.repository) {
      throw new Error(
        "Knowledge base not initialized. Call initialize() first."
      );
    }
    return await this.repository.markAsResolved(id);
  }

  async deleteMessage(id: string): Promise<boolean> {
    if (!this.repository) {
      throw new Error(
        "Knowledge base not initialized. Call initialize() first."
      );
    }
    return await this.repository.softDelete(id);
  }

  // Search operations
  async searchMessages(searchText: string): Promise<SlackMessageWithId[]> {
    if (!this.repository) {
      throw new Error(
        "Knowledge base not initialized. Call initialize() first."
      );
    }
    return await this.repository.searchByText(searchText);
  }

  async findSimilarMessages(embedding: number[]): Promise<SearchResult[]> {
    if (!this.repository) {
      throw new Error(
        "Knowledge base not initialized. Call initialize() first."
      );
    }
    return await this.repository.findSimilarMessages(embedding);
  }

  async findUnresolvedIssues(): Promise<SlackMessageWithId[]> {
    if (!this.repository) {
      throw new Error(
        "Knowledge base not initialized. Call initialize() first."
      );
    }
    return await this.repository.findUnresolvedIssues();
  }

  // Statistics
  async getMessageStats(): Promise<MessageStats> {
    if (!this.repository) {
      throw new Error(
        "Knowledge base not initialized. Call initialize() first."
      );
    }
    return await this.repository.getMessageStats();
  }

  async getAllMessages(): Promise<SlackMessageWithId[]> {
    if (!this.repository) {
      throw new Error(
        "Knowledge base not initialized. Call initialize() first."
      );
    }
    return await this.repository.getAllMessages();
  }

  async deleteAllMessages(): Promise<number> {
    if (!this.repository) {
      throw new Error(
        "Knowledge base not initialized. Call initialize() first."
      );
    }
    return await this.repository.deleteAllMessages();
  }

  // Bulk operations
  async loadExistingData(messages: SlackMessageInput[]): Promise<void> {
    if (!this.repository) {
      throw new Error(
        "Knowledge base not initialized. Call initialize() first."
      );
    }

    console.log(`Loading ${messages.length} messages into knowledge base...`);

    for (const message of messages) {
      await this.repository.createMessage(message);
    }

    console.log("Data loading completed");
  }
}

// Export types
export type {
  SlackMessageInput,
  SlackMessageWithId,
  MessageStats,
  SearchResult,
};
