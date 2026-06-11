const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_KEY);
const GENERATION_MODEL = "gemini-1.5-flash";

const getCollaborationPlan = async (problem, solverBio) => {
  const model = genAI.getGenerativeModel({ model: GENERATION_MODEL });
  const prompt = `A user has this problem: "${problem}". They matched with a solver who has this bio: "${solverBio}". Write a 3-step plan on how they can work together.`;

  const result = await model.generateContent(prompt);
  return result.response.text();
};

module.exports = { getCollaborationPlan, GENERATION_MODEL };
