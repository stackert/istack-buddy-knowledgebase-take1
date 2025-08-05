import { Client } from "pg";
import { v4 as uuidv4 } from "uuid";
import {
  SlackMessageInput,
  SlackMessageWithId,
  MessageStats,
  SearchResult,
} from "../types/slack";

export class SlackMessageRepository {
  private client: Client;

  constructor(client: Client) {
    this.client = client;
  }

  async createMessage(message: SlackMessageInput): Promise<SlackMessageWithId> {
    const now = Date.now();
    const id = uuidv4();

    const query = `
      INSERT INTO slack_messages (
        id, channel_id, thread_id, author_id, slack_message_date_ms,
        message_text, embedding, is_issue_resolved, created_at_ms, updated_at_ms
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;

    const values = [
      id,
      message.channelId,
      message.threadId || null,
      message.authorId,
      message.slackMessageDateMs,
      message.messageText,
      message.embedding ? `[${message.embedding.join(",")}]` : null,
      message.isIssueResolved || false,
      now,
      now,
    ];

    const result = await this.client.query(query, values);
    return this.mapRowToMessage(result.rows[0]);
  }

  async findById(id: string): Promise<SlackMessageWithId | null> {
    const query = `
      SELECT * FROM slack_messages 
      WHERE id = $1 AND deleted_at_ms IS NULL
    `;

    const result = await this.client.query(query, [id]);
    return result.rows.length > 0 ? this.mapRowToMessage(result.rows[0]) : null;
  }

  async findByChannelId(channelId: string): Promise<SlackMessageWithId[]> {
    const query = `
      SELECT * FROM slack_messages 
      WHERE channel_id = $1 AND deleted_at_ms IS NULL
      ORDER BY slack_message_date_ms DESC
    `;

    const result = await this.client.query(query, [channelId]);
    return result.rows.map((row) => this.mapRowToMessage(row));
  }

  async findByThreadId(threadId: string): Promise<SlackMessageWithId[]> {
    const query = `
      SELECT * FROM slack_messages 
      WHERE thread_id = $1 AND deleted_at_ms IS NULL
      ORDER BY slack_message_date_ms ASC
    `;

    const result = await this.client.query(query, [threadId]);
    return result.rows.map((row) => this.mapRowToMessage(row));
  }

  async searchByText(searchText: string): Promise<SlackMessageWithId[]> {
    const query = `
      SELECT * FROM slack_messages 
      WHERE message_text ILIKE $1 AND deleted_at_ms IS NULL
      ORDER BY slack_message_date_ms DESC
      LIMIT 50
    `;

    const result = await this.client.query(query, [`%${searchText}%`]);
    return result.rows.map((row) => this.mapRowToMessage(row));
  }

  async findSimilarMessages(embedding: number[]): Promise<SearchResult[]> {
    const query = `
      SELECT id, message_text, channel_id, author_id, slack_message_date_ms,
             embedding <=> $1 as distance
      FROM slack_messages
      WHERE embedding IS NOT NULL AND deleted_at_ms IS NULL
      ORDER BY embedding <=> $1
      LIMIT 10
    `;

    const embeddingString = `[${embedding.join(",")}]`;
    const result = await this.client.query(query, [embeddingString]);

    return result.rows.map((row) => ({
      id: row.id,
      messageText: row.message_text,
      distance: parseFloat(row.distance),
      channelId: row.channel_id,
      authorId: row.author_id,
      slackMessageDateMs: parseInt(row.slack_message_date_ms),
    }));
  }

  async findUnresolvedIssues(): Promise<SlackMessageWithId[]> {
    const query = `
      SELECT * FROM slack_messages 
      WHERE is_issue_resolved = false AND deleted_at_ms IS NULL
      ORDER BY slack_message_date_ms DESC
    `;

    const result = await this.client.query(query);
    return result.rows.map((row) => this.mapRowToMessage(row));
  }

  async updateMessage(
    id: string,
    updates: Partial<SlackMessageInput>
  ): Promise<boolean> {
    const setClauses: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (updates.channelId !== undefined) {
      setClauses.push(`channel_id = $${paramIndex++}`);
      values.push(updates.channelId);
    }
    if (updates.threadId !== undefined) {
      setClauses.push(`thread_id = $${paramIndex++}`);
      values.push(updates.threadId);
    }
    if (updates.authorId !== undefined) {
      setClauses.push(`author_id = $${paramIndex++}`);
      values.push(updates.authorId);
    }
    if (updates.slackMessageDateMs !== undefined) {
      setClauses.push(`slack_message_date_ms = $${paramIndex++}`);
      values.push(updates.slackMessageDateMs);
    }
    if (updates.messageText !== undefined) {
      setClauses.push(`message_text = $${paramIndex++}`);
      values.push(updates.messageText);
    }
    if (updates.embedding !== undefined) {
      setClauses.push(`embedding = $${paramIndex++}`);
      values.push(
        updates.embedding ? `[${updates.embedding.join(",")}]` : null
      );
    }
    if (updates.isIssueResolved !== undefined) {
      setClauses.push(`is_issue_resolved = $${paramIndex++}`);
      values.push(updates.isIssueResolved);
    }

    setClauses.push(`updated_at_ms = $${paramIndex++}`);
    values.push(Date.now());

    values.push(id);

    const query = `
      UPDATE slack_messages 
      SET ${setClauses.join(", ")}
      WHERE id = $${paramIndex} AND deleted_at_ms IS NULL
    `;

    const result = await this.client.query(query, values);
    return (result.rowCount ?? 0) > 0;
  }

  async markAsResolved(id: string): Promise<boolean> {
    const query = `
      UPDATE slack_messages 
      SET is_issue_resolved = true, updated_at_ms = $1
      WHERE id = $2 AND deleted_at_ms IS NULL
    `;

    const result = await this.client.query(query, [Date.now(), id]);
    return (result.rowCount ?? 0) > 0;
  }

  async softDelete(id: string): Promise<boolean> {
    const query = `
      UPDATE slack_messages 
      SET deleted_at_ms = $1, updated_at_ms = $1
      WHERE id = $2 AND deleted_at_ms IS NULL
    `;

    const result = await this.client.query(query, [Date.now(), id]);
    return (result.rowCount ?? 0) > 0;
  }

  async getMessageStats(): Promise<MessageStats> {
    const statsQuery = `
      SELECT 
        COUNT(*) as total_messages,
        COUNT(CASE WHEN is_issue_resolved = true THEN 1 END) as resolved_issues,
        COUNT(CASE WHEN is_issue_resolved = false THEN 1 END) as unresolved_issues,
        COUNT(CASE WHEN deleted_at_ms IS NOT NULL THEN 1 END) as deleted_messages
      FROM slack_messages
    `;

    const channelsQuery = `
      SELECT DISTINCT channel_id 
      FROM slack_messages 
      WHERE deleted_at_ms IS NULL
    `;

    const [statsResult, channelsResult] = await Promise.all([
      this.client.query(statsQuery),
      this.client.query(channelsQuery),
    ]);

    const stats = statsResult.rows[0];
    const channels = channelsResult.rows.map((row) => row.channel_id);

    return {
      totalMessages: parseInt(stats.total_messages),
      resolvedIssues: parseInt(stats.resolved_issues),
      unresolvedIssues: parseInt(stats.unresolved_issues),
      deletedMessages: parseInt(stats.deleted_messages),
      channels,
    };
  }

  async getAllMessages(): Promise<SlackMessageWithId[]> {
    const query = `
      SELECT * FROM slack_messages 
      ORDER BY created_at_ms DESC
    `;

    const result = await this.client.query(query);
    return result.rows.map((row) => this.mapRowToMessage(row));
  }

  async deleteAllMessages(): Promise<number> {
    const query = `
      DELETE FROM slack_messages
    `;

    const result = await this.client.query(query);
    return result.rowCount ?? 0;
  }

  private mapRowToMessage(row: any): SlackMessageWithId {
    return {
      id: row.id,
      channelId: row.channel_id,
      threadId: row.thread_id,
      authorId: row.author_id,
      slackMessageDateMs: parseInt(row.slack_message_date_ms),
      messageText: row.message_text,
      embedding: row.embedding ? this.parseVector(row.embedding) : undefined,
      isIssueResolved: row.is_issue_resolved,
      createdAtMs: parseInt(row.created_at_ms),
      updatedAtMs: parseInt(row.updated_at_ms),
      deletedAtMs: row.deleted_at_ms ? parseInt(row.deleted_at_ms) : undefined,
    };
  }

  private parseVector(vectorString: string): number[] {
    // Remove brackets and split by commas
    const cleanString = vectorString.replace(/[\[\]]/g, "");
    return cleanString.split(",").map((num) => parseFloat(num.trim()));
  }
}
