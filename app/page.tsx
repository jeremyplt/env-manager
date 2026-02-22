"use client";
import { useState, useEffect } from "react";

interface EnvVar { id: string; key: string; value: string; isSecret: boolean; }
interface Project { id: string; name: string; envs: { development: EnvVar[]; staging: EnvVar[]; production: EnvVar[] }; }

const uid = () => Math.random().toString(36).slice(2, 9);
const KEY = "env-manager-data";

type Env = "development" | "staging" | "production";

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [activeEnv, setActiveEnv] = useState<Env>("development");
  const [showSecrets, setShowSecrets] = useState(false);

  useEffect(() => { const s = localStorage.getItem(KEY); if (s) setProjects(JSON.parse(s)); }, []);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(projects)); }, [projects]);

  const addProject = () => {
    const p: Project = { id: uid(), name: "New Project", envs: { development: [], staging: [], production: [] } };
    setProjects([...projects, p]);
    setSelected(p.id);
  };

  const proj = projects.find((p) => p.id === selected);

  const addVar = () => {
    if (!proj) return;
    const v: EnvVar = { id: uid(), key: "", value: "", isSecret: false };
    setProjects(projects.map((p) => p.id === proj.id ? { ...p, envs: { ...p.envs, [activeEnv]: [...p.envs[activeEnv], v] } } : p));
  };

  const updateVar = (varId: string, updates: Partial<EnvVar>) => {
    if (!proj) return;
    setProjects(projects.map((p) => p.id === proj.id ? {
      ...p, envs: { ...p.envs, [activeEnv]: p.envs[activeEnv].map((v) => v.id === varId ? { ...v, ...updates } : v) }
    } : p));
  };

  const removeVar = (varId: string) => {
    if (!proj) return;
    setProjects(projects.map((p) => p.id === proj.id ? {
      ...p, envs: { ...p.envs, [activeEnv]: p.envs[activeEnv].filter((v) => v.id !== varId) }
    } : p));
  };

  const renameProject = (name: string) => {
    setProjects(projects.map((p) => p.id === selected ? { ...p, name } : p));
  };

  const removeProject = () => {
    setProjects(projects.filter((p) => p.id !== selected));
    setSelected(null);
  };

  const exportEnv = () => {
    if (!proj) return;
    const lines = proj.envs[activeEnv].map((v) => `${v.key}=${v.value}`).join("\n");
    navigator.clipboard.writeText(lines);
    alert(`Copied ${activeEnv} .env to clipboard!`);
  };

  const importEnv = () => {
    const text = prompt("Paste .env content:");
    if (!text || !proj) return;
    const vars = text.split("\n").filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => {
      const [key, ...rest] = l.split("=");
      return { id: uid(), key: key.trim(), value: rest.join("=").trim(), isSecret: key.includes("SECRET") || key.includes("KEY") || key.includes("TOKEN") };
    });
    setProjects(projects.map((p) => p.id === proj.id ? { ...p, envs: { ...p.envs, [activeEnv]: vars } } : p));
  };

  const envColors: Record<string, string> = { development: "bg-blue-600", staging: "bg-yellow-600", production: "bg-red-600" };

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">🔐 Env Manager</h1>

      <div className="grid grid-cols-4 gap-6">
        {/* Sidebar */}
        <div className="col-span-1">
          <button onClick={addProject} className="w-full bg-blue-600 hover:bg-blue-500 py-2 rounded-lg text-sm mb-4">+ New Project</button>
          <div className="space-y-1">
            {projects.map((p) => (
              <button key={p.id} onClick={() => setSelected(p.id)} className={`w-full text-left px-3 py-2 rounded-lg text-sm ${selected === p.id ? "bg-gray-800" : "hover:bg-gray-900"}`}>
                {p.name}
                <div className="text-xs text-gray-500">{Object.values(p.envs).flat().length} vars</div>
              </button>
            ))}
          </div>
        </div>

        {/* Main */}
        <div className="col-span-3">
          {proj ? (
            <>
              <div className="flex items-center justify-between mb-4">
                <input value={proj.name} onChange={(e) => renameProject(e.target.value)} className="bg-transparent text-xl font-semibold focus:outline-none" />
                <div className="flex gap-2">
                  <button onClick={() => setShowSecrets(!showSecrets)} className="bg-gray-800 px-3 py-1.5 rounded-lg text-sm">{showSecrets ? "🙈 Hide" : "👁 Show"}</button>
                  <button onClick={importEnv} className="bg-gray-800 px-3 py-1.5 rounded-lg text-sm">📥 Import</button>
                  <button onClick={exportEnv} className="bg-gray-800 px-3 py-1.5 rounded-lg text-sm">📋 Export</button>
                  <button onClick={removeProject} className="bg-red-600/20 text-red-400 px-3 py-1.5 rounded-lg text-sm">Delete</button>
                </div>
              </div>

              {/* Env tabs */}
              <div className="flex gap-2 mb-4">
                {(["development", "staging", "production"] as Env[]).map((e) => (
                  <button key={e} onClick={() => setActiveEnv(e)} className={`px-4 py-2 rounded-lg text-sm capitalize ${activeEnv === e ? envColors[e] : "bg-gray-800"}`}>
                    {e} ({proj.envs[e].length})
                  </button>
                ))}
              </div>

              {/* Variables */}
              <div className="space-y-2 mb-4">
                {proj.envs[activeEnv].map((v) => (
                  <div key={v.id} className="flex items-center gap-2">
                    <input value={v.key} onChange={(e) => updateVar(v.id, { key: e.target.value })} placeholder="KEY" className="w-1/3 bg-gray-800 rounded-lg px-3 py-2 text-sm font-mono" />
                    <span className="text-gray-600">=</span>
                    <input type={showSecrets || !v.isSecret ? "text" : "password"} value={v.value} onChange={(e) => updateVar(v.id, { value: e.target.value })} placeholder="value" className="flex-1 bg-gray-800 rounded-lg px-3 py-2 text-sm font-mono" />
                    <button onClick={() => updateVar(v.id, { isSecret: !v.isSecret })} className={`px-2 py-2 rounded text-sm ${v.isSecret ? "text-yellow-400" : "text-gray-600"}`}>{v.isSecret ? "🔒" : "🔓"}</button>
                    <button onClick={() => removeVar(v.id)} className="text-red-400 text-sm px-2">×</button>
                  </div>
                ))}
              </div>
              <button onClick={addVar} className="bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded-lg text-sm">+ Add Variable</button>
            </>
          ) : (
            <div className="text-center py-20 text-gray-500">Select or create a project</div>
          )}
        </div>
      </div>
    </main>
  );
}
