
import { useState } from "react";
import axios from "axios";
import "./App.css";

function App() {
  const [file, setFile] = useState(null);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Upload PDF
  const handleUpload = async () => {
    if (!file) {
      alert("Please select a PDF");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setUploading(true);

      const response = await axios.post(
        "http://localhost:3000/api/rag/upload",
        formData
      );

      alert(
        `${response.data.message}. Chunks: ${response.data.totalChunks}`
      );

    } catch (error) {
      alert(
        error.response?.data?.message || "Upload failed"
      );
    } finally {
      setUploading(false);
    }
  };

  // Ask question
  const handleChat = async () => {
    if (!question.trim()) return;

    const currentQuestion = question;

    setMessages(prev => [
      ...prev,
      { role: "user", text: currentQuestion }
    ]);

    setQuestion("");
    setLoading(true);

    try {
      const response = await axios.post(
        "http://localhost:3000/api/rag/chat",
        { question: currentQuestion }
      );

      setMessages(prev => [
        ...prev,
        {
          role: "assistant",
          text: response.data.answer,
          sources: response.data.sources
        }
      ]);

    } catch (error) {
      setMessages(prev => [
        ...prev,
        {
          role: "assistant",
          text: "Something went wrong. Please try again."
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">

      <h1>AI Document Chat</h1>

      <div className="upload-box">
        <h3>Upload Your PDF</h3>

        <input
          type="file"
          accept=".pdf,application/pdf"
          onChange={(e) => setFile(e.target.files[0])}
        />

        <button
          onClick={handleUpload}
          disabled={uploading}
        >
          {uploading ? "Uploading..." : "Upload PDF"}
        </button>
      </div>

      <div className="chat-box">

        <h2>Ask Your Document</h2>

        <div className="messages">

          {messages.map((msg, index) => (
            <div
              key={index}
              className={msg.role}
            >
              <strong>
                {msg.role === "user" ? "You" : "Gemini"}
              </strong>

              <p>{msg.text}</p>

              {msg.sources?.length > 0 && (
                <small>
                  Sources: {
                    [...new Set(
                      msg.sources.map(s => s.filename)
                    )].join(", ")
                  }
                </small>
              )}
            </div>
          ))}

          {loading && <p>Gemini is thinking...</p>}

        </div>

        <div className="input-area">

          <input
            type="text"
            placeholder="Ask something about your PDF..."
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleChat();
            }}
          />

          <button
            onClick={handleChat}
            disabled={loading}
          >
            Send
          </button>

        </div>
      </div>

    </div>
  );
}

export default App;
