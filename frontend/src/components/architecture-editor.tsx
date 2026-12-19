"use client";

import { type ChangeEvent, type DragEvent, type FormEvent, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import DOMPurify from "dompurify";
import Image from "next/image";
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  ReactFlowProvider,
  getViewportForBounds,
  useReactFlow,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
  type NodeProps,
  type NodeTypes,
} from "@xyflow/react";
import { toCanvas, toPng, toSvg } from "html-to-image";
import type { ArchitectureAnalysis } from "./ai-model-settings";

type NodeIcon = "users" | "cloud" | "gateway" | "person" | "cube" | "cart" | "card" | "database" | "cache" | "queue" | "bell" | "lock" | "search" | "desktop" | "server" | "shield" | "mobile" | "globe" | "key" | "storage" | "chart" | "logs" | "archive" | "mail";
type NodeTone = "violet" | "blue" | "green" | "orange" | "red";
type NodeShape = "rectangle" | "database" | "queue" | "hexagon" | "cloud" | "pill" | "circle" | "diamond" | "parallelogram" | "document" | "square" | "ellipse" | "rounded";
type EdgePathType = "default" | "straight" | "step" | "smoothstep";
type EdgeLineStyle = "solid" | "dashed" | "dotted";
type EdgeDirection = "forward" | "reverse" | "both" | "none";
export type ArchitectureNodeData = {
  title: string;
  detail: string;
  icon: NodeIcon;
  tone: NodeTone;
  shape?: NodeShape;
  customColor?: string;
  customIcon?: string;
};
export type ArchitectureNode = Node<ArchitectureNodeData, "architecture">;
export type ArchitectureEdge = Edge<{ protocol: string; direction?: EdgeDirection }>;
type ChatMessage = { role: "assistant" | "user"; text: string };
const MAX_CHAT_MESSAGE_LENGTH = 500;
const MAX_CHAT_HISTORY_MESSAGES = 20;
const DEFAULT_EDGE_COLOR = "#59627f";
const nodeToneOptions: { value: NodeTone; label: string; color: string }[] = [
  { value: "violet", label: "Violet", color: "#7049e5" },
  { value: "blue", label: "Blue", color: "#2483dc" },
  { value: "green", label: "Green", color: "#199453" },
  { value: "orange", label: "Orange", color: "#df7912" },
  { value: "red", label: "Red", color: "#de536b" },
];
const nodeShapeOptions: { value: NodeShape; label: string }[] = [
  { value: "rectangle", label: "Rectangle" },
  { value: "hexagon", label: "Hexagon" },
  { value: "database", label: "Database" },
  { value: "queue", label: "Queue" },
  { value: "cloud", label: "Cloud" },
  { value: "pill", label: "Pill" },
  { value: "circle", label: "Circle" },
  { value: "diamond", label: "Diamond" },
  { value: "parallelogram", label: "Parallelogram" },
  { value: "document", label: "Document" },
  { value: "square", label: "Square" },
  { value: "ellipse", label: "Ellipse" },
  { value: "rounded", label: "Rounded rectangle" },
];
const edgePathOptions: { value: EdgePathType; label: string }[] = [
  { value: "smoothstep", label: "Smooth step" },
  { value: "default", label: "Bezier" },
  { value: "step", label: "Step" },
  { value: "straight", label: "Straight" },
];
const edgeLineStyleOptions: { value: EdgeLineStyle; label: string }[] = [
  { value: "solid", label: "Solid" },
  { value: "dashed", label: "Dashed" },
  { value: "dotted", label: "Dotted" },
];
const edgeDirectionOptions: { value: EdgeDirection; label: string }[] = [
  { value: "forward", label: "Forward" },
  { value: "reverse", label: "Reverse" },
  { value: "both", label: "Both directions" },
  { value: "none", label: "No arrow" },
];
export type DiagramViewport = { x: number; y: number; zoom: number };
export type DiagramSnapshot = {
  nodes: ArchitectureNode[];
  edges: ArchitectureEdge[];
  viewport: DiagramViewport;
  flowAnimationEnabled: boolean;
  components: { name: string; description: string }[];
  connections: { source: string; target: string; label: string }[];
};
type ArchitectureComponent = {
  aliases: string[];
  title: string;
  detail: string;
  icon: NodeIcon;
  tone: NodeTone;
  category: string;
  shape?: NodeShape;
  customIcon?: string;
};

const iconPaths: Record<NodeIcon, string> = {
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
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4",
  lock: "M5 11h14v10H5zM8 11V7a4 4 0 1 1 8 0v4",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm6-2 4 4",
  desktop: "M3 4h18v13H3zM8 21h8m-4-4v4",
  server: "M4 4h16v6H4zM4 14h16v6H4zM7 7h.01M7 17h.01m4-10h5m-5 10h5",
  shield: "M12 3 20 6v5c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10V6l8-3Zm-3.5 9 2.3 2.3 4.7-5",
  mobile: "M7 2h10v20H7zM10 5h4m-3 14h2",
  globe: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm-10-10h20m-10-10a15 15 0 0 1 0 20m0-20a15 15 0 0 0 0 20",
  key: "M14 7a5 5 0 1 0-2 4l8 0v3h-3v3h-3v-3h-2",
  storage: "M4 5h16v6H4zM4 13h16v6H4zM8 8h.01M8 16h.01",
  chart: "M4 20V4m0 16h17M8 15l4-4 3 2 5-7",
  logs: "M5 3h12l3 3v15H5zM8 10h8m-8 4h8m-8 4h6",
  archive: "M4 4h16v5H4zM6 9h12v11H6zM10 13h4",
  mail: "M3 5h18v14H3zM3 7l9 7 9-7",
};

function NodeGlyph({ icon, customIcon }: { icon: NodeIcon; customIcon?: string }) {
  if (customIcon) {
    return <Image className="node-custom-icon" src={customIcon} alt="" width={24} height={24} unoptimized />;
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={iconPaths[icon]} />
    </svg>
  );
}

function validHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#[\da-f]{6}$/i.test(value);
}

function getEdgeDirection(connection: ArchitectureEdge): EdgeDirection {
  const hasStartArrow = Boolean(connection.markerStart);
  const hasEndArrow = Boolean(connection.markerEnd);
  if (hasStartArrow && hasEndArrow) return "both";
  if (hasStartArrow) return "reverse";
  if (hasEndArrow) return "forward";
  return connection.data?.direction ?? "none";
}

function getArrowMarker(color: string) {
  return { type: MarkerType.ArrowClosed, color };
}

function ArchitectureNodeView({ data, selected }: NodeProps<ArchitectureNode>) {
  const customColor = validHexColor(data.customColor) ? data.customColor : undefined;
  return (
    <div
      className={`flow-node tone-${data.tone} shape-${data.shape ?? "rectangle"} ${customColor ? "has-custom-color" : ""} ${selected ? "is-selected" : ""}`}
      style={customColor ? {
        borderColor: customColor,
        color: customColor,
        backgroundColor: `color-mix(in srgb, ${customColor} 12%, var(--diagram-node-surface, white))`,
      } : undefined}
    >
      <Handle type="target" position={Position.Top} aria-label={`Connection input for ${data.title}`} />
      <NodeGlyph icon={data.icon} customIcon={data.customIcon} />
      <span className="flow-node-copy">
        <strong>{data.title}</strong>
        <small>{data.detail}</small>
      </span>
      <Handle type="source" position={Position.Bottom} aria-label={`Connection output for ${data.title}`} />
    </div>
  );
}

const nodeTypes: NodeTypes = { architecture: ArchitectureNodeView };

const initialNodes: ArchitectureNode[] = [
  { id: "users", type: "architecture", position: { x: 300, y: 12 }, data: { title: "Users", detail: "Web / Mobile", icon: "users", tone: "violet" } },
  { id: "cdn", type: "architecture", position: { x: 300, y: 104 }, data: { title: "CDN", detail: "Static assets", icon: "cloud", tone: "blue" } },
  { id: "gateway", type: "architecture", position: { x: 300, y: 196 }, data: { title: "API Gateway", detail: "Routing · Auth · Rate limit", icon: "gateway", tone: "violet", shape: "hexagon" } },
  { id: "user-service", type: "architecture", position: { x: 12, y: 302 }, data: { title: "User Service", detail: "Auth · Profile", icon: "person", tone: "blue" } },
  { id: "product-service", type: "architecture", position: { x: 180, y: 302 }, data: { title: "Product Service", detail: "Catalog · Search", icon: "cube", tone: "green" } },
  { id: "order-service", type: "architecture", position: { x: 348, y: 302 }, data: { title: "Order Service", detail: "Orders · Checkout", icon: "cart", tone: "orange" } },
  { id: "payment-service", type: "architecture", position: { x: 516, y: 302 }, data: { title: "Payment Service", detail: "Payments · Refunds", icon: "card", tone: "blue" } },
  { id: "postgres", type: "architecture", position: { x: 96, y: 418 }, data: { title: "PostgreSQL", detail: "Main database", icon: "database", tone: "blue", shape: "database" } },
  { id: "redis", type: "architecture", position: { x: 300, y: 418 }, data: { title: "Redis", detail: "Cache · Sessions", icon: "cache", tone: "red", shape: "database" } },
  { id: "message-queue", type: "architecture", position: { x: 504, y: 418 }, data: { title: "Message Queue", detail: "Events · Async jobs", icon: "queue", tone: "violet", shape: "queue" } },
];

