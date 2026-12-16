import { useState, useEffect } from "react";

type HealthResponse = { ok: boolean };

type HealthState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; data: HealthResponse };

function HealthStatus() {
  const [health, setHealth] = useState<HealthState>({ status: "loading" });

  useEffect(() => {
    async function loadHealth() {
      try {
        const response = await fetch("/api/health");
        if (!response.ok) {
          throw new Error(`Health check failed with status ${response.status}`);
        }
        const data: HealthResponse = await response.json();
        setHealth({ status: "success", data });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Something went wrong";
        setHealth({ status: "error", message });
      }
    }
    loadHealth();
  }, []);

  if (health.status === "loading") return <p>Checking API...</p>;
  if (health.status === "error") return <p>{health.message}</p>;
  return <p>{health.data.ok ? "OKAY!" : "NOT OKAY"}</p>;
}

export default function App() {
  return (
    <main>
      <h1>AI News</h1>
      <HealthStatus />
    </main>
  );
}
