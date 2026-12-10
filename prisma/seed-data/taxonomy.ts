/**
 * Initial taxonomy for Techsoul.
 * Domains follow v1 §3, problem types follow v1 §6.1, launch status follows Blueprint C4.
 * After seeding, this data is managed in the database (admin UI in Phase 8), not in code.
 */

type LaunchStatus = "FEATURED" | "STANDARD" | "EARLY_ACCESS";
type TechKind =
  | "LANGUAGE"
  | "FRAMEWORK"
  | "LIBRARY"
  | "DATABASE"
  | "PLATFORM"
  | "TOOL"
  | "HARDWARE"
  | "MODEL"
  | "OTHER";

export const domains: {
  slug: string;
  name: string;
  description: string;
  icon: string;
  launchStatus: LaunchStatus;
}[] = [
  {
    slug: "software-engineering",
    name: "Software Engineering",
    description:
      "Frontend, backend, full-stack, mobile, APIs, debugging, performance, architecture and testing.",
    icon: "code",
    launchStatus: "FEATURED",
  },
  {
    slug: "ai-ml",
    name: "AI & Machine Learning",
    description:
      "Computer vision, NLP, LLM applications, model training and fine-tuning, datasets, evaluation and MLOps.",
    icon: "brain",
    launchStatus: "FEATURED",
  },
  {
    slug: "data-engineering",
    name: "Data Engineering & Databases",
    description:
      "SQL and NoSQL, database design, query optimization, pipelines, ETL, warehousing and data quality.",
    icon: "database",
    launchStatus: "EARLY_ACCESS",
  },
  {
    slug: "cloud-devops",
    name: "Cloud, DevOps & Infrastructure",
    description:
      "AWS, Azure, Google Cloud, Docker, Kubernetes, CI/CD, infrastructure as code, monitoring and scaling.",
    icon: "cloud",
    launchStatus: "EARLY_ACCESS",
  },
  {
    slug: "security-networking",
    name: "Cybersecurity & Networking",
    description:
      "Authorized, defensive security work: application security, access control, network troubleshooting and monitoring.",
    icon: "shield",
    launchStatus: "EARLY_ACCESS",
  },
  {
    slug: "iot-hardware",
    name: "IoT, Embedded & Hardware",
    description:
      "Arduino, ESP32, Raspberry Pi, firmware, sensors, PCB and circuit design, robotics and simulation.",
    icon: "cpu",
    launchStatus: "EARLY_ACCESS",
  },
  {
    slug: "ui-ux",
    name: "UI/UX & Product Engineering",
    description:
      "Interface design, UX research, responsive design, accessibility, design systems and usability testing.",
    icon: "pen-tool",
    launchStatus: "EARLY_ACCESS",
  },
  {
    slug: "technical-research",
    name: "Technical Research",
    description:
      "Open technical questions, feasibility studies, benchmarks, scientific computing and emerging technologies.",
    icon: "flask-conical",
    launchStatus: "EARLY_ACCESS",
  },
];

export const categories: {
  slug: string;
  name: string;
  description: string;
  icon: string;
  suggestedDomainSlug: string | null;
}[] = [
  { slug: "bug-error", name: "Bug / Error", description: "Something is broken or throws an error and needs to be fixed.", icon: "bug", suggestedDomainSlug: null },
  { slug: "development-feature", name: "Development / Feature Request", description: "Something new needs to be built or added.", icon: "square-plus", suggestedDomainSlug: "software-engineering" },
  { slug: "optimization", name: "Optimization", description: "It works, but it must be faster, cheaper, smaller or more accurate.", icon: "gauge", suggestedDomainSlug: null },
  { slug: "architecture-design", name: "Architecture / System Design", description: "Design or review how a system should be structured.", icon: "network", suggestedDomainSlug: "software-engineering" },
  { slug: "ai-ml", name: "AI / Machine Learning", description: "Model, dataset, training, evaluation or inference challenges.", icon: "brain", suggestedDomainSlug: "ai-ml" },
  { slug: "data-database", name: "Data Engineering / Database", description: "Queries, schemas, pipelines and data quality.", icon: "database", suggestedDomainSlug: "data-engineering" },
  { slug: "devops-infrastructure", name: "DevOps / Infrastructure", description: "Deployments, containers, CI/CD and cloud configuration.", icon: "server", suggestedDomainSlug: "cloud-devops" },
  { slug: "cybersecurity", name: "Cybersecurity", description: "Authorized, defensive security problems with a clear scope.", icon: "shield", suggestedDomainSlug: "security-networking" },
  { slug: "networking", name: "Networking", description: "Connectivity, routing, firewall and network architecture issues.", icon: "waypoints", suggestedDomainSlug: "security-networking" },
  { slug: "iot-hardware", name: "IoT / Hardware", description: "Boards, sensors, firmware, wiring and circuits.", icon: "cpu", suggestedDomainSlug: "iot-hardware" },
  { slug: "ui-ux", name: "UI/UX", description: "Usability, interface, accessibility and design problems.", icon: "pen-tool", suggestedDomainSlug: "ui-ux" },
  { slug: "technical-research", name: "Technical Research", description: "Investigate, compare or prove out a technical question.", icon: "flask-conical", suggestedDomainSlug: "technical-research" },
];

