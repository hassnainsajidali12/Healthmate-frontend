import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { postJSON } from "../services/api";

export default function UploadReport() {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  function onFileChange(e) {
    const f = e.target.files?.[0];
    setSummary("");
    setErr("");
    if (!f) return;
    if (f.type !== "application/pdf") {
      setErr("Please select a PDF file.");
      return;
    }
    setFile(f);
  }

  async function fileToBase64(f) {
    const dataUrl = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(f);
    });
    return String(dataUrl).replace(/^data:application\/pdf;base64,/, "");
  }

  async function handleSummarize() {
    try {
      if (!file) {
        setErr("Choose a PDF first.");
        return;
      }
      setLoading(true);
      setErr("");
      setSummary("");
      const base64 = await fileToBase64(file);
      const data = await postJSON("/api/summarize", {
        fileData: base64,
        fileType: "application/pdf",
      });
      const clean = (data.summary || "").replace(/\[cite:\s*\d+\]/g, "").trim();
      setSummary(clean || "No summary returned.");
    } catch (e) {
      console.error(e);
      setErr("Failed to summarize. Check backend logs.");
    } finally {
      setLoading(false);
    }
  }

  function clearFile() {
    setFile(null);
    setSummary("");
    setErr("");
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-bold mb-1">
        HealthMate — Sehat ka Smart Dost
      </h1>
      <p className="text-sm text-gray-600 mb-6">
        Upload your medical report (PDF) and get an AI summary (English + Roman
        Urdu).
      </p>

      <div className="border rounded-xl bg-white p-4 space-y-4">
        <div className="flex items-center gap-3">
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf"
            onChange={onFileChange}
          />
          {file && (
            <>
              <span className="text-sm text-gray-700">{file.name}</span>
              <button
                onClick={clearFile}
                className="px-3 py-1 rounded bg-gray-200 text-sm"
              >
                Clear
              </button>
            </>
          )}
        </div>

        <button
          onClick={handleSummarize}
          disabled={!file || loading}
          className="px-4 py-2 rounded bg-black text-white text-sm disabled:opacity-50"
        >
          {loading ? "Getting AI Summary…" : "Get AI Summary"}
        </button>

        {err && <div className="text-sm text-red-600">{err}</div>}
      </div>

      <div className="mt-6 border rounded-xl bg-white p-4">
        <h2 className="font-semibold mb-2">AI Summary</h2>
        {!summary && !loading && (
          <p className="text-gray-500 text-sm">No summary yet.</p>
        )}
        {loading && (
          <p className="text-gray-700 text-sm">Analyzing your report…</p>
        )}
        {summary && (
          <div className="prose max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{summary}</ReactMarkdown>
          </div>
        )}
      </div>

      <p className="mt-6 text-center text-sm text-gray-600">
        <b>Disclaimer:</b> Always consult your doctor before making any
        decision. This AI is for understanding only, not for medical advice.
      </p>
    </div>
  );
}
