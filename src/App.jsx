import { useState } from "react";
import ReactMarkdown from "react-markdown";

// ------- tiny helpers -------
const API_BASE = import.meta.env?.VITE_API_URL || "http://localhost:4000";
const MAX_FILE_MB = 10;

function cleanCitations(text = "") {
  // remove [cite: 1], [cite: 6, 11], etc.
  return text.replace(/\[cite:\s*[\d,\s]+\]/g, "").trim();
}

function formatMB(bytes) {
  return (bytes / 1024 / 1024).toFixed(2);
}

function App() {
  const [file, setFile] = useState(null);
  const [summary, setSummary] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  // 1) when user selects a file
  const handleFileChange = (e) => {
    const f = e.target.files?.[0];
    setSummary("");
    setError("");

    if (!f) return;

    if (f.type !== "application/pdf") {
      setFile(null);
      setError("Please upload a PDF file.");
      return;
    }

    if (f.size > MAX_FILE_MB * 1024 * 1024) {
      setFile(null);
      setError(`File is too large. Max ${MAX_FILE_MB} MB allowed.`);
      return;
    }

    setFile(f);
  };

  // 2) convert file -> base64 (no data: prefix)
  const toBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = String(reader.result || "");
        const base64 = result.replace(/^data:application\/pdf;base64,/, "");
        resolve(base64);
      };
      reader.onerror = (err) => reject(err);
    });

  // 3) call backend
  const handleSubmit = async () => {
    if (!file) {
      setError("Please upload a file first.");
      return;
    }

    setIsLoading(true);
    setError("");
    setSummary("");

    try {
      const fileData = await toBase64(file);
      const res = await fetch(`${API_BASE}/api/summarize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileData, fileType: "application/pdf" }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data?.error || `Request failed (${res.status})`);
      }

      setSummary(cleanCitations(data.summary || ""));
    } catch (err) {
      console.error(err);
      setError(err?.message || "Failed to get summary.");
    } finally {
      setIsLoading(false);
    }
  };

  const clearFile = () => {
    setFile(null);
    setSummary("");
    setError("");
    // also clear the input (optional)
    const el = document.getElementById("file-input");
    if (el) el.value = "";
  };

  // 4) UI
  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-8">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <h1 className="text-4xl font-bold text-center text-blue-700">
          HealthMate - Sehat ka Smart Dost
        </h1>
        <p className="text-center text-gray-600 mb-8">
          AI-powered summaries for your medical reports in simple words.
        </p>

        {/* Upload */}
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <h2 className="text-2xl font-semibold mb-4">Upload Your Report</h2>

          <div className="flex items-center gap-3 flex-wrap">
            <input
              id="file-input"
              type="file"
              accept="application/pdf"
              onChange={handleFileChange}
              className="block text-sm text-gray-700
                file:mr-4 file:py-2 file:px-4
                file:rounded-full file:border-0
                file:text-sm file:font-semibold
                file:bg-blue-50 file:text-blue-700
                hover:file:bg-blue-100 cursor-pointer"
            />
            {file && (
              <>
                <span className="text-sm text-gray-700">
                  {file.name} • {formatMB(file.size)} MB
                </span>
                <button
                  onClick={clearFile}
                  className="px-3 py-2 rounded bg-gray-200 text-sm hover:bg-gray-300"
                >
                  Clear
                </button>
              </>
            )}
          </div>

          <button
            onClick={handleSubmit}
            disabled={isLoading || !file}
            className="mt-4 w-full bg-blue-600 text-white font-bold py-3 px-6 rounded-lg shadow
              hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? "Reading Report..." : "Get AI Summary"}
          </button>

          <p className="mt-2 text-xs text-gray-500">
            Max size: {MAX_FILE_MB} MB • PDF only
          </p>
        </div>

        {/* Fake Manual Vitals (disabled) */}
        <div className="bg-white p-6 rounded-lg shadow-md mb-6 opacity-60">
          <h2 className="text-2xl font-semibold mb-4">
            Add Manual Vitals (Future Feature)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              type="text"
              placeholder="BP (e.g., 130/80)"
              className="border p-2 rounded"
              disabled
            />
            <input
              type="text"
              placeholder="Sugar (e.g., 95)"
              className="border p-2 rounded"
              disabled
            />
            <input
              type="text"
              placeholder="Weight (e.g., 70kg)"
              className="border p-2 rounded"
              disabled
            />
          </div>
          <button
            className="mt-4 w-full bg-gray-400 text-white font-bold py-3 px-6 rounded-lg"
            disabled
          >
            Save Vitals (Coming Soon)
          </button>
        </div>

        {/* Results */}
        {isLoading && (
          <div className="text-center p-10">
            <p className="text-lg font-medium">
              Analyzing your report... please wait.
            </p>
          </div>
        )}

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-6">
            <strong>Error:</strong> {error}
          </div>
        )}

        {summary && (
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-2xl font-semibold mb-4">Your AI Summary</h2>
            <article className="prose max-w-none">
              <ReactMarkdown>{summary}</ReactMarkdown>
            </article>
          </div>
        )}

        {/* Disclaimer */}
        <p className="text-center text-gray-500 text-xs mt-8">
          <b>Disclaimer:</b> Always consult your doctor before making any
          decision. This AI is for understanding only, not for medical advice.
          <br />
          <b>Roman Urdu:</b> Hamesha apne doctor se mashwara karain. Yeh AI sirf
          samajhne ke liye hai — ilaaj ka mashwara nahi.
        </p>
      </div>
    </div>
  );
}

export default App;
