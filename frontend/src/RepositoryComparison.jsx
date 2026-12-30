import { useState } from "react";
import {
  GitCompareArrows,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

const API_URL = "http://127.0.0.1:8000";

export default function RepositoryComparison() {
  const [repositoryA, setRepositoryA] = useState("");
  const [repositoryB, setRepositoryB] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const compare = async () => {
    if (!repositoryA.trim() || !repositoryB.trim()) {
      setError("Please enter both repository paths.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const params = new URLSearchParams({
        repository_a: repositoryA.trim(),
        repository_b: repositoryB.trim(),
      });

      const response = await fetch(
        `${API_URL}/api/repository/compare?${params}`
      );

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.detail || "Comparison failed.");
      }

      setResult(data);
    } catch (err) {
      setError(
        err.message.includes("Failed to fetch")
          ? "Cannot connect to DEVFLOW AI backend."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  const metrics = result?.metrics || {};

  return (
    <div style={{ color: "#e5eee9" }}>
      <h2>Repository Comparison</h2>
      <p style={{ color: "#8b9b93" }}>
        Compare two repositories and identify important differences.
      </p>

      <div
        style={{
          background: "#111715",
          border: "1px solid #26352e",
          borderRadius: 12,
          padding: 20,
          marginTop: 20,
        }}
      >
        <label>Repository A</label>
        <input
          value={repositoryA}
          onChange={(e) => setRepositoryA(e.target.value)}
          placeholder="Enter first repository absolute path"
          style={inputStyle}
        />

        <label>Repository B</label>
        <input
          value={repositoryB}
          onChange={(e) => setRepositoryB(e.target.value)}
          placeholder="Enter second repository absolute path"
          style={inputStyle}
        />

        <button
          onClick={compare}
          disabled={loading}
          style={buttonStyle}
        >
          {loading ? (
            <LoaderCircle size={17} />
          ) : (
            <GitCompareArrows size={17} />
          )}
          {loading ? "Comparing..." : "Compare Repositories"}
        </button>

        {error && (
          <p style={{ color: "#ff7777" }}>
            <AlertCircle size={16} /> {error}
          </p>
        )}
      </div>

      {result && (
        <div style={{ marginTop: 24 }}>
          <h3>
            <CheckCircle2 color="#34d399" size={20} /> Comparison Results
          </h3>

          <div style={gridStyle}>
            {Object.entries(metrics).map(([key, value]) => (
              <div key={key} style={cardStyle}>
                <p style={{ color: "#8b9b93" }}>
                  {key.replaceAll("_", " ").toUpperCase()}
                </p>
                <h2>
                  {value.repository_a} → {value.repository_b}
                </h2>
                <p>
                  Difference: {value.difference > 0 ? "+" : ""}
                  {value.difference}
                </p>
                <small style={{ color: "#34d399" }}>
                  {value.status}
                </small>
              </div>
            ))}
          </div>

          <h3>File Changes</h3>
          <div style={cardStyle}>
            <p>Added files: {result.file_comparison.added_files.length}</p>
            <p>Removed files: {result.file_comparison.removed_files.length}</p>
            <p>Common files: {result.file_comparison.common_files}</p>
          </div>

          <h3>Dependency Changes</h3>
          <div style={cardStyle}>
            <p>Added: {result.dependency_comparison.added.length}</p>
            <p>Removed: {result.dependency_comparison.removed.length}</p>
          </div>
        </div>
      )}
    </div>
  );
}

const inputStyle = {
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  padding: 12,
  margin: "10px 0 20px",
  background: "#0b0f0e",
  color: "#e5eee9",
  border: "1px solid #304239",
  borderRadius: 8,
};

const buttonStyle = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  padding: "12px 18px",
  background: "#059669",
  color: "white",
  border: "none",
  borderRadius: 8,
  cursor: "pointer",
};

const gridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
  gap: 14,
};

const cardStyle = {
  background: "#111715",
  border: "1px solid #26352e",
  borderRadius: 10,
  padding: 16,
};