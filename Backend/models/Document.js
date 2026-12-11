import mongoose from "mongoose";

const documentSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true
  },
  text: {
    type: String,
    required: true
  },

  embedding: {
    type: [Number],
    required: true
  }

}, {
  timestamps: true
});

const Document = mongoose.model(
  "Document",
  documentSchema
);

export default Document;