const edge = (source: string, target: string, protocol: string): ArchitectureEdge => ({
  id: `${source}-${target}`,
  source,
  target,
  type: "smoothstep",
  label: protocol,
  data: { protocol },
  markerEnd: { type: MarkerType.ArrowClosed, color: DEFAULT_EDGE_COLOR },
  style: { stroke: DEFAULT_EDGE_COLOR, strokeWidth: 1.8 },
});

const initialEdges: ArchitectureEdge[] = [
  edge("users", "cdn", "HTTPS"),
  edge("cdn", "gateway", "HTTPS"),
  edge("gateway", "user-service", "REST"),
  edge("gateway", "product-service", "REST"),
  edge("gateway", "order-service", "REST"),
  edge("gateway", "payment-service", "REST"),
  edge("user-service", "postgres", "SQL"),
  edge("user-service", "redis", "Cache"),
  edge("product-service", "postgres", "SQL"),
  edge("order-service", "postgres", "SQL"),
  edge("order-service", "redis", "Cache"),
  edge("order-service", "message-queue", "Events"),
  edge("payment-service", "postgres", "SQL"),
];

function getNewNodePosition(nodes: ArchitectureNode[]) {
  const additions = Math.max(0, nodes.length - initialNodes.length);
  const lowestNode = nodes.reduce((lowest, node) => Math.max(lowest, node.position.y), 418);
  return {
    x: 40 + (additions % 4) * 170,
    y: Math.max(510, lowestNode + 86),
  };
}

