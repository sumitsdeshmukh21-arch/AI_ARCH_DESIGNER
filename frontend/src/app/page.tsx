"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import ArchitectureEditor, {
  type ArchitectureEdge,
  type ArchitectureNode,
  type DiagramSnapshot,
} from "../components/architecture-editor";
import AuthPanel, { type AuthUser } from "../components/auth-panel";
import AIModelSettings, {
  type AIModelSettingsValue,
  type ArchitectureAnalysis,
} from "../components/ai-model-settings";
import { apiFetch } from "../api-client";

type IconName =
  | "home"
  | "plus"
  | "folder"
  | "sparkles"
  | "templates"
  | "box"
  | "settings"
  | "sun"
  | "bell"
  | "layers"
  | "download"
  | "save"
  | "chart"
  | "diagram"
  | "file"
  | "check"
  | "users"
  | "cloud"
  | "gateway"
  | "person"
  | "cube"
  | "cart"
  | "card"
  | "database"
  | "cache"
  | "queue"
  | "bulb"
  | "chevron"
  | "moon";

function Icon({
  name,
  size = 18,
}: {
  name: IconName;
  size?: number;
}) {
  const paths: Record<IconName, string> = {
    home: "M3 10.5 12 3l9 7.5M5 9v11h14V9M9 20v-6h6v6",
    plus: "M12 5v14M5 12h14",
    folder: "M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
    sparkles: "m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 14l1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14ZM5 2l.8 2.2L8 5l-2.2.8L5 8l-.8-2.2L2 5l2.2-.8L5 2Z",
    templates: "M4 5h16v14H4zM8 9h8M8 13h5M8 17h3",
    box: "m12 3 9 5-9 5-9-5 9-5ZM3 8v9l9 5 9-5V8M12 13v9",
    settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.7 2.9-.2-.1a1.7 1.7 0 0 0-1.8.2l-.2.1h-3.4l-.1-.2a1.7 1.7 0 0 0-1.5-1H10l-.2.1-2.9-1.7.1-.2a1.7 1.7 0 0 0-.2-1.8l-.1-.2v-3.4l.2-.1a1.7 1.7 0 0 0 1-1.5V10l-.1-.2 1.7-2.9.2.1a1.7 1.7 0 0 0 1.8-.2l.2-.1h3.4l.1.2a1.7 1.7 0 0 0 1.5 1h.2l.2-.1 2.9 1.7-.1.2a1.7 1.7 0 0 0 .2 1.8l.1.2v3.4l-.2.1a1.7 1.7 0 0 0-.8 1.3Z",
    sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2M12 20v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
    bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4",
    layers: "m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5",
    download: "M12 3v12m-5-5 5 5 5-5M4 18v3h16v-3",
    save: "M5 3h12l4 4v14H3V3h2ZM7 3v6h10V3M7 21v-8h10v8",
    chart: "M4 19V9m5 10V5m5 14v-7m5 7V3",
    diagram: "M12 3v5m0 0-7 5m7-5 7 5M5 13v5m14-5v5M3 18h4m10 0h4M10 8h4",
    file: "M6 3h8l5 5v13H6zM14 3v5h5M9 13h7m-7 4h7",
    check: "m5 12 4 4L19 6",
    users: "M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m6-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm6-7a4 4 0 0 1 0 8m2 3a4 4 0 0 1 3 4v2",
    cloud: "M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19 10a4 4 0 0 1 0 8H7Z",
    gateway: "M8 5 3 12l5 7m8-14 5 7-5 7m-5-7h6",
    person: "M20 21v-2a7 7 0 0 0-14 0v2m7-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
    cube: "m12 3 9 5-9 5-9-5 9-5ZM3 8v9l9 5 9-5V8m-9 5v9",
    cart: "M3 4h2l2.5 11h10L21 8H6m2 11h.01M17 19h.01",
    card: "M3 6h18v13H3zM3 10h18m-14 5h4",
    database: "M12 3c5 0 9 1.3 9 3s-4 3-9 3-9-1.3-9-3 4-3 9-3Zm-9 3v12c0 1.7 4 3 9 3s9-1.3 9-3V6m-18 6c0 1.7 4 3 9 3s9-1.3 9-3",
    cache: "m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5m-18 4 9 5 9-5",
    queue: "M4 5h16v14H4zM8 9h8m-8 3h8m-8 3h5",
    bulb: "M9 18h6m-5 3h4m-2-19a7 7 0 0 0-4 12.7c.5.4 1 1.1 1 1.8h6c0-.7.5-1.4 1-1.8A7 7 0 0 0 12 2Z",
    chevron: "m9 18 6-6-6-6",
    moon: "M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.6 8.6 0 1 0 11 11Z",
  };

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}

const examples = [
  "E-commerce Platform",
  "AI Chat Application",
  "SaaS Project",
  "Real-time Collaboration",
];