/** [name, kind, domain slugs it is commonly used in] */
export const technologies: [string, TechKind, string[]][] = [
  // Languages
  ["Python", "LANGUAGE", ["software-engineering", "ai-ml", "data-engineering"]],
  ["JavaScript", "LANGUAGE", ["software-engineering", "ui-ux"]],
  ["TypeScript", "LANGUAGE", ["software-engineering", "ui-ux"]],
  ["Java", "LANGUAGE", ["software-engineering"]],
  ["Kotlin", "LANGUAGE", ["software-engineering"]],
  ["Swift", "LANGUAGE", ["software-engineering"]],
  ["Go", "LANGUAGE", ["software-engineering", "cloud-devops"]],
  ["Rust", "LANGUAGE", ["software-engineering", "iot-hardware"]],
  ["C", "LANGUAGE", ["iot-hardware", "software-engineering"]],
  ["C++", "LANGUAGE", ["iot-hardware", "software-engineering", "ai-ml"]],
  ["C#", "LANGUAGE", ["software-engineering"]],
  ["PHP", "LANGUAGE", ["software-engineering"]],
  ["Ruby", "LANGUAGE", ["software-engineering"]],
  ["SQL", "LANGUAGE", ["data-engineering", "software-engineering"]],
  ["Bash", "LANGUAGE", ["cloud-devops"]],
  ["MATLAB", "LANGUAGE", ["technical-research", "iot-hardware"]],
  // Frameworks & libraries
  ["React", "FRAMEWORK", ["software-engineering", "ui-ux"]],
  ["Next.js", "FRAMEWORK", ["software-engineering"]],
  ["Vue", "FRAMEWORK", ["software-engineering", "ui-ux"]],
  ["Angular", "FRAMEWORK", ["software-engineering"]],
  ["Node.js", "PLATFORM", ["software-engineering"]],
  ["Express", "FRAMEWORK", ["software-engineering"]],
  ["Django", "FRAMEWORK", ["software-engineering"]],
  ["FastAPI", "FRAMEWORK", ["software-engineering", "ai-ml"]],
  ["Flask", "FRAMEWORK", ["software-engineering"]],
  ["Spring Boot", "FRAMEWORK", ["software-engineering"]],
  [".NET", "FRAMEWORK", ["software-engineering"]],
  ["Flutter", "FRAMEWORK", ["software-engineering", "ui-ux"]],
  ["React Native", "FRAMEWORK", ["software-engineering", "ui-ux"]],
  ["Android", "PLATFORM", ["software-engineering"]],
  ["iOS", "PLATFORM", ["software-engineering"]],
  ["Tailwind CSS", "FRAMEWORK", ["ui-ux", "software-engineering"]],
  // AI / ML
  ["PyTorch", "FRAMEWORK", ["ai-ml"]],
  ["TensorFlow", "FRAMEWORK", ["ai-ml"]],
  ["Keras", "LIBRARY", ["ai-ml"]],
  ["scikit-learn", "LIBRARY", ["ai-ml", "data-engineering"]],
  ["Hugging Face Transformers", "LIBRARY", ["ai-ml"]],
  ["OpenCV", "LIBRARY", ["ai-ml", "iot-hardware"]],
  ["YOLO", "MODEL", ["ai-ml"]],
  ["LangChain", "LIBRARY", ["ai-ml"]],
  ["ONNX", "TOOL", ["ai-ml"]],
  ["CUDA", "PLATFORM", ["ai-ml"]],
  ["Pandas", "LIBRARY", ["data-engineering", "ai-ml"]],
  ["NumPy", "LIBRARY", ["ai-ml", "data-engineering", "technical-research"]],
  ["Jupyter", "TOOL", ["ai-ml", "data-engineering", "technical-research"]],
  ["MLflow", "TOOL", ["ai-ml"]],
  // Data
  ["PostgreSQL", "DATABASE", ["data-engineering", "software-engineering"]],
  ["MySQL", "DATABASE", ["data-engineering", "software-engineering"]],
  ["MongoDB", "DATABASE", ["data-engineering", "software-engineering"]],
  ["Redis", "DATABASE", ["data-engineering", "software-engineering"]],
  ["SQLite", "DATABASE", ["data-engineering", "iot-hardware"]],
  ["Elasticsearch", "DATABASE", ["data-engineering"]],
  ["Apache Spark", "FRAMEWORK", ["data-engineering"]],
  ["Apache Kafka", "PLATFORM", ["data-engineering", "cloud-devops"]],
  ["Apache Airflow", "TOOL", ["data-engineering"]],
  ["dbt", "TOOL", ["data-engineering"]],
  ["Snowflake", "PLATFORM", ["data-engineering"]],
  ["BigQuery", "PLATFORM", ["data-engineering"]],
  // Cloud / DevOps
  ["Docker", "TOOL", ["cloud-devops", "software-engineering"]],
  ["Kubernetes", "PLATFORM", ["cloud-devops"]],
  ["AWS", "PLATFORM", ["cloud-devops"]],
  ["Azure", "PLATFORM", ["cloud-devops"]],
  ["Google Cloud", "PLATFORM", ["cloud-devops"]],
  ["Terraform", "TOOL", ["cloud-devops"]],
  ["GitHub Actions", "TOOL", ["cloud-devops", "software-engineering"]],
  ["GitLab CI", "TOOL", ["cloud-devops"]],
  ["Jenkins", "TOOL", ["cloud-devops"]],
  ["Nginx", "TOOL", ["cloud-devops"]],
  ["Linux", "PLATFORM", ["cloud-devops", "security-networking", "iot-hardware"]],
  ["Prometheus", "TOOL", ["cloud-devops"]],
  ["Grafana", "TOOL", ["cloud-devops"]],
  // Security / networking
  ["OAuth 2.0", "OTHER", ["security-networking", "software-engineering"]],
  ["TLS", "OTHER", ["security-networking"]],
  ["Wireshark", "TOOL", ["security-networking"]],
  ["OWASP ZAP", "TOOL", ["security-networking"]],
  ["Burp Suite", "TOOL", ["security-networking"]],
  ["Firewall", "OTHER", ["security-networking"]],
  ["VPN", "OTHER", ["security-networking"]],
  ["TCP/IP", "OTHER", ["security-networking"]],
  // IoT / hardware
  ["Arduino", "HARDWARE", ["iot-hardware"]],
  ["ESP32", "HARDWARE", ["iot-hardware"]],
  ["ESP8266", "HARDWARE", ["iot-hardware"]],
  ["Raspberry Pi", "HARDWARE", ["iot-hardware"]],
  ["STM32", "HARDWARE", ["iot-hardware"]],
  ["MicroPython", "LANGUAGE", ["iot-hardware"]],
  ["PlatformIO", "TOOL", ["iot-hardware"]],
  ["FreeRTOS", "PLATFORM", ["iot-hardware"]],
  ["MQTT", "OTHER", ["iot-hardware", "cloud-devops"]],
  ["I2C", "OTHER", ["iot-hardware"]],
  ["SPI", "OTHER", ["iot-hardware"]],
  ["UART", "OTHER", ["iot-hardware"]],
  ["KiCad", "TOOL", ["iot-hardware"]],
  ["ROS", "PLATFORM", ["iot-hardware", "technical-research"]],
  // UI/UX
  ["Figma", "TOOL", ["ui-ux"]],
  ["WCAG", "OTHER", ["ui-ux"]],
  ["Design Systems", "OTHER", ["ui-ux"]],
  ["Prototyping", "OTHER", ["ui-ux"]],
];

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/\+/g, "plus")
    .replace(/#/g, "sharp")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