const componentCatalog: ArchitectureComponent[] = [
  { aliases: ["web frontend", "web application", "web app", "frontend"], title: "Web Application", detail: "Browser client", icon: "desktop", tone: "violet", category: "Applications" },
  { aliases: ["mobile application", "mobile app"], title: "Mobile App", detail: "iOS · Android", icon: "mobile", tone: "violet", category: "Applications" },
  { aliases: ["load balancer", "alb"], title: "Load Balancer", detail: "Traffic distribution", icon: "gateway", tone: "blue", category: "Infrastructure", shape: "hexagon" },
  { aliases: ["web application firewall", "waf"], title: "Web Application Firewall", detail: "Layer 7 threat filtering", icon: "shield", tone: "red", category: "Security" },
  { aliases: ["identity provider", "sso provider", "openid connect"], title: "Identity Provider", detail: "SSO · OAuth · OIDC", icon: "key", tone: "violet", category: "Security" },
  { aliases: ["dns", "domain name system"], title: "DNS", detail: "Domain name resolution", icon: "globe", tone: "blue", category: "Infrastructure" },
  { aliases: ["object storage", "blob storage", "file storage"], title: "Object Storage", detail: "Files · Backups · Assets", icon: "storage", tone: "green", category: "Data", shape: "cloud" },
  { aliases: ["mongodb", "mongo database"], title: "MongoDB", detail: "Document database", icon: "database", tone: "green", category: "Data", shape: "database" },
  { aliases: ["analytics warehouse", "data warehouse"], title: "Analytics Warehouse", detail: "Reporting · BI workloads", icon: "database", tone: "orange", category: "Data", shape: "database" },
  { aliases: ["metrics monitor", "monitoring", "prometheus"], title: "Metrics Monitor", detail: "Metrics · Alerts", icon: "chart", tone: "violet", category: "Operations" },
  { aliases: ["log aggregator", "logging", "logs"], title: "Log Aggregator", detail: "Centralized application logs", icon: "logs", tone: "blue", category: "Operations" },
  { aliases: ["email provider", "smtp"], title: "Email Provider", detail: "Transactional email", icon: "mail", tone: "orange", category: "Services" },
  { aliases: ["backup archive", "archive storage"], title: "Backup Archive", detail: "Long-term retention", icon: "archive", tone: "green", category: "Data", shape: "cloud" },
  { aliases: ["backend service", "backend api"], title: "Backend Service", detail: "Application logic", icon: "server", tone: "blue", category: "Services" },
  { aliases: ["authentication service", "auth service", "identity service"], title: "Auth Service", detail: "Identity · Tokens", icon: "lock", tone: "violet", category: "Services" },
  { aliases: ["notification service", "notifications", "notification"], title: "Notification Service", detail: "Email · Push", icon: "bell", tone: "orange", category: "Services" },
  { aliases: ["search service", "search"], title: "Search Service", detail: "Index · Query", icon: "search", tone: "green", category: "Services" },
  { aliases: ["payment service", "payments"], title: "Payment Service", detail: "Payments · Refunds", icon: "card", tone: "blue", category: "Services" },
  { aliases: ["product service", "products"], title: "Product Service", detail: "Catalog · Search", icon: "cube", tone: "green", category: "Services" },
  { aliases: ["order service", "orders"], title: "Order Service", detail: "Orders · Checkout", icon: "cart", tone: "orange", category: "Services" },
  { aliases: ["user service", "users"], title: "User Service", detail: "Auth · Profile", icon: "person", tone: "blue", category: "Services" },
  { aliases: ["api gateway", "gateway"], title: "API Gateway", detail: "Routing · Auth", icon: "gateway", tone: "violet", category: "Infrastructure" },
  { aliases: ["cdn"], title: "CDN", detail: "Static assets", icon: "cloud", tone: "blue", category: "Infrastructure" },
  { aliases: ["cloud infrastructure", "cloud"], title: "Cloud Infrastructure", detail: "Compute · Networking", icon: "cloud", tone: "violet", category: "Infrastructure" },
  { aliases: ["redis cache", "redis", "cache"], title: "Redis Cache", detail: "Cache · Sessions", icon: "cache", tone: "red", category: "Data" },
  { aliases: ["postgresql", "postgres", "database", "db"], title: "PostgreSQL", detail: "Relational database", icon: "database", tone: "blue", category: "Data" },
  { aliases: ["message queue", "rabbitmq", "kafka", "queue"], title: "Message Queue", detail: "Events · Async jobs", icon: "queue", tone: "violet", category: "Data" },
  { aliases: ["aws cloudfront", "cloudfront"], title: "AWS CloudFront", detail: "Content delivery network", icon: "cloud", tone: "orange", category: "AWS", shape: "cloud" },
  { aliases: ["aws api gateway"], title: "AWS API Gateway", detail: "Managed API routing", icon: "gateway", tone: "orange", category: "AWS", shape: "hexagon" },
  { aliases: ["aws lambda"], title: "AWS Lambda", detail: "Serverless functions", icon: "server", tone: "orange", category: "AWS", shape: "pill" },
  { aliases: ["aws ecs", "aws fargate"], title: "AWS ECS / Fargate", detail: "Managed containers", icon: "server", tone: "orange", category: "AWS" },
  { aliases: ["aws eks"], title: "AWS EKS", detail: "Managed Kubernetes", icon: "server", tone: "orange", category: "AWS", shape: "hexagon" },
  { aliases: ["aws s3"], title: "Amazon S3", detail: "Object storage", icon: "cloud", tone: "green", category: "AWS", shape: "cloud" },
  { aliases: ["aws rds"], title: "Amazon RDS", detail: "Managed relational database", icon: "database", tone: "blue", category: "AWS", shape: "database" },
  { aliases: ["dynamodb", "aws dynamodb"], title: "Amazon DynamoDB", detail: "Managed NoSQL database", icon: "database", tone: "blue", category: "AWS", shape: "database" },
  { aliases: ["aws sqs"], title: "Amazon SQS", detail: "Message queue", icon: "queue", tone: "violet", category: "AWS", shape: "queue" },
  { aliases: ["aws sns"], title: "Amazon SNS", detail: "Pub/sub notifications", icon: "bell", tone: "orange", category: "AWS", shape: "queue" },
  { aliases: ["aws cognito"], title: "Amazon Cognito", detail: "User identity", icon: "lock", tone: "orange", category: "AWS" },
  { aliases: ["azure front door"], title: "Azure Front Door", detail: "Global entry point · CDN", icon: "cloud", tone: "blue", category: "Azure", shape: "cloud" },
  { aliases: ["azure api management"], title: "Azure API Management", detail: "API gateway and policies", icon: "gateway", tone: "blue", category: "Azure", shape: "hexagon" },
  { aliases: ["azure functions"], title: "Azure Functions", detail: "Serverless functions", icon: "server", tone: "blue", category: "Azure", shape: "pill" },
  { aliases: ["azure app service"], title: "Azure App Service", detail: "Managed web applications", icon: "server", tone: "blue", category: "Azure" },
  { aliases: ["azure aks"], title: "Azure Kubernetes Service", detail: "Managed Kubernetes", icon: "server", tone: "blue", category: "Azure", shape: "hexagon" },
  { aliases: ["azure blob storage"], title: "Azure Blob Storage", detail: "Object storage", icon: "cloud", tone: "green", category: "Azure", shape: "cloud" },
  { aliases: ["azure sql"], title: "Azure SQL Database", detail: "Managed relational database", icon: "database", tone: "blue", category: "Azure", shape: "database" },
  { aliases: ["azure cosmos db"], title: "Azure Cosmos DB", detail: "Distributed NoSQL database", icon: "database", tone: "violet", category: "Azure", shape: "database" },
  { aliases: ["azure service bus"], title: "Azure Service Bus", detail: "Message broker", icon: "queue", tone: "violet", category: "Azure", shape: "queue" },
  { aliases: ["microsoft entra id", "azure entra id"], title: "Microsoft Entra ID", detail: "Identity and access", icon: "lock", tone: "violet", category: "Azure" },
  { aliases: ["google cloud cdn", "cloud cdn"], title: "Google Cloud CDN", detail: "Content delivery network", icon: "cloud", tone: "blue", category: "Google Cloud", shape: "cloud" },
  { aliases: ["google cloud api gateway"], title: "Google Cloud API Gateway", detail: "Managed API routing", icon: "gateway", tone: "blue", category: "Google Cloud", shape: "hexagon" },
  { aliases: ["google cloud run"], title: "Google Cloud Run", detail: "Managed containers", icon: "server", tone: "green", category: "Google Cloud" },
  { aliases: ["google cloud functions"], title: "Google Cloud Functions", detail: "Serverless functions", icon: "server", tone: "green", category: "Google Cloud", shape: "pill" },
  { aliases: ["google kubernetes engine", "gke"], title: "Google Kubernetes Engine", detail: "Managed Kubernetes", icon: "server", tone: "blue", category: "Google Cloud", shape: "hexagon" },
  { aliases: ["google cloud storage"], title: "Google Cloud Storage", detail: "Object storage", icon: "cloud", tone: "green", category: "Google Cloud", shape: "cloud" },
  { aliases: ["google cloud sql"], title: "Google Cloud SQL", detail: "Managed relational database", icon: "database", tone: "blue", category: "Google Cloud", shape: "database" },
  { aliases: ["google firestore", "cloud firestore"], title: "Cloud Firestore", detail: "Document database", icon: "database", tone: "orange", category: "Google Cloud", shape: "database" },
  { aliases: ["google pub sub", "google pubsub"], title: "Google Cloud Pub/Sub", detail: "Messaging and events", icon: "queue", tone: "blue", category: "Google Cloud", shape: "queue" },
  { aliases: ["google identity platform"], title: "Google Identity Platform", detail: "Customer identity", icon: "lock", tone: "blue", category: "Google Cloud" },
  { aliases: ["container", "container service"], title: "Container Service", detail: "Packaged application runtime", icon: "server", tone: "blue", category: "Infrastructure", shape: "parallelogram" },
  { aliases: ["service mesh", "istio"], title: "Service Mesh", detail: "Service-to-service traffic", icon: "gateway", tone: "violet", category: "Infrastructure", shape: "hexagon" },
  { aliases: ["firewall", "network firewall"], title: "Network Firewall", detail: "Network traffic filtering", icon: "shield", tone: "red", category: "Security", shape: "hexagon" },
  { aliases: ["secrets manager", "secret store"], title: "Secrets Manager", detail: "Credentials · Certificates · Keys", icon: "key", tone: "orange", category: "Security", shape: "cloud" },
  { aliases: ["data lake"], title: "Data Lake", detail: "Raw and curated datasets", icon: "storage", tone: "green", category: "Data", shape: "cloud" },
  { aliases: ["stream processor", "stream processing"], title: "Stream Processor", detail: "Real-time event processing", icon: "chart", tone: "violet", category: "Data", shape: "parallelogram" },
  { aliases: ["distributed tracing", "tracing"], title: "Tracing Service", detail: "Distributed request traces", icon: "chart", tone: "blue", category: "Operations", shape: "document" },
  { aliases: ["workflow engine", "workflow orchestrator"], title: "Workflow Engine", detail: "Multi-step job orchestration", icon: "queue", tone: "orange", category: "Services", shape: "diamond" },
  { aliases: ["aws application load balancer", "aws alb"], title: "AWS Application Load Balancer", detail: "Layer 7 traffic routing", icon: "gateway", tone: "orange", category: "AWS", shape: "hexagon" },
  { aliases: ["aws aurora"], title: "Amazon Aurora", detail: "Managed relational database", icon: "database", tone: "blue", category: "AWS", shape: "database" },
  { aliases: ["aws elasticache", "amazon elasticache"], title: "Amazon ElastiCache", detail: "Managed in-memory cache", icon: "cache", tone: "red", category: "AWS", shape: "database" },
  { aliases: ["aws eventbridge", "amazon eventbridge"], title: "Amazon EventBridge", detail: "Event bus · Routing rules", icon: "queue", tone: "violet", category: "AWS", shape: "queue" },
  { aliases: ["aws kinesis", "amazon kinesis"], title: "Amazon Kinesis", detail: "Real-time data streams", icon: "chart", tone: "orange", category: "AWS", shape: "parallelogram" },
  { aliases: ["aws step functions"], title: "AWS Step Functions", detail: "Workflow orchestration", icon: "queue", tone: "violet", category: "AWS", shape: "diamond" },
  { aliases: ["aws cloudwatch"], title: "Amazon CloudWatch", detail: "Metrics · Logs · Alarms", icon: "chart", tone: "orange", category: "AWS", shape: "document" },
  { aliases: ["aws route 53", "route 53"], title: "Amazon Route 53", detail: "DNS · Health checks", icon: "globe", tone: "orange", category: "AWS" },
  { aliases: ["azure application gateway"], title: "Azure Application Gateway", detail: "Web traffic load balancing", icon: "gateway", tone: "blue", category: "Azure", shape: "hexagon" },
  { aliases: ["azure key vault"], title: "Azure Key Vault", detail: "Secrets · Keys · Certificates", icon: "key", tone: "violet", category: "Azure", shape: "cloud" },
  { aliases: ["azure event grid"], title: "Azure Event Grid", detail: "Event routing and delivery", icon: "queue", tone: "violet", category: "Azure", shape: "queue" },
  { aliases: ["azure event hubs"], title: "Azure Event Hubs", detail: "Real-time event streaming", icon: "chart", tone: "blue", category: "Azure", shape: "parallelogram" },
  { aliases: ["azure monitor"], title: "Azure Monitor", detail: "Metrics · Logs · Alerts", icon: "chart", tone: "blue", category: "Azure", shape: "document" },
  { aliases: ["azure container registry", "acr"], title: "Azure Container Registry", detail: "Private container images", icon: "archive", tone: "blue", category: "Azure", shape: "parallelogram" },
  { aliases: ["google cloud load balancer", "gcp load balancer"], title: "Google Cloud Load Balancing", detail: "Global traffic distribution", icon: "gateway", tone: "blue", category: "Google Cloud", shape: "hexagon" },
  { aliases: ["google bigquery", "bigquery"], title: "BigQuery", detail: "Serverless data warehouse", icon: "database", tone: "blue", category: "Google Cloud", shape: "database" },
  { aliases: ["google secret manager"], title: "Google Secret Manager", detail: "Secrets and credentials", icon: "key", tone: "green", category: "Google Cloud", shape: "cloud" },
  { aliases: ["google cloud monitoring"], title: "Google Cloud Monitoring", detail: "Metrics · Dashboards · Alerts", icon: "chart", tone: "blue", category: "Google Cloud", shape: "document" },
];

const shapeCatalog: ArchitectureComponent[] = nodeShapeOptions.map(({ value, label }) => ({
  aliases: [],
  title: label,
  detail: `${label} architecture node`,
  icon: value === "database" ? "database" : value === "queue" ? "queue" : value === "cloud" ? "cloud" : "cube",
  tone: "violet",
  category: "Shapes",
  shape: value,
}));

