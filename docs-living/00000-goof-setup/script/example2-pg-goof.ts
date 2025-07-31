import { Client } from "pg";
import { v4 as uuidv4 } from "uuid";
import * as dotenv from "dotenv";

// Load environment variables from .env-dev
const result = dotenv.config({ path: ".env-dev" });

// DIE HARD if environment file fails to load
if (result.error) {
  console.error("FATAL: Failed to load .env-dev file");
  console.error("Error:", result.error.message);
  console.error("Expected file location: .env-dev (in project root)");
  console.error("Current working directory:", process.cwd());
  process.exit(1);
}

// Validate required environment variables
const requiredEnvVars = [
  "POSTGRES_HOST",
  "POSTGRES_PORT",
  "POSTGRES_DB",
  "POSTGRES_USER",
  "POSTGRES_PASSWORD",
];

const missingVars = requiredEnvVars.filter((varName) => !process.env[varName]);
if (missingVars.length > 0) {
  console.error("FATAL: Missing required environment variables:");
  missingVars.forEach((varName) => console.error(`  - ${varName}`));
  console.error("Please check your .env-dev file");
  process.exit(1);
}

// PostgreSQL connection configuration
const POSTGRES_CONFIG = {
  host: process.env.POSTGRES_HOST || "localhost",
  port: parseInt(process.env.POSTGRES_PORT || "5432"),
  database: process.env.POSTGRES_DB || "goof",
  user: process.env.POSTGRES_USER || "postgres",
  password: process.env.POSTGRES_PASSWORD || "password",
};

const TABLE_NAME = "example1";

async function main() {
  const client = new Client(POSTGRES_CONFIG);

  try {
    await client.connect();
    console.log("Connected to PostgreSQL");

    // Create the table with vector support
    await createTable(client);
    console.log("Table created/verified");

    // Clear existing data
    await client.query(`DELETE FROM ${TABLE_NAME}`);
    console.log("Cleared existing data");

    // Create 100 documents with vector embeddings
    const documents = await createDocuments();
    console.log(`Created ${documents.length} documents`);

    // Insert documents
    const insertResult = await insertDocuments(client, documents);
    console.log(`Inserted ${insertResult.rowCount} documents`);

    // Query for records with value > 5
    const highValueRecords = await queryHighValueRecords(client);
    console.log("\n=== Records with value > 5 ===");
    console.log(`Found ${highValueRecords.rows.length} records:`);
    highValueRecords.rows.forEach((record, index) => {
      console.log(
        `${index + 1}. ID: ${record.id}, Name: ${record.name}, Value: ${
          record.value
        }`
      );
    });

    // Demonstrate vector similarity search
    await demonstrateVectorSearch(client, documents[0]);

    // Show the SQL query equivalent
    console.log("\n=== PostgreSQL Query ===");
    console.log(
      `SELECT * FROM ${TABLE_NAME} WHERE value > 5 ORDER BY value DESC;`
    );
  } catch (error) {
    console.error("Error:", error);
  } finally {
    await client.end();
    console.log("Disconnected from PostgreSQL");
  }
}

async function createTable(client: Client) {
  // Create table with vector support
  const createTableSQL = `
    CREATE TABLE IF NOT EXISTS ${TABLE_NAME} (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      uuid VARCHAR(36) UNIQUE NOT NULL,
      name VARCHAR(255) NOT NULL,
      value INTEGER NOT NULL,
      embedding vector(1536),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  await client.query(createTableSQL);

  // Create index for vector similarity search
  const createVectorIndexSQL = `
    CREATE INDEX IF NOT EXISTS idx_${TABLE_NAME}_embedding 
    ON ${TABLE_NAME} 
    USING ivfflat (embedding vector_cosine_ops)
    WITH (lists = 100);
  `;

  try {
    await client.query(createVectorIndexSQL);
  } catch (error) {
    console.log(
      "Vector index creation skipped (pgvector extension may not be available)"
    );
  }

  // Create regular indexes for performance
  const createIndexesSQL = `
    CREATE INDEX IF NOT EXISTS idx_${TABLE_NAME}_value ON ${TABLE_NAME} (value);
    CREATE INDEX IF NOT EXISTS idx_${TABLE_NAME}_name ON ${TABLE_NAME} (name);
  `;

  await client.query(createIndexesSQL);
}

async function createDocuments() {
  const documents: any[] = [];
  const randomNames = [
    "Alice",
    "Bob",
    "Charlie",
    "Diana",
    "Eve",
    "Frank",
    "Grace",
    "Henry",
    "Ivy",
    "Jack",
  ];

  for (let i = 0; i < 100; i++) {
    const randomNumber = Math.floor(Math.random() * 1000);
    const randomName =
      randomNames[Math.floor(Math.random() * randomNames.length)];
    const value = Math.floor(Math.random() * 11); // 0 to 10

    // Create a simple embedding (in real usage, this would come from an AI service)
    const embedding = Array.from({ length: 1536 }, () => Math.random() * 2 - 1);

    documents.push({
      uuid: uuidv4(),
      name: `${randomNumber} ${randomName}`,
      value: value,
      embedding: embedding,
    });
  }

  return documents;
}

async function insertDocuments(client: Client, documents: any[]) {
  const insertSQL = `
    INSERT INTO ${TABLE_NAME} (uuid, name, value, embedding)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (uuid) DO UPDATE SET
      name = EXCLUDED.name,
      value = EXCLUDED.value,
      embedding = EXCLUDED.embedding,
      updated_at = CURRENT_TIMESTAMP
  `;

  const values = documents.map((doc) => [
    doc.uuid,
    doc.name,
    doc.value,
    `[${doc.embedding.join(",")}]`, // Convert array to PostgreSQL vector format
  ]);

  // Use a transaction for better performance
  await client.query("BEGIN");

  try {
    for (const value of values) {
      await client.query(insertSQL, value);
    }
    await client.query("COMMIT");
    return { rowCount: documents.length };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

async function queryHighValueRecords(client: Client) {
  const querySQL = `
    SELECT id, uuid, name, value, created_at
    FROM ${TABLE_NAME}
    WHERE value > 5
    ORDER BY value DESC, name ASC
  `;

  return await client.query(querySQL);
}

async function demonstrateVectorSearch(client: Client, sampleDocument: any) {
  console.log("\n=== Vector Similarity Search Demo ===");

  try {
    // Find documents similar to the first document
    const similaritySQL = `
      SELECT id, uuid, name, value, 
             embedding <=> $1 as distance
      FROM ${TABLE_NAME}
      WHERE embedding IS NOT NULL
      ORDER BY embedding <=> $1
      LIMIT 5
    `;

    const result = await client.query(similaritySQL, [
      sampleDocument.embedding,
    ]);

    console.log(
      `Found ${result.rows.length} similar documents to "${sampleDocument.name}":`
    );
    result.rows.forEach((row, index) => {
      console.log(
        `${index + 1}. ${row.name} (distance: ${row.distance.toFixed(4)})`
      );
    });
  } catch (error) {
    console.log(
      "Vector search not available (pgvector extension may not be installed)"
    );
  }
}

main().catch(console.error);
