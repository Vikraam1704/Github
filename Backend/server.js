
import "dotenv/config";

import express from "express";
import cors from "cors";

import connectDB from "./config/db.js";
import ragRoutes from "./routes/ragRoutes.js";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/rag", ragRoutes);

app.get("/", (req, res) => {
  res.send("MERN RAG Application Running!");
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is missing in .env");
    }

    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log("Gemini API key loaded successfully");
    });

  } catch (error) {
    console.error("Server Error:", error.message);
    process.exit(1);
  }
};

startServer();
