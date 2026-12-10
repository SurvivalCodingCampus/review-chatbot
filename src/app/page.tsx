import Dashboard from "@/components/Dashboard";
import type { DataMode } from "@/lib/types";

export default function Home() {
  const mode: DataMode = process.env.USE_MOCK === "false" ? "real" : "mock";
  return <Dashboard mode={mode} />;
}