type ExportFormat = "png" | "svg" | "pdf" | "json" | "mermaid" | "markdown" | "gif";
const exportOptions: { format: ExportFormat; label: string; description: string }[] = [
  { format: "png", label: "PNG image", description: "Raster image" },
  { format: "svg", label: "SVG image", description: "Scalable vector image" },
  { format: "pdf", label: "PDF document", description: "Printable diagram" },
  { format: "json", label: "JSON definition", description: "Editable nodes and connections" },
  { format: "mermaid", label: "Mermaid source", description: "Text-based flowchart" },
  { format: "markdown", label: "Markdown documentation", description: "Components and connections" },
];

function downloadBlob(content: BlobPart, filename: string, mimeType: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function exportAnimatedGif(
  flowElement: HTMLElement,
  filter: (element: HTMLElement) => boolean,
) {
  const paths = Array.from(flowElement.querySelectorAll<SVGPathElement>(".react-flow__edge-path"))
    .flatMap((path) => {
      const matrix = path.getScreenCTM();
      const length = path.getTotalLength();
      return matrix && length > 0 ? [{ path, matrix, length }] : [];
    });
  if (!paths.length) {
    throw new Error("Add at least one connection before exporting animated flow.");
  }

  const { GIFEncoder, applyPalette, quantize } = await import("gifenc");
  const pixelRatio = 1;
  const background = await toCanvas(flowElement, {
    backgroundColor: "#ffffff",
    pixelRatio,
    filter,
  });
  const frameCanvas = document.createElement("canvas");
  frameCanvas.width = background.width;
  frameCanvas.height = background.height;
  const context = frameCanvas.getContext("2d", { alpha: false, willReadFrequently: true });
  if (!context) throw new Error("Could not prepare the animated video canvas.");

  const bounds = flowElement.getBoundingClientRect();
  const frameCount = 30;
  let palette: number[][] = [];
  const drawFrame = (frame: number) => {
    context.drawImage(background, 0, 0);
    const phase = frame / frameCount;
    for (const { path, matrix, length } of paths) {
      for (let trail = 0; trail < 3; trail += 1) {
        const progress = (phase - trail * 0.045 + 1) % 1;
        const point = path.getPointAtLength(length * progress);
        const screenX = matrix.a * point.x + matrix.c * point.y + matrix.e;
        const screenY = matrix.b * point.x + matrix.d * point.y + matrix.f;
        const x = (screenX - bounds.left) * pixelRatio;
        const y = (screenY - bounds.top) * pixelRatio;
        context.beginPath();
        context.arc(x, y, (trail === 0 ? 5 : 3.5) * pixelRatio, 0, Math.PI * 2);
        context.fillStyle = trail === 0 ? "#654ce8" : "rgba(101, 76, 232, 0.62)";
        context.shadowColor = "rgba(101, 76, 232, 0.55)";
        context.shadowBlur = 9 * pixelRatio;
        context.fill();
      }
    }
    context.shadowBlur = 0;
  };

  const gif = GIFEncoder();
  for (let frame = 0; frame < frameCount; frame += 1) {
    drawFrame(frame);
    const pixels = context.getImageData(0, 0, background.width, background.height).data;
    if (frame === 0) palette = quantize(pixels, 256);
    gif.writeFrame(applyPalette(pixels, palette), background.width, background.height, {
      palette: frame === 0 ? palette : undefined,
      delay: 100,
      repeat: frame === 0 ? 0 : undefined,
    });
    await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
  }
  gif.finish();
  const bytes = gif.bytes();
  if (!bytes.length) throw new Error("The animated diagram could not be encoded.");
  const output = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(output).set(bytes);
  downloadBlob(output, "architecture-diagram-flow.gif", "image/gif");
}

function escapeDiagramText(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\|/g, "&#124;")
    .replace(/\r?\n/g, " ");
}

function makeMermaidDiagram(nodes: ArchitectureNode[], edges: ArchitectureEdge[]) {
  const ids = new Map(nodes.map((node, index) => [node.id, `component${index + 1}`]));
  const definitions = nodes.map((node) => {
    const description = node.data.detail ? `<br/>${escapeDiagramText(node.data.detail)}` : "";
    return `  ${ids.get(node.id)}["${escapeDiagramText(node.data.title)}${description}"]`;
  });
  const connections = edges.flatMap((connection) => {
    const source = ids.get(connection.source);
    const target = ids.get(connection.target);
    if (!source || !target) return [];
    const label = connection.data?.protocol ?? "";
    const edgeDirection = getEdgeDirection(connection);
    if (edgeDirection === "reverse") {
      return [`  ${target} -->${label ? `|${escapeDiagramText(label)}|` : ""} ${source}`];
    }
    const operator = edgeDirection === "both" ? "<-->" : edgeDirection === "none" ? "---" : "-->";
    return [`  ${source} ${operator}${label ? `|${escapeDiagramText(label)}|` : ""} ${target}`];
  });
  return ["flowchart LR", ...definitions, ...connections].join("\n");
}

function makeMarkdownDocument(nodes: ArchitectureNode[], edges: ArchitectureEdge[]) {
  const escapeCell = (value: string) => value.replace(/\|/g, "\\|").replace(/\r?\n/g, "<br>");
  const labels = new Map(nodes.map((node) => [node.id, node.data.title]));
  const components = nodes.map((node) =>
    `| ${escapeCell(node.data.title)} | ${escapeCell(node.data.detail)} |`,
  );
  const connections = edges.flatMap((connection) => {
    const source = labels.get(connection.source);
    const target = labels.get(connection.target);
    const direction = getEdgeDirection(connection);
    return source && target
      ? [`| ${escapeCell(source)} | ${escapeCell(target)} | ${direction} | ${escapeCell(connection.data?.protocol ?? "")} |`]
      : [];
  });
  return [
    "# Architecture Diagram",
    "",
    "## Components",
    "",
    "| Component | Description |",
    "| --- | --- |",
    ...components,
    "",
    "## Connections",
    "",
    "| Source | Destination | Direction | Protocol / Label |",
    "| --- | --- | --- | --- |",
    ...connections,
    "",
  ].join("\n");
}

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function resolveNode(value: string, nodes: ArchitectureNode[]) {
  const phrase = normalize(value);
  const exactMatch = nodes.find((node) => normalize(node.data.title) === phrase);
  if (exactMatch) return exactMatch;
  const aliases = componentCatalog
    .flatMap((component) => component.aliases.map((alias) => ({ alias, title: component.title })))
    .sort((left, right) => right.alias.length - left.alias.length);
  const alias = aliases.find((candidate) => phrase.includes(normalize(candidate.alias)));
  const target = normalize(alias?.title ?? phrase);
  return nodes.find((node) => {
    const title = normalize(node.data.title);
    return title === target || title.includes(target) || target.includes(title);
  });
}

function getComponentFromRequest(request: string) {
  const normalized = normalize(request);
  return componentCatalog.find((component) =>
    component.aliases.some((alias) => normalized.includes(normalize(alias))),
  );
}

function makeNodeId(title: string, nodes: ArchitectureNode[]) {
  const base = normalize(title).replace(/\s+/g, "-") || "component";
  let suffix = nodes.length + 1;
  let id = `${base}-${suffix}`;
  while (nodes.some((node) => node.id === id)) {
    suffix += 1;
    id = `${base}-${suffix}`;
  }
  return id;
}

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("The selected icon could not be read."));
    };
    reader.onerror = () => reject(new Error("The selected icon could not be read."));
    reader.readAsDataURL(file);
  });
}

