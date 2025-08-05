import { EmbeddingsFaker } from "./EmbeddingsFaker";

async function testEmbeddingsFaker() {
  console.log("=== TESTING EMBEDDINGS FAKER ===\n");

  const faker = new EmbeddingsFaker();

  // Test 1: Generate embeddings for different texts
  console.log("1. Generating embeddings for different texts:");
  const texts = [
    "How do I set up authentication?",
    "Authentication setup guide",
    "What's the weather like today?",
    "Authentication configuration",
    "Help with login issues",
  ];

  texts.forEach((text) => {
    const embedding = faker.generateEmbedding(text);
    console.log(`Text: "${text}"`);
    console.log(
      `Embedding: [${
        embedding.length
      } dimensions] - First 5 values: [${embedding
        .slice(0, 5)
        .map((v) => v.toFixed(4))
        .join(", ")}]`
    );
    console.log();
  });

  // Test 2: Verify deterministic behavior
  console.log("2. Testing deterministic behavior:");
  const text = "Test message";
  const embedding1 = faker.generateEmbedding(text);
  const embedding2 = faker.generateEmbedding(text);
  const isDeterministic =
    JSON.stringify(embedding1) === JSON.stringify(embedding2);
  console.log(`Same text produces same embedding: ${isDeterministic}`);
  console.log();

  // Test 3: Similarity search
  console.log("3. Testing similarity search:");
  const queryText = "authentication setup";
  const results = faker.findSimilarTexts(queryText, texts, 3);

  console.log(`Query: "${queryText}"`);
  console.log("Most similar texts:");
  results.forEach((result, index) => {
    console.log(
      `${index + 1}. "${result.text}" (similarity: ${result.similarity.toFixed(
        4
      )})`
    );
  });
  console.log();

  // Test 4: Cosine similarity calculation
  console.log("4. Testing cosine similarity:");
  const text1 = "authentication setup";
  const text2 = "login configuration";
  const text3 = "weather forecast";

  const emb1 = faker.generateEmbedding(text1);
  const emb2 = faker.generateEmbedding(text2);
  const emb3 = faker.generateEmbedding(text3);

  const sim12 = faker.calculateSimilarity(emb1, emb2);
  const sim13 = faker.calculateSimilarity(emb1, emb3);

  console.log(
    `Similarity between "${text1}" and "${text2}": ${sim12.toFixed(4)}`
  );
  console.log(
    `Similarity between "${text1}" and "${text3}": ${sim13.toFixed(4)}`
  );
  console.log();

  // Test 5: Batch embedding generation
  console.log("5. Testing batch embedding generation:");
  const batchEmbeddings = faker.generateEmbeddings(texts);
  console.log(
    `Generated ${batchEmbeddings.length} embeddings, each with ${batchEmbeddings[0].length} dimensions`
  );
  console.log();

  // Test 6: Random embedding
  console.log("6. Testing random embedding generation:");
  const randomEmbedding = faker.generateRandomEmbedding();
  console.log(
    `Random embedding: [${
      randomEmbedding.length
    } dimensions] - First 5 values: [${randomEmbedding
      .slice(0, 5)
      .map((v) => v.toFixed(4))
      .join(", ")}]`
  );
  console.log();

  console.log("=== EMBEDDINGS FAKER TEST COMPLETE ===");
}

// Run the test if this file is executed directly
if (require.main === module) {
  testEmbeddingsFaker().catch(console.error);
}

export { testEmbeddingsFaker };
