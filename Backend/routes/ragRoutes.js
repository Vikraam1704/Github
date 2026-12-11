
import express from "express";
import multer from "multer";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

import Document from "../models/Document.js";

import {
  generateEmbedding,
  generateAnswer
} from "../services/gemini.js";

import chunkText from "../utils/chunkText.js";

const router = express.Router();

// =================================
// MULTER CONFIGURATION
// =================================

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 10 * 1024 * 1024
  },

  fileFilter: (req, file, cb) => {
    if (file.mimetype !== "application/pdf") {
      return cb(new Error("Only PDF files are allowed"));
    }

    cb(null, true);
  }
});

// =================================
// PDF TEXT EXTRACTION FUNCTION
// =================================

const extractPDFText = async (buffer) => {

  const pdfData = await pdfjsLib.getDocument({
    data: new Uint8Array(buffer)
  }).promise;

  let fullText = "";

  for (let pageNumber = 1;
       pageNumber <= pdfData.numPages;
       pageNumber++) {

    const page = await pdfData.getPage(pageNumber);

    const content = await page.getTextContent();

    const pageText = content.items
      .map((item) => item.str || "")
      .join(" ");

    fullText += pageText + "\n";
  }

  return fullText.trim();
};

// =================================
// 1. UPLOAD PDF API
// =================================

router.post(
  "/upload",
  upload.single("file"),

  async (req, res) => {

    try {

      console.log("PDF Upload Started");

      // Check file
      if (!req.file) {

        return res.status(400).json({
          success: false,
          message: "Please upload a PDF file"
        });

      }

      console.log("File:", req.file.originalname);

      // Extract PDF text
      const text = await extractPDFText(req.file.buffer);

      if (!text) {

        return res.status(400).json({
          success: false,
          message: "No readable text found in PDF"
        });

      }

      console.log("PDF Text Extracted Successfully");

      // Split text into chunks
      const chunks = chunkText(text);

      console.log("Total Chunks:", chunks.length);

      if (chunks.length === 0) {

        return res.status(400).json({
          success: false,
          message: "No text chunks generated"
        });

      }

      const documents = [];

      // Generate Gemini embeddings
      for (const chunk of chunks) {

        const embedding = await generateEmbedding(
          chunk,
          "RETRIEVAL_DOCUMENT"
        );

        documents.push({

          filename: req.file.originalname,

          text: chunk,

          embedding: embedding

        });

      }

      // Save documents into MongoDB
      await Document.insertMany(documents);

      console.log("Documents Saved Successfully");

      return res.status(201).json({

        success: true,

        message: "PDF uploaded successfully",

        filename: req.file.originalname,

        totalChunks: documents.length

      });

    } catch (error) {

      console.error("PDF Upload Error:", error);

      return res.status(500).json({

        success: false,

        message: "PDF upload failed",

        error: error.message

      });

    }

  }
);

// =================================
// 2. CHAT WITH DOCUMENT API
// =================================

router.post(
  "/chat",

  async (req, res) => {

    try {

      const { question } = req.body;

      // Validate question
      if (
        !question ||
        typeof question !== "string" ||
        !question.trim()
      ) {

        return res.status(400).json({

          success: false,

          message: "Please enter a valid question"

        });

      }

      console.log("User Question:", question);

      // Generate question embedding
      const queryEmbedding = await generateEmbedding(
        question.trim(),
        "RETRIEVAL_QUERY"
      );

      console.log("Question Embedding Generated");

      // MongoDB Vector Search
      const results = await Document.aggregate([

        {
          $vectorSearch: {

            index: "vector_index",

            path: "embedding",

            queryVector: queryEmbedding,

            numCandidates: 50,

            limit: 4

          }
        },

        {
          $project: {

            _id: 0,

            filename: 1,

            text: 1,

            score: {
              $meta: "vectorSearchScore"
            }

          }
        }

      ]);

      console.log("Relevant Documents Found:", results.length);

      // No matching documents
      if (results.length === 0) {

        return res.status(200).json({

          success: true,

          answer: "No relevant documents found. Please upload a PDF first.",

          sources: []

        });

      }

      // Prepare context
      const context = results
        .map((item, index) => {

          return `
          Source ${index + 1}
          Filename: ${item.filename}
          Content: ${item.text}
          `;

        })
        .join("\n\n");

      // Generate answer using Gemini
      const answer = await generateAnswer(
        question,
        context
      );

      console.log("Gemini Answer Generated");

      // Send response
      return res.status(200).json({

        success: true,

        question: question,

        answer: answer,

        sources: results.map((item) => ({

          filename: item.filename,

          score: item.score

        }))

      });

    } catch (error) {

      console.error("RAG Chat Error:", error);

      return res.status(500).json({

        success: false,

        message: "Chat failed",

        error: error.message

      });

    }

  }
);

export default router;