function ArchitectureEditorContent({
  children,
  analysis,
  analysisError,
  analysisLoading,
  initialDiagram,
  onDiagramChange,
}: {
  children: ReactNode;
  analysis: ArchitectureAnalysis | null;
  analysisError: string;
  analysisLoading: boolean;
  initialDiagram?: DiagramSnapshot;
  onDiagramChange: (diagram: DiagramSnapshot) => void;
}) {
  const reactFlow = useReactFlow<ArchitectureNode, ArchitectureEdge>();
  const [nodes, setNodes] = useState<ArchitectureNode[]>(initialDiagram?.nodes ?? initialNodes);
  const [edges, setEdges] = useState<ArchitectureEdge[]>(initialDiagram?.edges ?? initialEdges);
  const [viewport, setViewport] = useState<DiagramViewport>(initialDiagram?.viewport ?? { x: 0, y: 0, zoom: 1 });
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Describe a diagram change and I’ll apply it. Try “Add a Redis cache connected to Product Service” or “Connect Order Service to Message Queue.”",
    },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteSearch, setPaletteSearch] = useState("");
  const [customComponents, setCustomComponents] = useState<ArchitectureComponent[]>([]);
  const [collapsedPaletteGroups, setCollapsedPaletteGroups] = useState<Record<string, boolean>>({});
  const [uploadError, setUploadError] = useState("");
  const [flowAnimationEnabled, setFlowAnimationEnabled] = useState(initialDiagram?.flowAnimationEnabled ?? false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(null);
  const [exportError, setExportError] = useState("");
  const flowCanvasRef = useRef<HTMLDivElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const onNodesChange = useCallback((changes: NodeChange<ArchitectureNode>[]) => {
    setNodes((current) => applyNodeChanges(changes, current));
    const removedIds = new Set(changes.filter((change) => change.type === "remove").map((change) => change.id));
    if (removedIds.size > 0) {
      setEdges((current) => current.filter((connection) => !removedIds.has(connection.source) && !removedIds.has(connection.target)));
      setSelectedNodeId((current) => current && removedIds.has(current) ? null : current);
    }
  }, []);

  const onEdgesChange = useCallback((changes: EdgeChange<ArchitectureEdge>[]) => {
    setEdges((current) => applyEdgeChanges(changes, current));
  }, []);

  const onConnect = useCallback((connection: Connection) => {
    if (!connection.source || !connection.target || connection.source === connection.target) return;
    setEdges((current) => addEdge(
      {
        ...connection,
        id: `${connection.source}-${connection.target}-${Date.now()}`,
        type: "smoothstep",
        label: "Connection",
        data: { protocol: "Connection" },
        markerEnd: { type: MarkerType.ArrowClosed, color: DEFAULT_EDGE_COLOR },
        style: { stroke: DEFAULT_EDGE_COLOR, strokeWidth: 1.8 },
      },
      current,
    ));
  }, []);

  function addComponent(component: ArchitectureComponent, position = getNewNodePosition(nodes)) {
    const id = makeNodeId(component.title, nodes);
    const node: ArchitectureNode = {
      id,
      type: "architecture",
      position,
      data: {
        title: component.title,
        detail: component.detail,
        icon: component.icon,
        tone: component.tone,
        shape: component.shape,
        customIcon: component.customIcon,
      },
    };
    setNodes((current) => [...current, node]);
    setSelectedNodeId(id);
    setSelectedEdgeId(null);
    reactFlow.setCenter(node.position.x + 77, node.position.y + 27, { zoom: 0.75, duration: 350 });
  }

  async function handleIconUpload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    setUploadError("");
    if (!file) return;
    if (file.size > 1_048_576) {
      setUploadError("Icon files must be 1 MB or smaller.");
      return;
    }

    try {
      let customIcon: string;
      if (file.type === "image/svg+xml") {
        const sanitizedSvg = DOMPurify.sanitize(await file.text(), {
          USE_PROFILES: { svg: true, svgFilters: true },
        });
        if (!/<svg\b/i.test(sanitizedSvg)) {
          setUploadError("That file doesn’t contain a valid SVG icon.");
          return;
        }
        customIcon = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sanitizedSvg)}`;
      } else if (["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
        customIcon = await readAsDataUrl(file);
      } else {
        setUploadError("Use an SVG, PNG, JPG, or WebP image.");
        return;
      }

      const baseTitle = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim().slice(0, 40) || "Uploaded icon";
      const duplicateCount = customComponents.filter((component) => component.title.startsWith(baseTitle)).length;
      const title = duplicateCount ? `${baseTitle} ${duplicateCount + 1}` : baseTitle;
      setCustomComponents((current) => [
        ...current,
        {
          aliases: [title],
          title,
          detail: "Custom icon",
          icon: "cube",
          tone: "violet",
          category: "Custom icons",
          customIcon,
        },
      ]);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "The icon file could not be processed.");
    }
  }

  function handlePaletteDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const title = event.dataTransfer.getData("application/x-ai-arch-component");
    const component = [...componentCatalog, ...customComponents, ...shapeCatalog].find((item) => item.title === title);
    if (!component) {
      setUploadError("Couldn’t read that component. Choose it from the library and try again.");
      return;
    }
    addComponent(component, reactFlow.screenToFlowPosition({ x: event.clientX, y: event.clientY }));
    setPaletteOpen(false);
  }

  function updateNode(id: string, updates: Partial<ArchitectureNodeData>) {
    setNodes((current) => current.map((node) =>
      node.id === id ? { ...node, data: { ...node.data, ...updates } } : node,
    ));
  }

  function deleteSelectedNode() {
    if (!selectedNodeId) return;
    const removedId = selectedNodeId;
    setNodes((current) => current.filter((node) => node.id !== removedId));
    setEdges((current) => current.filter((connection) => connection.source !== removedId && connection.target !== removedId));
    setSelectedNodeId(null);
  }

  function deleteSelectedEdge() {
    if (!selectedEdgeId) return;
    setEdges((current) => current.filter((connection) => connection.id !== selectedEdgeId));
    setSelectedEdgeId(null);
  }

  function updateProtocol(edgeId: string, protocol: string) {
    setEdges((current) => current.map((connection) =>
      connection.id === edgeId
        ? { ...connection, label: protocol, data: { protocol } }
        : connection,
    ));
  }

  function updateEdgeColor(edgeId: string, color: string) {
    setEdges((current) => current.map((connection) => {
      if (connection.id !== edgeId) return connection;
      const direction = getEdgeDirection(connection);
      return {
        ...connection,
        style: { ...connection.style, stroke: color },
        markerStart: direction === "reverse" || direction === "both" ? getArrowMarker(color) : undefined,
        markerEnd: direction === "forward" || direction === "both" ? getArrowMarker(color) : undefined,
      };
    }));
  }

  function updateEdgeLineStyle(edgeId: string, lineStyle: EdgeLineStyle) {
    const strokeDasharray = lineStyle === "dashed"
      ? "8 5"
      : lineStyle === "dotted"
        ? "2 4"
        : undefined;
    setEdges((current) => current.map((connection) => connection.id === edgeId
      ? { ...connection, style: { ...connection.style, strokeDasharray } }
      : connection));
  }

  function updateEdgeWidth(edgeId: string, width: number) {
    setEdges((current) => current.map((connection) => connection.id === edgeId
      ? { ...connection, style: { ...connection.style, strokeWidth: width } }
      : connection));
  }

  function updateEdgePath(edgeId: string, path: EdgePathType) {
    setEdges((current) => current.map((connection) => connection.id === edgeId
      ? { ...connection, type: path }
      : connection));
  }

  function updateEdgeDirection(edgeId: string, direction: EdgeDirection) {
    setEdges((current) => current.map((connection) => {
      if (connection.id !== edgeId) return connection;
      const color = validHexColor(connection.style?.stroke)
        ? connection.style.stroke
        : DEFAULT_EDGE_COLOR;
      return {
        ...connection,
        data: { protocol: connection.data?.protocol ?? "", direction },
        markerStart: direction === "reverse" || direction === "both" ? getArrowMarker(color) : undefined,
        markerEnd: direction === "forward" || direction === "both" ? getArrowMarker(color) : undefined,
      };
    }));
  }

  async function handleExport(format: ExportFormat) {
    setExportMenuOpen(false);
    setExportError("");
    setExportingFormat(format);
    try {
      if (format === "json") {
        const definition = {
          format: "AI Arch Designer",
          version: 1,
          exportedAt: new Date().toISOString(),
          ...reactFlow.toObject(),
        };
        downloadBlob(JSON.stringify(definition, null, 2), "architecture-diagram.json", "application/json;charset=utf-8");
        return;
      }
      if (format === "mermaid") {
        downloadBlob(makeMermaidDiagram(nodes, edges), "architecture-diagram.mmd", "text/plain;charset=utf-8");
        return;
      }
      if (format === "markdown") {
        downloadBlob(makeMarkdownDocument(nodes, edges), "architecture-documentation.md", "text/markdown;charset=utf-8");
        return;
      }

      const flowElement = flowCanvasRef.current?.querySelector<HTMLElement>(".react-flow");
      if (!flowElement) {
        throw new Error("The architecture canvas is not ready to export.");
      }

      const { width, height } = flowElement.getBoundingClientRect();
      if (!width || !height) {
        throw new Error("The architecture canvas has no visible size. Open the diagram tab and try again.");
      }

      const previousViewport = reactFlow.getViewport();
      const bounds = reactFlow.getNodesBounds(nodes);
      const exportViewport = getViewportForBounds(bounds, width, height, 0.1, 1.5, 0.15);
      try {
        await reactFlow.setViewport(exportViewport, { duration: 0 });
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        });

        const imageOptions = {
          backgroundColor: "#ffffff",
          pixelRatio: 2,
          filter: (element: HTMLElement) => {
            if (!(element instanceof HTMLElement)) return true;
            return !element.classList.contains("react-flow__controls")
              && !element.classList.contains("react-flow__attribution");
          },
        };
        if (format === "gif") {
          if (!flowAnimationEnabled) {
            throw new Error("Turn Flow On before exporting an animated diagram.");
          }
          await exportAnimatedGif(flowElement, imageOptions.filter);
          return;
        }
        if (format === "svg") {
          const svg = await toSvg(flowElement, imageOptions);
          downloadBlob(await (await fetch(svg)).blob(), "architecture-diagram.svg", "image/svg+xml");
        } else {
          const png = await toPng(flowElement, imageOptions);
          if (format === "png") {
            downloadBlob(await (await fetch(png)).blob(), "architecture-diagram.png", "image/png");
          } else {
            const { jsPDF } = await import("jspdf");
            const pageWidth = width * 0.75;
            const pageHeight = height * 0.75;
            const pdf = new jsPDF({
              orientation: width > height ? "landscape" : "portrait",
              unit: "pt",
              format: [pageWidth, pageHeight],
            });
            pdf.addImage(png, "PNG", 0, 0, pageWidth, pageHeight);
            pdf.save("architecture-diagram.pdf");
          }
        }
      } finally {
        await reactFlow.setViewport(previousViewport, { duration: 0 });
      }
    } catch (error) {
      setExportError(error instanceof Error ? error.message : "The diagram could not be exported.");
      setExportMenuOpen(true);
    } finally {
      setExportingFormat(null);
    }
  }

  function submitChat(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const request = chatInput.trim();
    if (!request) return;
    if (request.length > MAX_CHAT_MESSAGE_LENGTH) {
      reply(`Keep each local diagram command under ${MAX_CHAT_MESSAGE_LENGTH} characters.`);
      return;
    }
    setMessages((current) => [
      ...current,
      { role: "user" as const, text: request },
    ].slice(-MAX_CHAT_HISTORY_MESSAGES));
    setChatInput("");
    applyChatRequest(request);
  }

  function applyChatRequest(request: string) {
    const currentNodes = nodes;
    const currentEdges = edges;
    const rename = request.match(/\brename\s+(.+?)\s+to\s+(.+?)[.!?]*$/i);

    if (rename) {
      const target = resolveNode(rename[1], currentNodes);
      if (!target) {
        reply("I couldn’t find that component. Use its visible name, such as “Rename Order Service to Checkout Service.”");
        return;
      }
      const title = rename[2].trim().replace(/[.!?]+$/, "");
      if (title.length > 80) {
        reply("Component names must be 80 characters or fewer.");
        return;
      }
      updateNode(target.id, { title });
      reply(`Renamed ${target.data.title} to ${title}. Its connections remain intact.`);
      return;
    }

    if (/\b(remove|delete)\b/i.test(request)) {
      const target = resolveNode(request, currentNodes);
      if (!target) {
        reply("I couldn’t identify a component to remove. Include its name, for example “Remove the CDN.”");
        return;
      }
      setNodes((current) => current.filter((node) => node.id !== target.id));
      setEdges((current) => current.filter((connection) => connection.source !== target.id && connection.target !== target.id));
      setSelectedNodeId(null);
      reply(`Removed ${target.data.title} and its incoming and outgoing connections.`);
      return;
    }

    if (/\b(connect|link)\b/i.test(request) && !/\b(add|create|insert|introduce)\b/i.test(request)) {
      const match = request.match(/\b(?:connect|link)\s+(?:the\s+)?(.+?)\s+(?:to|with)\s+(?:the\s+)?(.+?)[.!?]*$/i);
      if (!match) {
        reply("Specify both ends, for example “Connect Order Service to Message Queue.”");
        return;
      }
      const source = resolveNode(match[1], currentNodes);
      const target = resolveNode(match[2], currentNodes);
      if (!source || !target) {
        reply("I couldn’t match both components. Use their visible diagram names as the connection source and destination.");
        return;
      }
      if (source.id === target.id) {
        reply("A component can’t connect to itself. Choose two different nodes.");
        return;
      }
      if (currentEdges.some((connection) => connection.source === source.id && connection.target === target.id)) {
        reply(`${source.data.title} is already connected to ${target.data.title}.`);
        return;
      }
      const protocol = /\b(event|async|queue|kafka|rabbitmq)\b/i.test(request) ? "Events" : "REST";
      setEdges((current) => [...current, edge(source.id, target.id, protocol)]);
      setSelectedEdgeId(null);
      reply(`Connected ${source.data.title} → ${target.data.title} (${protocol}). The arrow shows the direction of flow.`);
      return;
    }

    if (/\b(add|create|insert|introduce)\b/i.test(request)) {
      const componentRequest = request.match(/\b(?:add|create|insert|introduce)\s+(.+?)(?:\s+connect(?:ed)?\s+to\s+|\s+connect\s+it\s+to\s+|\s+between\s+|$)/i)?.[1] ?? request;
      const component = getComponentFromRequest(componentRequest);
      if (!component) {
        reply("I can add common components such as a cache, database, queue, CDN, API gateway, auth, notification, or search service.");
        return;
      }
      const existing = resolveNode(component.title, currentNodes);
      if (existing) {
        const connectTo = request.match(/\bconnect(?:ed)?(?:\s+it)?\s+to\s+(.+?)[.!?]*$/i);
        const target = connectTo ? resolveNode(connectTo[1], currentNodes) : undefined;
        if (target && target.id !== existing.id) {
          if (currentEdges.some((connection) => connection.source === existing.id && connection.target === target.id)) {
            reply(`${existing.data.title} is already connected to ${target.data.title}.`);
          } else {
            const protocol = component.category === "Data" ? "Cache" : "REST";
            setEdges((current) => [...current, edge(existing.id, target.id, protocol)]);
            reply(`Connected the existing ${existing.data.title} to ${target.data.title} (${protocol}).`);
          }
          return;
        }
        reply(`${existing.data.title} is already on the diagram. Select it to edit it or ask me to connect it to another component.`);
        return;
      }
      const id = makeNodeId(component.title, currentNodes);
      const newNode: ArchitectureNode = {
        id,
        type: "architecture",
        position: getNewNodePosition(currentNodes),
        data: {
          title: component.title,
          detail: component.detail,
          icon: component.icon,
          tone: component.tone,
          shape: component.shape,
        },
      };
      setNodes((current) => [...current, newNode]);
      setSelectedNodeId(id);
      setSelectedEdgeId(null);
      reactFlow.setCenter(newNode.position.x + 77, newNode.position.y + 27, { zoom: 0.75, duration: 350 });

      const connectTo = request.match(/\bconnect(?:ed)?(?:\s+it)?\s+to\s+(.+?)[.!?]*$/i);
      const between = request.match(/\bbetween\s+(.+?)\s+and\s+(.+?)[.!?]*$/i);
      if (connectTo) {
        const target = resolveNode(connectTo[1], currentNodes);
        if (target) {
          setEdges((current) => [...current, edge(id, target.id, "REST")]);
          reply(`Added ${component.title} and connected it to ${target.data.title}. You can drag the node to reposition it.`);
          return;
        }
      }
      if (between) {
        const first = resolveNode(between[1], currentNodes);
        const second = resolveNode(between[2], currentNodes);
        if (first && second) {
          setEdges((current) => [...current, edge(first.id, id, "REST"), edge(id, second.id, "REST")]);
          reply(`Added ${component.title} between ${first.data.title} and ${second.data.title}, with arrows showing the flow.`);
          return;
        }
      }
      reply(`Added ${component.title}. Select and drag it to position it, or ask me to connect it to another component.`);
      return;
    }

    reply("I can add or remove components, rename a node, or connect two components. For example: “Add a Redis cache between Order Service and PostgreSQL.”");
  }

  function reply(text: string) {
    setMessages((current) => [
      ...current,
      { role: "assistant" as const, text },
    ].slice(-MAX_CHAT_HISTORY_MESSAGES));
  }

  const selectedNode = nodes.find((node) => node.id === selectedNodeId);
  const selectedEdge = edges.find((connection) => connection.id === selectedEdgeId);
  const edgeSource = selectedEdge ? nodes.find((node) => node.id === selectedEdge.source)?.data.title : "";
  const edgeTarget = selectedEdge ? nodes.find((node) => node.id === selectedEdge.target)?.data.title : "";
  const selectedNodeColor = selectedNode
    ? validHexColor(selectedNode.data.customColor)
      ? selectedNode.data.customColor
      : nodeToneOptions.find(({ value }) => value === selectedNode.data.tone)?.color ?? nodeToneOptions[0].color
    : nodeToneOptions[0].color;
  const selectedEdgeColor = selectedEdge && validHexColor(selectedEdge.style?.stroke)
    ? selectedEdge.style.stroke
    : DEFAULT_EDGE_COLOR;
  const selectedEdgePath = edgePathOptions.find(({ value }) => value === selectedEdge?.type)?.value ?? "smoothstep";
  const selectedEdgeLineStyle = selectedEdge?.style?.strokeDasharray === "8 5"
    ? "dashed"
    : selectedEdge?.style?.strokeDasharray === "2 4"
      ? "dotted"
      : "solid";
  const selectedEdgeDirection = selectedEdge ? getEdgeDirection(selectedEdge) : "forward";
  const selectedEdgeWidth = Math.min(6, Math.max(1, Number(selectedEdge?.style?.strokeWidth ?? 1.8)));
  const filteredComponents = [...componentCatalog, ...customComponents].filter((component) =>
    `${component.title} ${component.detail} ${component.category}`.toLowerCase().includes(paletteSearch.toLowerCase()),
  );
  const filteredShapes = shapeCatalog.filter((shape) =>
    `${shape.title} ${shape.detail}`.toLowerCase().includes(paletteSearch.toLowerCase()),
  );
  const shapesCollapsed = collapsedPaletteGroups.Shapes ?? !paletteSearch.trim();
  const componentGroups = filteredComponents.reduce<Record<string, ArchitectureComponent[]>>((groups, component) => {
    groups[component.category] ??= [];
    groups[component.category].push(component);
    return groups;
  }, {});

  function renderPropertiesSidebar() {
    return (
      <section className="insight-card selection-card properties-sidebar" aria-label="Component and connector properties">
        <h3 className="properties-heading">
          <span>Properties</span>
          {(selectedNode || selectedEdge) && (
            <button
              aria-label="Clear selection"
              className="properties-clear"
              onClick={() => {
                setSelectedNodeId(null);
                setSelectedEdgeId(null);
              }}
              title="Clear selection"
            >
              ×
            </button>
          )}
        </h3>
        {!selectedNode && !selectedEdge && (
          <p className="properties-empty">Select a component or connector on the canvas to view and edit its properties.</p>
        )}
        {selectedNode && (
          <div className="selection-fields">
            <p className="properties-selected-label">Component</p>
            <label>
              Component name
              <input
                maxLength={80}
                value={selectedNode.data.title}
                onChange={(event) => updateNode(selectedNode.id, { title: event.target.value })}
              />
            </label>
            <label>
              Description
              <input
                maxLength={120}
                value={selectedNode.data.detail}
                onChange={(event) => updateNode(selectedNode.id, { detail: event.target.value })}
              />
            </label>
            <label>
              Shape
              <select
                value={selectedNode.data.shape ?? "rectangle"}
                onChange={(event) => {
                  const shape = nodeShapeOptions.find(({ value }) => value === event.target.value);
                  if (shape) updateNode(selectedNode.id, { shape: shape.value });
                }}
              >
                {nodeShapeOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label>
              Color palette
              <select
                value={selectedNode.data.tone}
                onChange={(event) => {
                  const tone = nodeToneOptions.find(({ value }) => value === event.target.value);
                  if (tone) updateNode(selectedNode.id, { tone: tone.value, customColor: undefined });
                }}
              >
                {nodeToneOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label>
              Custom color
              <input
                aria-label="Custom component color"
                type="color"
                value={selectedNodeColor}
                onChange={(event) => updateNode(selectedNode.id, { customColor: event.target.value })}
              />
            </label>
            <button className="danger-button" onClick={deleteSelectedNode}>Delete component</button>
          </div>
        )}
        {selectedEdge && (
          <div className="selection-fields">
            <p className="properties-selected-label">Connector</p>
            <p className="connection-route">
              <strong>{selectedEdgeDirection === "reverse" ? edgeTarget : edgeSource}</strong>
              <span>{selectedEdgeDirection === "both" ? "↔" : selectedEdgeDirection === "none" ? "—" : "→"}</span>
              <strong>{selectedEdgeDirection === "reverse" ? edgeSource : edgeTarget}</strong>
            </p>
            <label>
              Connection label
              <input
                maxLength={60}
                value={selectedEdge.data?.protocol ?? ""}
                onChange={(event) => updateProtocol(selectedEdge.id, event.target.value)}
              />
            </label>
            <label>
              Path shape
              <select
                value={selectedEdgePath}
                onChange={(event) => {
                  const path = edgePathOptions.find(({ value }) => value === event.target.value);
                  if (path) updateEdgePath(selectedEdge.id, path.value);
                }}
              >
                {edgePathOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label>
              Line style
              <select
                value={selectedEdgeLineStyle}
                onChange={(event) => {
                  const lineStyle = edgeLineStyleOptions.find(({ value }) => value === event.target.value);
                  if (lineStyle) updateEdgeLineStyle(selectedEdge.id, lineStyle.value);
                }}
              >
                {edgeLineStyleOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label>
              Connector color
              <input
                aria-label="Connector color"
                type="color"
                value={selectedEdgeColor}
                onChange={(event) => updateEdgeColor(selectedEdge.id, event.target.value)}
              />
            </label>
            <label>
              Line width · {selectedEdgeWidth.toFixed(1)} px
              <input
                aria-label="Line width"
                max={6}
                min={1}
                step={0.1}
                type="range"
                value={selectedEdgeWidth}
                onChange={(event) => updateEdgeWidth(selectedEdge.id, Number(event.target.value))}
              />
            </label>
            <label>
              Arrow direction
              <select
                aria-label="Arrow direction"
                value={selectedEdgeDirection}
                onChange={(event) => {
                  const direction = edgeDirectionOptions.find(({ value }) => value === event.target.value);
                  if (direction) updateEdgeDirection(selectedEdge.id, direction.value);
                }}
              >
                {edgeDirectionOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <button className="danger-button" onClick={deleteSelectedEdge}>Delete connection</button>
          </div>
        )}
      </section>
    );
  }

  useEffect(() => {
    const nodeTitles = new Map(nodes.map((node) => [node.id, node.data.title]));
    onDiagramChange({
      nodes,
      edges,
      viewport,
      flowAnimationEnabled,
      components: nodes.map((node) => ({ name: node.data.title, description: node.data.detail })),
      connections: edges.flatMap((connection) => {
        const source = nodeTitles.get(connection.source);
        const target = nodeTitles.get(connection.target);
        return source && target
          ? [{ source, target, label: connection.data?.protocol ?? "" }]
          : [];
      }),
    });
  }, [edges, flowAnimationEnabled, nodes, onDiagramChange, viewport]);

  return (
    <div className="panel-body editor-panel-body">
      {renderPropertiesSidebar()}
      <div className="diagram-card flow-diagram-card">
      <div className="diagram-editor">
        <div className="diagram-editor-toolbar">
          <button
            className={`add-component-button ${paletteOpen ? "is-open" : ""}`}
            aria-expanded={paletteOpen}
            aria-controls="component-library"
            onClick={() => setPaletteOpen((open) => !open)}
          >
            <span aria-hidden="true">+</span> Components
          </button>
          <span className="diagram-hint">Drag components onto the canvas · Connect nodes using their handles</span>
          <div className="diagram-editor-actions">
            <button
              className={`flow-toggle-button ${flowAnimationEnabled ? "is-enabled" : ""}`}
              aria-pressed={flowAnimationEnabled}
              onClick={() => setFlowAnimationEnabled((enabled) => !enabled)}
              title="Toggle animated flow along connections"
            >
              Flow: {flowAnimationEnabled ? "On" : "Off"}
            </button>
            <div className="diagram-export">
              <button
                className="diagram-export-button"
                aria-expanded={exportMenuOpen}
                aria-haspopup="menu"
                onClick={() => {
                  setExportMenuOpen((open) => !open);
                  setExportError("");
                }}
              >
                {exportingFormat ? "Exporting…" : "Export"} <span aria-hidden="true">⌄</span>
              </button>
              {exportMenuOpen && (
                <div className="diagram-export-menu" role="menu" aria-label="Export diagram">
                  {exportOptions.map(({ format, label, description }) => (
                    <button
                      key={format}
                      disabled={exportingFormat !== null}
                      onClick={() => void handleExport(format)}
                      role="menuitem"
                    >
                      <strong>{label}</strong>
                      <small>{description}</small>
                    </button>
                  ))}
                  {flowAnimationEnabled && (
                    <button
                      disabled={exportingFormat !== null}
                      onClick={() => void handleExport("gif")}
                      role="menuitem"
                    >
                      <strong>Animated GIF</strong>
                      <small>3-second flow animation</small>
                    </button>
                  )}
                  {exportError && <p role="alert">{exportError}</p>}
                </div>
              )}
            </div>
          </div>
        </div>
        {paletteOpen && (
          <section className="component-library" id="component-library" aria-label="Component library">
            <div className="component-library-heading">
              <div><strong>Component library</strong><small>Click to add or drag onto the canvas</small></div>
              <button className="palette-close" aria-label="Close component library" onClick={() => setPaletteOpen(false)}>×</button>
            </div>
            <div className="component-library-actions">
              <label className="sr-only" htmlFor="component-search">Search components</label>
              <input
                id="component-search"
                value={paletteSearch}
                onChange={(event) => setPaletteSearch(event.target.value)}
                placeholder="Search components…"
              />
              <input
                ref={uploadInputRef}
                className="upload-input-hidden"
                type="file"
                accept="image/svg+xml,image/png,image/jpeg,image/webp"
                aria-label="Upload an icon file"
                onChange={handleIconUpload}
              />
              <button className="upload-icon-button" onClick={() => uploadInputRef.current?.click()}>
                <span aria-hidden="true">↑</span> Upload icon
              </button>
            </div>
            <p className="upload-guidance">SVG, PNG, JPG, WebP · up to 1 MB</p>
            {uploadError && <p className="upload-error" role="alert">{uploadError}</p>}
            <div className="component-library-list">
              {Object.entries(componentGroups).map(([category, components]) => {
                const collapsed = collapsedPaletteGroups[category] ?? !paletteSearch.trim();
                const groupId = `palette-group-${category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
                return (
                  <section className="component-palette-group" key={category}>
                    <h4>
                      <button
                        aria-controls={groupId}
                        aria-expanded={!collapsed}
                        className="palette-section-toggle"
                        onClick={() => setCollapsedPaletteGroups((current) => ({ ...current, [category]: !collapsed }))}
                        type="button"
                      >
                        <span>{category}</span>
                        <span aria-hidden="true">{collapsed ? "+" : "−"}</span>
                      </button>
                    </h4>
                    {!collapsed && (
                      <div className="component-palette-items" id={groupId}>
                        {components.map((component) => (
                          <div className="component-palette-item" key={`${category}-${component.title}`}>
                            <button
                              className="palette-component-button"
                              draggable
                              onDragStart={(event) => {
                                event.dataTransfer.setData("application/x-ai-arch-component", component.title);
                                event.dataTransfer.effectAllowed = "copy";
                              }}
                              onClick={() => {
                                addComponent(component);
                                setPaletteOpen(false);
                              }}
                            >
                              <NodeGlyph icon={component.icon} customIcon={component.customIcon} />
                              <span><strong>{component.title}</strong><small>{component.detail}</small></span>
                              <span className="palette-add-mark" aria-hidden="true">+</span>
                            </button>
                            {category === "Custom icons" && (
                              <button
                                className="remove-custom-icon"
                                aria-label={`Remove ${component.title} from icon library`}
                                onClick={() => setCustomComponents((current) => current.filter((item) => item.title !== component.title))}
                              >
                                ×
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                );
              })}
              {filteredShapes.length > 0 && (
                <section className="component-palette-group shape-palette-group">
                  <h4>
                    <button
                      aria-controls="palette-group-shapes"
                      aria-expanded={!shapesCollapsed}
                      className="palette-section-toggle"
                      onClick={() => setCollapsedPaletteGroups((current) => ({ ...current, Shapes: !shapesCollapsed }))}
                      type="button"
                    >
                      <span>Shapes</span>
                      <span aria-hidden="true">{shapesCollapsed ? "+" : "−"}</span>
                    </button>
                  </h4>
                  {!shapesCollapsed && (
                    <div className="component-palette-items shape-palette-items" id="palette-group-shapes">
                      {filteredShapes.map((shape) => (
                        <div className="component-palette-item" key={`shape-${shape.title}`}>
                          <button
                            className="palette-component-button shape-palette-button"
                            draggable
                            onDragStart={(event) => {
                              event.dataTransfer.setData("application/x-ai-arch-component", shape.title);
                              event.dataTransfer.effectAllowed = "copy";
                            }}
                            onClick={() => {
                              addComponent(shape);
                              setPaletteOpen(false);
                            }}
                          >
                            <span className={`shape-preview shape-preview-${shape.shape}`} aria-hidden="true" />
                            <span><strong>{shape.title}</strong><small>Blank shape · edit in Properties</small></span>
                            <span className="palette-add-mark" aria-hidden="true">+</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}
              {filteredComponents.length === 0 && filteredShapes.length === 0 && (
                <p className="empty-component-search">No matching components or shapes.</p>
              )}
            </div>
          </section>
        )}
        <div
          className="diagram-flow"
          ref={flowCanvasRef}
          aria-label="Interactive architecture diagram"
          onDrop={handlePaletteDrop}
          onDragOver={(event) => {
            event.preventDefault();
            event.dataTransfer.dropEffect = "copy";
          }}
        >
          <ReactFlow<ArchitectureNode, ArchitectureEdge>
            nodes={nodes}
            edges={flowAnimationEnabled ? edges.map((connection) => ({ ...connection, animated: true })) : edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onMoveEnd={(_, nextViewport) => setViewport(nextViewport)}
            onNodeClick={(_, node) => {
              setSelectedNodeId(node.id);
              setSelectedEdgeId(null);
            }}
            onEdgeClick={(_, connection) => {
              setSelectedEdgeId(connection.id);
              setSelectedNodeId(null);
            }}
            onPaneClick={() => {
              setSelectedNodeId(null);
              setSelectedEdgeId(null);
            }}
            isValidConnection={(connection) => connection.source !== connection.target}
            defaultEdgeOptions={{
              type: "smoothstep",
              markerEnd: { type: MarkerType.ArrowClosed, color: DEFAULT_EDGE_COLOR },
              style: { stroke: DEFAULT_EDGE_COLOR, strokeWidth: 1.8 },
              labelStyle: { fill: "#46506d", fontSize: 10, fontWeight: 600 },
              labelBgStyle: { fill: "#fff", fillOpacity: 0.96 },
              labelBgPadding: [5, 3],
              labelBgBorderRadius: 4,
            }}
            defaultViewport={initialDiagram?.viewport}
            fitView={!initialDiagram?.nodes.length}
            fitViewOptions={{ padding: 0.16, minZoom: 0.4, maxZoom: 1 }}
            minZoom={0.25}
            maxZoom={1.6}
            deleteKeyCode={["Backspace", "Delete"]}
          >
            <Background variant={BackgroundVariant.Dots} gap={18} size={1} color="#dce2f2" />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>
        <p className="connection-explainer">Arrow direction shows the flow. Click any connection to see its source, destination, and protocol.</p>
      </div>
      </div>
      <aside className="insights-column editor-insights">
        <section className="insight-card architecture-chat">
          <h3><span className="insight-icon sparkle-icon"><NodeGlyph icon="gateway" /></span> Architecture Chat</h3>
          <div className="chat-messages" aria-live="polite">
            {messages.map((message, index) => (
              <div className={`chat-message ${message.role}`} key={`${index}-${message.role}`}>
                <span>{message.role === "assistant" ? "Assistant" : "You"}</span>
                <p>{message.text}</p>
              </div>
            ))}
          </div>
          <form className="chat-form" onSubmit={submitChat}>
            <label className="sr-only" htmlFor="architecture-chat-input">Describe a diagram change</label>
            <input
              id="architecture-chat-input"
              maxLength={MAX_CHAT_MESSAGE_LENGTH}
              value={chatInput}
              onChange={(event) => setChatInput(event.target.value)}
              placeholder="Ask to add, remove, or connect…"
            />
            <button type="submit" disabled={!chatInput.trim()} aria-label="Send architecture change">↑</button>
          </form>
          <p className="chat-disclaimer">Local diagram commands only · not sent to your model</p>
        </section>

        {children}
        {analysisLoading && (
          <section className="insight-card analysis-loading" role="status">
            <span className="analysis-spinner" aria-hidden="true" />
            <span>Analyzing your architecture with your configured model…</span>
          </section>
        )}
        {analysisError && <section className="insight-card analysis-error" role="alert">{analysisError}</section>}
        {analysis && (
          <section className="insight-card analysis-results">
            <h3><span className="insight-icon sparkle-icon"><NodeGlyph icon="gateway" /></span> AI Analysis</h3>
            <p className="analysis-summary">{analysis.summary}</p>
            {analysis.recommendations.length > 0 && (
              <>
                <h4>Recommendations</h4>
                <ul>{analysis.recommendations.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul>
              </>
            )}
            {analysis.bottlenecks.length > 0 && (
              <>
                <h4>Potential bottlenecks</h4>
                <ul>{analysis.bottlenecks.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul>
              </>
            )}
          </section>
        )}
      </aside>
    </div>
  );
}

export default function ArchitectureEditor({
  children,
  analysis,
  analysisError,
  analysisLoading,
  initialDiagram,
  onDiagramChange,
}: {
  children: ReactNode;
  analysis: ArchitectureAnalysis | null;
  analysisError: string;
  analysisLoading: boolean;
  initialDiagram?: DiagramSnapshot;
  onDiagramChange: (diagram: DiagramSnapshot) => void;
}) {
  return (
    <ReactFlowProvider>
      <ArchitectureEditorContent
        analysis={analysis}
        analysisError={analysisError}
        analysisLoading={analysisLoading}
        initialDiagram={initialDiagram}
        onDiagramChange={onDiagramChange}
      >
        {children}
      </ArchitectureEditorContent>
    </ReactFlowProvider>
  );
}
