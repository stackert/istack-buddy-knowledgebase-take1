import { Client, DatabaseError } from "pg";
import * as dotenv from "dotenv";
import * as path from "path";

export class PostgresConnection {
  private client: Client;
  private isConnected: boolean = false;

  constructor() {
    // Load .env-dev, DIE HARD if fails
    const envPath = path.resolve(process.cwd(), ".env-dev");
    const result = dotenv.config({ path: envPath });

    if (result.error) {
      console.error(`Failed to load environment file: ${envPath}`);
      console.error(`Error: ${result.error.message}`);
      process.exit(1);
    }

    // Validate required environment variables
    const requiredEnvVars = [
      "POSTGRES_HOST",
      "POSTGRES_PORT",
      "POSTGRES_DB",
      "POSTGRES_USER",
      "POSTGRES_PASSWORD",
      "VECTOR_DIMENSION",
    ];

    for (const envVar of requiredEnvVars) {
      if (!process.env[envVar]) {
        console.error(`Missing required environment variable: ${envVar}`);
        process.exit(1);
      }
    }

    // Initialize PostgreSQL client
    this.client = new Client({
      host: process.env.POSTGRES_HOST,
      port: parseInt(process.env.POSTGRES_PORT!),
      database: process.env.POSTGRES_DB,
      user: process.env.POSTGRES_USER,
      password: process.env.POSTGRES_PASSWORD,
    });
  }

  async connect(): Promise<void> {
    try {
      await this.client.connect();
      this.isConnected = true;
      console.log("Connected to PostgreSQL database");

      // Create pgvector extension if available
      await this.createPgvectorExtension();

      // Create tables and indexes
      await this.createTables();
    } catch (error) {
      if (error instanceof DatabaseError) {
        console.error("Database connection failed:", error.message);
        throw error;
      }
      console.error("Failed to connect to database:", error);
      throw error;
    }
  }

  private async createPgvectorExtension(): Promise<void> {
    try {
      await this.client.query("CREATE EXTENSION IF NOT EXISTS vector");
      console.log("pgvector extension created/enabled");
    } catch (error) {
      console.warn(
        "pgvector extension not available, vector operations will be limited"
      );
    }
  }

  private async createTables(): Promise<void> {
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS slack_messages (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        channel_id VARCHAR(255) NOT NULL,
        thread_id VARCHAR(255),
        author_id VARCHAR(255) NOT NULL,
        slack_message_date_ms BIGINT NOT NULL,
        message_text TEXT NOT NULL,
        embedding vector(1536),
        is_issue_resolved BOOLEAN DEFAULT false,
        created_at_ms BIGINT NOT NULL,
        updated_at_ms BIGINT NOT NULL,
        deleted_at_ms BIGINT
      );
    `;

    const createIndexesSQL = `
      CREATE INDEX IF NOT EXISTS idx_slack_messages_channel_id ON slack_messages(channel_id);
      CREATE INDEX IF NOT EXISTS idx_slack_messages_thread_id ON slack_messages(thread_id);
      CREATE INDEX IF NOT EXISTS idx_slack_messages_author_id ON slack_messages(author_id);
      CREATE INDEX IF NOT EXISTS idx_slack_messages_created_at ON slack_messages(created_at_ms);
      CREATE INDEX IF NOT EXISTS idx_slack_messages_is_issue_resolved ON slack_messages(is_issue_resolved);
      CREATE INDEX IF NOT EXISTS idx_slack_messages_deleted_at ON slack_messages(deleted_at_ms) WHERE deleted_at_ms IS NULL;
    `;

    try {
      await this.client.query(createTableSQL);
      await this.client.query(createIndexesSQL);
      console.log("Database tables and indexes created");
    } catch (error) {
      console.error("Failed to create tables:", error);
      throw error;
    }
  }

  getClient(): Client {
    if (!this.isConnected) {
      throw new Error("Database not connected. Call connect() first.");
    }
    return this.client;
  }

  async disconnect(): Promise<void> {
    if (this.isConnected) {
      await this.client.end();
      this.isConnected = false;
      console.log("Disconnected from PostgreSQL database");
    }
  }
}