const aiAnalysisLimits = {
  requirements: 1_200,
  components: 30,
  connections: 60,
  componentName: 80,
  componentDescription: 120,
  connectionLabel: 60,
  contextCharacters: 6_000,
};

const navigation: { name: string; icon: IconName }[] = [
  { name: "Dashboard", icon: "home" },
  { name: "New Project", icon: "plus" },
  { name: "My Projects", icon: "folder" },
  { name: "Architecture Generator", icon: "sparkles" },
  { name: "Templates", icon: "templates" },
  { name: "Components", icon: "box" },
  { name: "Settings", icon: "settings" },
];

type ProjectSummary = {
  id: string;
  title: string;
  requirements: string;
  created_at: string;
  updated_at: string;
};

type StoredProject = ProjectSummary & {
  definition: DiagramSnapshot;
};

const emptyDiagram: DiagramSnapshot = {
  nodes: [],
  edges: [],
  viewport: { x: 0, y: 0, zoom: 1 },
  flowAnimationEnabled: false,
  components: [],
  connections: [],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#[\da-f]{6}$/i.test(value);
}

function isArchitectureNode(value: unknown): value is ArchitectureNode {
  if (!isRecord(value) || !isRecord(value.position) || !isRecord(value.data)) return false;
  const data = value.data;
  const validIcons = ["users", "cloud", "gateway", "person", "cube", "cart", "card", "database", "cache", "queue", "bell", "lock", "search", "desktop", "server", "shield", "mobile", "globe", "key", "storage", "chart", "logs", "archive", "mail"];
  const validTones = ["violet", "blue", "green", "orange", "red"];
  const validShapes = ["rectangle", "database", "queue", "hexagon", "cloud", "pill", "circle", "diamond", "parallelogram", "document", "square", "ellipse", "rounded"];
  return typeof value.id === "string"
    && value.type === "architecture"
    && typeof value.position.x === "number"
    && Number.isFinite(value.position.x)
    && typeof value.position.y === "number"
    && Number.isFinite(value.position.y)
    && typeof data.title === "string"
    && typeof data.detail === "string"
    && typeof data.icon === "string"
    && validIcons.includes(data.icon)
    && typeof data.tone === "string"
    && validTones.includes(data.tone)
    && (data.shape === undefined || (typeof data.shape === "string" && validShapes.includes(data.shape)))
    && (data.customColor === undefined || isHexColor(data.customColor))
    && (data.customIcon === undefined || typeof data.customIcon === "string");
}

function isArchitectureEdge(value: unknown): value is ArchitectureEdge {
  if (
    !isRecord(value)
    || typeof value.id !== "string"
    || typeof value.source !== "string"
    || typeof value.target !== "string"
    || !isRecord(value.data)
    || typeof value.data.protocol !== "string"
    || (value.label !== undefined && typeof value.label !== "string")
  ) return false;

  const validPathTypes = ["default", "straight", "step", "smoothstep"];
  if (value.type !== undefined && (typeof value.type !== "string" || !validPathTypes.includes(value.type))) {
    return false;
  }
  if (value.style !== undefined) {
    if (!isRecord(value.style)) return false;
    if (value.style.stroke !== undefined && !isHexColor(value.style.stroke)) return false;
    if (
      value.style.strokeWidth !== undefined
      && (typeof value.style.strokeWidth !== "number" || value.style.strokeWidth < 1 || value.style.strokeWidth > 6)
    ) return false;
    if (
      value.style.strokeDasharray !== undefined
      && value.style.strokeDasharray !== "8 5"
      && value.style.strokeDasharray !== "2 4"
    ) return false;
  }
  if (
    value.markerEnd !== undefined
    && typeof value.markerEnd !== "string"
    && (!isRecord(value.markerEnd) || (value.markerEnd.color !== undefined && !isHexColor(value.markerEnd.color)))
  ) return false;
  if (
    value.markerStart !== undefined
    && typeof value.markerStart !== "string"
    && (!isRecord(value.markerStart) || (value.markerStart.color !== undefined && !isHexColor(value.markerStart.color)))
  ) return false;
  if (
    value.data.direction !== undefined
    && !["forward", "reverse", "both", "none"].includes(String(value.data.direction))
  ) return false;
  return true;
}

function isDiagramSnapshot(value: unknown): value is DiagramSnapshot {
  if (!isRecord(value) || !isRecord(value.viewport)) return false;
  return Array.isArray(value.nodes)
    && value.nodes.length <= 500
    && value.nodes.every(isArchitectureNode)
    && Array.isArray(value.edges)
    && value.edges.length <= 1500
    && value.edges.every(isArchitectureEdge)
    && typeof value.viewport.x === "number"
    && Number.isFinite(value.viewport.x)
    && typeof value.viewport.y === "number"
    && Number.isFinite(value.viewport.y)
    && typeof value.viewport.zoom === "number"
    && Number.isFinite(value.viewport.zoom)
    && typeof value.flowAnimationEnabled === "boolean"
    && Array.isArray(value.components)
    && value.components.every((component) =>
      isRecord(component)
      && typeof component.name === "string"
      && typeof component.description === "string",
    )
    && Array.isArray(value.connections)
    && value.connections.every((connection) =>
      isRecord(connection)
      && typeof connection.source === "string"
      && typeof connection.target === "string"
      && typeof connection.label === "string",
    );
}

