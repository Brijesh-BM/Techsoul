/**
 * Initial domain templates (v1 §6.3, Blueprint E.5). One template per domain; the
 * fields appear in step 3 of Post a Problem. After seeding they are database rows.
 * Files (diagrams, logs, screenshots) are attached as resources in step 4, not here.
 */
import type { TemplateField } from "../../src/modules/problems/template-fields";

export const templates: { key: string; name: string; domainSlug: string; fields: TemplateField[] }[] = [
  {
    key: "domain:software-engineering",
    name: "Software Engineering",
    domainSlug: "software-engineering",
    fields: [
      { key: "repositoryUrl", label: "Repository URL", type: "url", required: false, help: "Public repository or a minimal reproduction.", placeholder: "https://github.com/…" },
      { key: "language", label: "Programming language", type: "text", required: true, placeholder: "e.g. TypeScript 5.6" },
      { key: "framework", label: "Framework", type: "text", required: false, placeholder: "e.g. Next.js 16, Spring Boot 3" },
      { key: "runtime", label: "Runtime environment", type: "text", required: false, placeholder: "e.g. Node.js 22 on Ubuntu 24.04" },
      { key: "errorMessages", label: "Error messages", type: "textarea", required: false, help: "Paste the exact error and stack trace." },
      { key: "reproSteps", label: "Steps to reproduce", type: "textarea", required: true, help: "Numbered steps someone else can follow." },
    ],
  },
  {
    key: "domain:ai-ml",
    name: "AI & Machine Learning",
    domainSlug: "ai-ml",
    fields: [
      { key: "model", label: "Model or algorithm", type: "text", required: true, placeholder: "e.g. YOLOv8n, ResNet-50, XGBoost" },
      { key: "task", label: "Task", type: "select", required: false, options: ["Classification", "Object detection", "Segmentation", "Regression", "Forecasting", "NLP / text", "Generative", "Recommendation", "Reinforcement learning", "Other"] },
      { key: "dataset", label: "Dataset information", type: "textarea", required: true, help: "Source, size, classes or labels, and how it is split." },
      { key: "trainingEnvironment", label: "Training environment", type: "text", required: false, placeholder: "e.g. Colab T4, local RTX 4070" },
      { key: "currentMetrics", label: "Current evaluation metrics", type: "text", required: true, placeholder: "e.g. mAP@0.5 = 0.61 on validation" },
      { key: "targetMetrics", label: "Expected accuracy or performance", type: "text", required: true, placeholder: "e.g. mAP@0.5 ≥ 0.80" },
      { key: "frameworkVersions", label: "Framework and library versions", type: "text", required: false, placeholder: "e.g. PyTorch 2.5, ultralytics 8.3" },
      { key: "hardwareConstraints", label: "Hardware constraints", type: "text", required: false, placeholder: "e.g. must run on Jetson Nano at 15 FPS" },
    ],
  },
  {
    key: "domain:data-engineering",
    name: "Data Engineering & Databases",
    domainSlug: "data-engineering",
    fields: [
      { key: "database", label: "Database or data platform", type: "text", required: true, placeholder: "e.g. PostgreSQL 17, BigQuery, Spark 3.5" },
      { key: "dataVolume", label: "Data volume", type: "text", required: false, placeholder: "e.g. 40M rows, 200 GB/day" },
      { key: "schema", label: "Relevant schema", type: "textarea", required: false, help: "Tables, columns and indexes involved (no real personal data)." },
      { key: "query", label: "Query or pipeline step", type: "textarea", required: false },
      { key: "performance", label: "Current vs. target performance", type: "text", required: false, placeholder: "e.g. 12 s now, needs < 1 s" },
    ],
  },
  {
    key: "domain:cloud-devops",
    name: "Cloud, DevOps & Infrastructure",
    domainSlug: "cloud-devops",
    fields: [
      { key: "cloudProvider", label: "Cloud provider", type: "select", required: true, options: ["AWS", "Google Cloud", "Azure", "DigitalOcean", "Cloudflare", "Vercel", "On-premises", "Other"] },
      { key: "environment", label: "Deployment environment", type: "text", required: true, placeholder: "e.g. EKS 1.31, staging" },
      { key: "containerConfig", label: "Container configuration", type: "textarea", required: false, help: "Dockerfile, compose or manifest excerpts. Remove secrets." },
      { key: "cicd", label: "CI/CD details", type: "text", required: false, placeholder: "e.g. GitHub Actions → Argo CD" },
      { key: "logs", label: "Relevant logs", type: "textarea", required: false },
      { key: "infraConstraints", label: "Infrastructure constraints", type: "text", required: false, placeholder: "e.g. no downtime, budget ≤ $200/month" },
    ],
  },
  {
    key: "domain:security-networking",
    name: "Cybersecurity & Networking",
    domainSlug: "security-networking",
    fields: [
      { key: "systemType", label: "System type", type: "select", required: true, options: ["Web application", "API", "Network", "Cloud account", "Mobile app", "IoT device", "Other"] },
      { key: "environment", label: "Environment", type: "text", required: true, placeholder: "e.g. isolated lab, staging copy" },
      { key: "networkTopology", label: "Network topology", type: "textarea", required: false, help: "Devices, subnets and how they connect." },
      { key: "toolsUsed", label: "Tools already used", type: "text", required: false, placeholder: "e.g. Wireshark, nmap, Burp Suite" },
    ],
  },
  {
    key: "domain:iot-hardware",
    name: "IoT, Embedded & Hardware",
    domainSlug: "iot-hardware",
    fields: [
      { key: "board", label: "Board or microcontroller", type: "text", required: true, placeholder: "e.g. ESP32-S3 DevKitC" },
      { key: "sensors", label: "Sensor model", type: "text", required: false, placeholder: "e.g. BME280, MPU-6050" },
      { key: "components", label: "Hardware components", type: "textarea", required: false },
      { key: "wiring", label: "Wiring details", type: "textarea", required: true, help: "Pin-to-pin connections, power supply and voltages." },
      { key: "firmwareEnvironment", label: "Firmware environment", type: "text", required: true, placeholder: "e.g. ESP-IDF 5.3, Arduino IDE 2" },
      { key: "serialLogs", label: "Serial logs", type: "textarea", required: false },
    ],
  },
  {
    key: "domain:ui-ux",
    name: "UI/UX & Product Engineering",
    domainSlug: "ui-ux",
    fields: [
      { key: "targetUsers", label: "Target users", type: "text", required: true, placeholder: "e.g. field technicians on tablets" },
      { key: "designObjective", label: "Design objective", type: "textarea", required: true },
      { key: "prototypeUrl", label: "Existing prototype", type: "url", required: false, placeholder: "https://figma.com/…" },
      { key: "platforms", label: "Platform and screen requirements", type: "multiselect", required: false, options: ["Web (desktop)", "Web (mobile)", "iOS", "Android", "Desktop app", "Kiosk / embedded screen"] },
      { key: "accessibility", label: "Accessibility requirements", type: "text", required: false, placeholder: "e.g. WCAG 2.2 AA" },
    ],
  },
  {
    key: "domain:technical-research",
    name: "Technical Research",
    domainSlug: "technical-research",
    fields: [
      { key: "researchQuestion", label: "Research question", type: "textarea", required: true },
      { key: "priorWork", label: "Known prior work", type: "textarea", required: false, help: "Papers, articles or products you already know about." },
      { key: "deliverableFormat", label: "Preferred deliverable", type: "select", required: false, options: ["Written report", "Comparison table", "Proof of concept", "Benchmark", "Recommendation"] },
    ],
  },
];
