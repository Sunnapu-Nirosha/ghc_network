const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_KEY);

const EMBEDDING_MODEL = "text-embedding-004";

const getEmbedding = async (text) => {
  try {
    if (!text || typeof text !== "string") return null;

    const model = genAI.getGenerativeModel({ model: EMBEDDING_MODEL });
    const result = await model.embedContent(text);
    const embedding = result.embedding?.values;

    if (!Array.isArray(embedding) || embedding.length === 0) {
      return null;
    }

    return embedding;
  } catch (error) {
    console.error("❌ Embedding generation error:", error.message);
    return null;
  }
};

module.exports = { getEmbedding, EMBEDDING_MODEL };