function isProjectSummary(value: unknown): value is ProjectSummary {
  return isRecord(value)
    && typeof value.id === "string"
    && typeof value.title === "string"
    && typeof value.requirements === "string"
    && typeof value.created_at === "string"
    && typeof value.updated_at === "string";
}

function isStoredProject(value: unknown): value is StoredProject {
  return isRecord(value) && isDiagramSnapshot(value.definition) && isProjectSummary(value);
}

async function projectApi(path: string, init?: RequestInit): Promise<unknown> {
  const response = await apiFetch(path, init);
  if (response.status === 204) return null;

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`The backend returned an invalid response (HTTP ${response.status}).`);
  }
  if (!response.ok) {
    const detail = isRecord(payload) && typeof payload.detail === "string" ? payload.detail : null;
    throw new Error(detail ?? `Project request failed with status ${response.status}.`);
  }
  return payload;
}

function isArchitectureAnalysis(value: unknown): value is ArchitectureAnalysis {
  if (typeof value !== "object" || value === null) return false;
  const result = value as Record<string, unknown>;
  return typeof result.summary === "string"
    && Array.isArray(result.recommendations)
    && result.recommendations.every((item) => typeof item === "string")
    && Array.isArray(result.bottlenecks)
    && result.bottlenecks.every((item) => typeof item === "string");
}

export default function Home() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [showAuthScreen, setShowAuthScreen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [activeTab, setActiveTab] = useState("Architecture Diagram");
  const [notice, setNotice] = useState("");
  const [projectTitle, setProjectTitle] = useState("E-commerce Platform Architecture");
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [projectListOpen, setProjectListOpen] = useState(false);
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [newProjectTitle, setNewProjectTitle] = useState("");
  const [newProjectRequirements, setNewProjectRequirements] = useState("");
  const [projectBusy, setProjectBusy] = useState(false);
  const [projectError, setProjectError] = useState("");
  const [initialDiagram, setInitialDiagram] = useState<DiagramSnapshot>();
  const [diagramRevision, setDiagramRevision] = useState(0);
  const [modelSettings, setModelSettings] = useState<AIModelSettingsValue | null>(null);
  const [modelSettingsOpen, setModelSettingsOpen] = useState(false);
  const [analysis, setAnalysis] = useState<ArchitectureAnalysis | null>(null);
  const [analysisError, setAnalysisError] = useState("");
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const diagramRef = useRef<DiagramSnapshot>(emptyDiagram);
  const updateDiagram = useCallback((diagram: DiagramSnapshot) => {
    diagramRef.current = diagram;
  }, []);

  useEffect(() => {
    const storedTheme = window.localStorage.getItem("ai-arch-designer-theme");
    if (storedTheme === "light" || storedTheme === "dark") setTheme(storedTheme);
  }, []);

  useEffect(() => {
    window.localStorage.setItem("ai-arch-designer-theme", theme);
  }, [theme]);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      try {
        const response = await apiFetch("/api/auth/me");
        if (response.status === 401) {
          if (active) setAuthUser(null);
          return;
        }
        let payload: unknown;
        try {
          payload = await response.json();
        } catch {
          throw new Error(`The server returned an invalid response (HTTP ${response.status}).`);
        }
        if (!response.ok) {
          const detail = isRecord(payload) && typeof payload.detail === "string" ? payload.detail : null;
          throw new Error(detail ?? `Could not restore the sign-in session (HTTP ${response.status}).`);
        }
        if (!isRecord(payload)
          || typeof payload.id !== "string"
          || typeof payload.email !== "string"
          || typeof payload.created_at !== "string") {
          throw new Error("The server returned an invalid account response.");
        }
        if (active) {
          setAuthUser({
            id: payload.id,
            email: payload.email,
            created_at: payload.created_at,
          });
        }
      } catch (error) {
        if (active) {
          setAuthError(error instanceof Error ? error.message : "Could not reach the sign-in service.");
        }
      } finally {
        if (active) setAuthReady(true);
      }
    }
    void restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const refreshProjects = useCallback(async () => {
    setProjectError("");
    try {
      const payload = await projectApi("/api/projects");
      if (!Array.isArray(payload) || !payload.every(isProjectSummary)) {
        throw new Error("The backend returned an invalid project list.");
      }
      setProjects(payload);
    } catch (error) {
      setProjectError(error instanceof Error ? error.message : "Could not load projects.");
    }
  }, []);

  useEffect(() => {
    if (authUser) {
      void refreshProjects();
    } else {
      setProjects([]);
    }
  }, [authUser, refreshProjects]);

  function requireSignIn(message: string) {
    setAuthError("");
    setAuthMessage(message);
    setShowAuthScreen(true);
  }

  function chooseExample(example: string) {
    setPrompt(
      example === "E-commerce Platform"
        ? "A microservices e-commerce platform with payments, user authentication, and order tracking."
        : `A scalable ${example.toLowerCase()} with secure user authentication and reliable data storage.`,
    );
    setNotice("");
  }

  function handleGenerate() {
    setNotice(
      prompt.trim()
        ? "This is a sample preview. AI generation will be connected in a later phase."
        : "Describe your application first, or choose an example below.",
    );
  }

  async function runAnalysis() {
    if (!modelSettings) {
      setModelSettingsOpen(true);
      setNotice("Connect your own AI model before running an analysis.");
      return;
    }

    const diagram = diagramRef.current;
    const contextCharacters = prompt.trim().length
      + diagram.components.reduce((total, component) => total + component.name.length + component.description.length, 0)
      + diagram.connections.reduce((total, connection) => total + connection.source.length + connection.target.length + connection.label.length, 0);
    const withinAnalysisLimits = prompt.trim().length <= aiAnalysisLimits.requirements
      && diagram.components.length <= aiAnalysisLimits.components
      && diagram.connections.length <= aiAnalysisLimits.connections
      && diagram.components.every((component) => (
        component.name.length <= aiAnalysisLimits.componentName
        && component.description.length <= aiAnalysisLimits.componentDescription
      ))
      && diagram.connections.every((connection) => (
        connection.source.length <= aiAnalysisLimits.componentName
        && connection.target.length <= aiAnalysisLimits.componentName
        && connection.label.length <= aiAnalysisLimits.connectionLabel
      ))
      && contextCharacters <= aiAnalysisLimits.contextCharacters;
    if (!withinAnalysisLimits) {
      setAnalysis(null);
      setAnalysisError(
        "This architecture exceeds the analysis limits. Shorten text or keep it within 30 components, 60 connections, and 6,000 context characters.",
      );
      return;
    }

    setAnalysisLoading(true);
    setAnalysisError("");
    setAnalysis(null);
    setNotice("");
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (modelSettings.provider === "openai-compatible") {
        headers.Authorization = `Bearer ${modelSettings.apiKey}`;
      }
      const response = await apiFetch("/api/ai/analyze", {
        method: "POST",
        headers,
        body: JSON.stringify({
          provider: modelSettings.provider,
          base_url: modelSettings.baseUrl,
          model: modelSettings.model,
          requirements: prompt.trim(),
          components: diagram.components,
          connections: diagram.connections,
        }),
      });

      let payload: unknown = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }
      if (!response.ok) {
        const detail = typeof payload === "object" && payload !== null && "detail" in payload
          ? payload.detail
          : null;
        throw new Error(typeof detail === "string" ? detail : `Analysis request failed with status ${response.status}.`);
      }
      if (!isArchitectureAnalysis(payload)) {
        throw new Error("The AI provider returned an invalid analysis response. Check the configured model and try again.");
      }
      setAnalysis(payload);
    } catch (error) {
      setAnalysisError(error instanceof Error ? error.message : "The analysis request failed.");
    } finally {
      setAnalysisLoading(false);
    }
  }

  function openNewProject() {
    if (!authUser) {
      requireSignIn("Sign in to create and save projects. You can continue designing as a guest.");
      return;
    }
    setNewProjectTitle("");
    setNewProjectRequirements("");
    setProjectError("");
    setNewProjectOpen(true);
  }

  async function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = newProjectTitle.trim();
    if (!title) {
      setProjectError("Enter a name for the project.");
      return;
    }
    setProjectBusy(true);
    setProjectError("");
    try {
      const payload = await projectApi("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          requirements: newProjectRequirements.trim(),
          definition: emptyDiagram,
        }),
      });
      if (!isStoredProject(payload)) {
        throw new Error("The backend returned an invalid project.");
      }
      setProjects((current) => [payload, ...current.filter((project) => project.id !== payload.id)]);
      setActiveProjectId(payload.id);
      setProjectTitle(payload.title);
      setPrompt(payload.requirements);
      setInitialDiagram(payload.definition);
      diagramRef.current = payload.definition;
      setDiagramRevision((current) => current + 1);
      setAnalysis(null);
      setAnalysisError("");
      setNewProjectOpen(false);
      setNotice(`Created “${payload.title}”. Add components and save your changes.`);
    } catch (error) {
      setProjectError(error instanceof Error ? error.message : "Could not create the project.");
    } finally {
      setProjectBusy(false);
    }
  }

  async function saveCurrentProject() {
    if (!authUser) {
      requireSignIn("Sign in to save your project. Your current diagram will remain open while you sign in.");
      return;
    }
    const title = projectTitle.trim();
    if (!title) {
      setNotice("Enter a project name before saving.");
      return;
    }
    setProjectBusy(true);
    setNotice("");
    try {
      const payload = {
        title,
        requirements: prompt.trim(),
        definition: diagramRef.current,
      };
      const saved = await projectApi(
        activeProjectId ? `/api/projects/${activeProjectId}` : "/api/projects",
        {
          method: activeProjectId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      if (!isStoredProject(saved)) {
        throw new Error("The backend returned an invalid saved project.");
      }
      setActiveProjectId(saved.id);
      setProjectTitle(saved.title);
      setProjects((current) => [saved, ...current.filter((project) => project.id !== saved.id)]);
      setNotice(`Saved “${saved.title}” to your local project database.`);
    } catch (error) {
      setNotice(error instanceof Error ? `Could not save project: ${error.message}` : "Could not save the project.");
    } finally {
      setProjectBusy(false);
    }
  }

  async function openProject(project: ProjectSummary) {
    setProjectBusy(true);
    setProjectError("");
    try {
      const payload = await projectApi(`/api/projects/${project.id}`);
      if (!isStoredProject(payload)) {
        throw new Error("The saved project contains an invalid diagram.");
      }
      setActiveProjectId(payload.id);
      setProjectTitle(payload.title);
      setPrompt(payload.requirements);
      setInitialDiagram(payload.definition);
      diagramRef.current = payload.definition;
      setDiagramRevision((current) => current + 1);
      setAnalysis(null);
      setAnalysisError("");
      setProjectListOpen(false);
      setNotice(`Opened “${payload.title}”.`);
    } catch (error) {
      setProjectError(error instanceof Error ? error.message : "Could not open the project.");
    } finally {
      setProjectBusy(false);
    }
  }

  async function deleteProject(project: ProjectSummary) {
    if (!window.confirm(`Delete “${project.title}”? This cannot be undone.`)) return;
    setProjectBusy(true);
    setProjectError("");
    try {
      await projectApi(`/api/projects/${project.id}`, { method: "DELETE" });
      setProjects((current) => current.filter((item) => item.id !== project.id));
      if (activeProjectId === project.id) {
        setActiveProjectId(null);
        setProjectTitle("E-commerce Platform Architecture");
        setPrompt("");
        setInitialDiagram(undefined);
        diagramRef.current = emptyDiagram;
        setDiagramRevision((current) => current + 1);
        setAnalysis(null);
        setAnalysisError("");
      }
      setNotice(`Deleted “${project.title}”.`);
    } catch (error) {
      setProjectError(error instanceof Error ? error.message : "Could not delete the project.");
    } finally {
      setProjectBusy(false);
    }
  }

  async function logout() {
    setAuthBusy(true);
    setAuthError("");
    try {
      const response = await apiFetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        throw new Error(`Sign-out failed with status ${response.status}.`);
      }
      setAuthUser(null);
      setProjects([]);
      setActiveProjectId(null);
      setProjectTitle("E-commerce Platform Architecture");
      setPrompt("");
      setInitialDiagram(undefined);
      diagramRef.current = emptyDiagram;
      setDiagramRevision((current) => current + 1);
      setAnalysis(null);
      setAnalysisError("");
      setModelSettings(null);
      setProjectListOpen(false);
      setNewProjectOpen(false);
      setNotice("");
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Could not sign out.");
    } finally {
      setAuthBusy(false);
    }
  }

  if (!authReady) {
    return <main className="auth-loading" aria-label="Checking sign-in session">Loading your workspace…</main>;
  }
  const insightCards = (
    <>
      <section className="insight-card recommendations-card">
        <h3><span className="insight-icon sparkle-icon"><Icon name="sparkles" size={16} /></span> AI Recommendations</h3>
        {analysis?.recommendations.length ? (
          <ul>
          {analysis.recommendations.map((recommendation, index) => (
            <li key={recommendation}>
              <span className={`recommendation-check ${index > 1 ? "green" : ""}`}><Icon name="check" size={13} /></span>
              <span>{recommendation}</span>
            </li>
          ))}
          </ul>
        ) : (
          <p className="insight-empty">
            {analysis ? "No recommendations for this diagram." : "Run Analysis to get recommendations from your selected model."}
          </p>
        )}
        <button
          className="recommendation-action"
          disabled={analysisLoading}
          onClick={() => void runAnalysis()}
        >
          {analysisLoading ? "Analyzing…" : analysis ? "Refresh recommendations" : "Get AI recommendations"}
        </button>
      </section>
    </>
  );

  return (
    <main className="app-shell" data-theme={theme}>
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="AI Arch Designer home">
          <span className="brand-mark"><Icon name="layers" size={20} /></span>
          <span>AI Arch Designer</span>
        </a>

        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map((item, index) => (
            <button
              className={`nav-item ${index === 0 ? "active" : ""}`}
              key={item.name}
              onClick={() => {
                if (item.name === "Settings") {
                  setModelSettingsOpen(true);
                  setNotice("");
                } else if (item.name === "New Project") {
                  openNewProject();
                } else if (item.name === "My Projects") {
                  if (!authUser) {
                    requireSignIn("Sign in to view your saved projects. You can continue designing as a guest.");
                    return;
                  }
                  setProjectListOpen(true);
                  void refreshProjects();
                } else if (index !== 0) {
                  setNotice(`${item.name} will be available in a later phase.`);
                }
              }}
            >
              <Icon name={item.icon} size={17} />
              <span>{item.name}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-tip">
          <div className="tip-heading"><span className="tip-icon"><Icon name="bulb" size={17} /></span> Pro Tip</div>
          <p>Describe your application in natural language, and let AI design the architecture for you.</p>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <nav className="top-links" aria-label="Quick links">
            <button className="top-link selected"><Icon name="home" size={15} /> Home</button>
            <button
              className="top-link"
              onClick={() => {
                if (!authUser) {
                  requireSignIn("Sign in to view your saved projects. You can continue designing as a guest.");
                  return;
                }
                setProjectListOpen(true);
                void refreshProjects();
              }}
            >
              <Icon name="folder" size={15} /> Projects
            </button>
            <button className="top-link" onClick={() => setNotice("Architecture templates will be available in a later phase.")}><Icon name="templates" size={15} /> Templates</button>
            <button className="top-link" onClick={() => setHelpOpen(true)}><Icon name="bulb" size={15} /> Help</button>
          </nav>
          <div className="top-actions">
            <button
              className="icon-button"
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
              title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
              onClick={() => setTheme((current) => current === "light" ? "dark" : "light")}
            >
              <Icon name={theme === "light" ? "moon" : "sun"} size={17} />
            </button>
            <button className="icon-button notification-button" aria-label="Notifications" onClick={() => setNotice("You’re all caught up.")}><Icon name="bell" size={17} /><span /></button>
            {authUser ? (
              <>
                <button className="avatar" aria-label={`Signed in as ${authUser.email}`} title={authUser.email}>
                  {authUser.email.slice(0, 1).toUpperCase()}
                </button>
                <button className="logout-button" disabled={authBusy} onClick={() => void logout()}>
                  {authBusy ? "Signing out…" : "Log out"}
                </button>
              </>
            ) : (
              <button
                className="logout-button"
                onClick={() => {
                  setAuthError("");
                  setAuthMessage("");
                  setShowAuthScreen(true);
                }}
              >
                Sign in
              </button>
            )}
          </div>
        </header>

        <div className="page-content">
          <section className="hero">
            <div className="hero-heading">
              <div>
                <p className="eyebrow">YOUR IDEAS, ARCHITECTED</p>
                <h1>Design Software Architectures with <span>AI</span></h1>
                <p className="hero-copy">Turn your ideas into professional system architecture diagrams, technical designs, and implementation guidance.</p>
              </div>
              <div className="hero-art" aria-hidden="true">
                <div className="art-orbit orbit-one" />
                <div className="art-orbit orbit-two" />
                <div className="art-cloud"><Icon name="cloud" size={35} /></div>
                <div className="art-stack"><Icon name="layers" size={37} /></div>
                <div className="art-ai">AI</div>
                <i className="art-dot dot-one" /><i className="art-dot dot-two" /><i className="art-dot dot-three" />
              </div>
            </div>
            <div className="prompt-row">
              <label className="prompt-box">
                <span className="prompt-sparkle"><Icon name="sparkles" size={18} /></span>
                <textarea
                  aria-label="Describe your application"
                  maxLength={aiAnalysisLimits.requirements}
                  onChange={(event) => {
                    setPrompt(event.target.value);
                    setNotice("");
                  }}
                  placeholder={'Describe your application (e.g., “A microservices e-commerce platform with payments, user auth, and order tracking”)'}
                  value={prompt}
                />
                <span className="character-count">{prompt.length.toLocaleString()} / 1,200</span>
              </label>
              <button className="generate-button" onClick={handleGenerate}>
                <span className="play-icon">▶</span> Generate Architecture
              </button>
            </div>
            <div className="examples-row">
              <span>Examples:</span>
              {examples.map((example) => (
                <button className="example-chip" key={example} onClick={() => chooseExample(example)}>{example}</button>
              ))}
            </div>
          </section>

          <section className="architecture-panel">
            <div className="project-toolbar">
              <div className="project-title">
                <span className="title-icon"><Icon name="layers" size={20} /></span>
                <input
                  className="project-title-input"
                  aria-label="Project name"
                  maxLength={120}
                  value={projectTitle}
                  onChange={(event) => setProjectTitle(event.target.value)}
                />
                <span className="generated-badge">
                  <Icon name="check" size={13} /> {activeProjectId ? "Saved Project" : "Sample Preview"}
                </span>
              </div>
              <div className="toolbar-actions">
                <button className="secondary-button save-button" disabled={projectBusy} onClick={saveCurrentProject}>
                  <Icon name="save" size={15} /> {projectBusy ? "Saving…" : "Save"}
                </button>
                <button className="analysis-button" disabled={analysisLoading} onClick={runAnalysis}>
                  <Icon name="chart" size={15} /> {analysisLoading ? "Analyzing…" : "Run Analysis"}
                </button>
              </div>
            </div>

            <div className="view-tabs" role="tablist" aria-label="Architecture views">
              {[
                { label: "Architecture Diagram", icon: "diagram" as IconName },
                { label: "Components", icon: "box" as IconName },
                { label: "Documentation", icon: "file" as IconName },
              ].map((tab) => (
                <button
                  aria-selected={activeTab === tab.label}
                  className={`view-tab ${activeTab === tab.label ? "active" : ""}`}
                  key={tab.label}
                  onClick={() => setActiveTab(tab.label)}
                  role="tab"
                >
                  <Icon name={tab.icon} size={15} /> {tab.label}
                </button>
              ))}
            </div>

            <div className="editor-mount" hidden={activeTab !== "Architecture Diagram"}>
              <ArchitectureEditor
                key={diagramRevision}
                analysis={analysis}
                analysisError={analysisError}
                analysisLoading={analysisLoading}
                initialDiagram={initialDiagram}
                onDiagramChange={updateDiagram}
              >
                {insightCards}
              </ArchitectureEditor>
            </div>
            {activeTab !== "Architecture Diagram" && (
              <div className="panel-body">
                <div className="diagram-card alternate-view">
                  <div className="alternate-content">
                    <span className="alternate-icon"><Icon name={activeTab === "Components" ? "box" : "file"} size={24} /></span>
                    <h3>{activeTab}</h3>
                    <p>{activeTab === "Components" ? "Services, data stores, and infrastructure in this sample architecture." : "A concise overview of the sample architecture and its design decisions."}</p>
                    {activeTab === "Components" ? (
                      <div className="component-list">
                        {["Users", "CDN", "API Gateway", "User Service", "Product Service", "Order Service", "Payment Service", "PostgreSQL", "Redis", "Message Queue"].map((item) => <span key={item}><Icon name="check" size={13} />{item}</span>)}
                      </div>
                    ) : (
                      <div className="documentation-preview"><strong>Overview</strong><span>A modular e-commerce platform routes client requests through an API gateway to dedicated services.</span><strong>Data &amp; messaging</strong><span>PostgreSQL stores transactional data, Redis supports caching, and a message queue handles asynchronous work.</span></div>
                    )}
                  </div>
                </div>
                <aside className="insights-column">{insightCards}</aside>
              </div>
            )}
          </section>
          {notice && <div className="notice" role="status">{notice}<button aria-label="Dismiss message" onClick={() => setNotice("")}>×</button></div>}
        </div>
      </div>
      {newProjectOpen && (
        <div
          className="project-dialog-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !projectBusy) setNewProjectOpen(false);
          }}
        >
          <section aria-labelledby="new-project-title" aria-modal="true" className="project-dialog" role="dialog">
            <div className="project-dialog-heading">
              <div>
                <p className="eyebrow">START A DESIGN</p>
                <h2 id="new-project-title">Create a new project</h2>
                <p>Save requirements and build an architecture diagram.</p>
              </div>
              <button
                className="settings-close"
                aria-label="Close new project dialog"
                disabled={projectBusy}
                onClick={() => setNewProjectOpen(false)}
              >
                ×
              </button>
            </div>
            <form className="project-dialog-form" onSubmit={createProject}>
              <label>
                Project name
                <input
                  autoFocus
                  maxLength={120}
                  required
                  value={newProjectTitle}
                  onChange={(event) => setNewProjectTitle(event.target.value)}
                  placeholder="e.g. E-commerce Platform"
                />
              </label>
              <label>
                Requirements
                <textarea
                  maxLength={aiAnalysisLimits.requirements}
                  value={newProjectRequirements}
                  onChange={(event) => setNewProjectRequirements(event.target.value)}
                  placeholder="Describe what you’re designing..."
                  rows={4}
                />
              </label>
              {projectError && <p className="project-dialog-error" role="alert">{projectError}</p>}
              <div className="project-dialog-actions">
                <button className="settings-cancel" type="button" disabled={projectBusy} onClick={() => setNewProjectOpen(false)}>Cancel</button>
                <button className="settings-save" type="submit" disabled={projectBusy}>{projectBusy ? "Creating…" : "Create project"}</button>
              </div>
            </form>
          </section>
        </div>
      )}
      {projectListOpen && (
        <div
          className="project-dialog-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !projectBusy) setProjectListOpen(false);
          }}
        >
          <section aria-labelledby="projects-title" aria-modal="true" className="project-dialog projects-dialog" role="dialog">
            <div className="project-dialog-heading">
              <div>
                <p className="eyebrow">YOUR WORKSPACE</p>
                <h2 id="projects-title">My projects</h2>
                <p>Projects are saved in your local SQLite database.</p>
              </div>
              <button
                className="settings-close"
                aria-label="Close projects dialog"
                disabled={projectBusy}
                onClick={() => setProjectListOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="project-list-content">
              {projectError && <p className="project-dialog-error" role="alert">{projectError}</p>}
              {projects.length === 0 && !projectError ? (
                <p className="projects-empty">No saved projects yet. Create one to start saving your work.</p>
              ) : (
                <div className="project-list">
                  {projects.map((project) => (
                    <article className={`project-list-item ${activeProjectId === project.id ? "is-current" : ""}`} key={project.id}>
                      <button className="project-open-button" disabled={projectBusy} onClick={() => void openProject(project)}>
                        <strong>{project.title}</strong>
                        <span>{project.requirements || "No requirements added"}</span>
                        <time dateTime={project.updated_at}>Updated {new Date(project.updated_at).toLocaleString()}</time>
                      </button>
                      <button
                        className="project-delete-button"
                        aria-label={`Delete ${project.title}`}
                        disabled={projectBusy}
                        onClick={() => void deleteProject(project)}
                      >
                        Delete
                      </button>
                    </article>
                  ))}
                </div>
              )}
              <div className="project-dialog-actions">
                <button className="settings-cancel" disabled={projectBusy} onClick={() => setProjectListOpen(false)}>Close</button>
                <button
                  className="settings-save"
                  disabled={projectBusy}
                  onClick={() => {
                    setProjectListOpen(false);
                    openNewProject();
                  }}
                >
                  New project
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
      {helpOpen && (
        <div
          className="project-dialog-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setHelpOpen(false);
          }}
        >
          <section aria-labelledby="help-title" aria-modal="true" className="project-dialog help-dialog" role="dialog">
            <div className="project-dialog-heading">
              <div>
                <p className="eyebrow">AI ARCH DESIGNER GUIDE</p>
                <h2 id="help-title">Help &amp; getting started</h2>
                <p>A quick guide to creating, editing, and saving an architecture.</p>
              </div>
              <button
                className="settings-close"
                aria-label="Close help"
                onClick={() => setHelpOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="help-content">
              <section className="help-section">
                <span className="help-step">01</span>
                <div>
                  <h3>Create an architecture</h3>
                  <p>Describe the system in the prompt and choose <strong>Generate Architecture</strong>. You can also start a project from the sidebar and enter its name and requirements.</p>
                </div>
              </section>
              <section className="help-section">
                <span className="help-step">02</span>
                <div>
                  <h3>Edit the diagram</h3>
                  <p>Open <strong>Components</strong> to add or upload icons, drag components to arrange them, and connect nodes from their handles. Select a node or connector to edit its properties in the left panel, including shape, color, line style, and arrow direction.</p>
                  <p>Use Architecture Chat for supported local diagram edits. Chat commands are applied to the diagram and are not sent to your AI model.</p>
                </div>
              </section>
              <section className="help-section">
                <span className="help-step">03</span>
                <div>
                  <h3>Get AI analysis</h3>
                  <p>Open <strong>Settings</strong> and configure a model you provide before selecting <strong>Run Analysis</strong>. Analysis can summarize the design, suggest improvements, and flag potential bottlenecks.</p>
                </div>
              </section>
              <section className="help-section">
                <span className="help-step">04</span>
                <div>
                  <h3>Save and export</h3>
                  <p>Select <strong>Save</strong> to store the project and its diagram, then reopen it from <strong>Projects</strong>. Use the editor’s <strong>Export</strong> menu for diagram and documentation formats. Turn <strong>Flow</strong> on to include the animated GIF option.</p>
                </div>
              </section>
              <div className="help-actions">
                <button className="settings-cancel" onClick={() => setHelpOpen(false)}>Close</button>
                <button
                  className="settings-save"
                  onClick={() => {
                    setHelpOpen(false);
                    setModelSettingsOpen(true);
                  }}
                >
                  Configure AI model
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
      <AIModelSettings
        open={modelSettingsOpen}
        value={modelSettings}
        onSave={(settings) => {
          setModelSettings(settings);
          setAnalysis(null);
          setAnalysisError("");
          setModelSettingsOpen(false);
          setNotice("Your model settings are active for this tab only; credentials are not persisted.");
        }}
        onClose={() => setModelSettingsOpen(false)}
      />
      {showAuthScreen && !authUser && (
        <div className="auth-entry-overlay">
          <AuthPanel
            initialError={authError}
            initialMessage={authMessage}
            onAuthenticated={(user) => {
              setAuthUser(user);
              setAuthError("");
              setAuthMessage("");
              setShowAuthScreen(false);
            }}
            onContinueAsGuest={() => {
              setAuthError("");
              setAuthMessage("");
              setShowAuthScreen(false);
            }}
          />
        </div>
      )}
    </main>
  );
}
