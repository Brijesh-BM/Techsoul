import {
  Brain,
  Bug,
  Cloud,
  Code,
  Cpu,
  Database,
  FlaskConical,
  Gauge,
  Network,
  PenTool,
  Server,
  Shield,
  SquarePlus,
  Tag as TagIcon,
  Waypoints,
  type LucideIcon,
} from "lucide-react";

/**
 * Domains and problem types store an icon *name* in the database.
 * Unknown names fall back to a neutral tag icon, so new taxonomy rows never break the UI.
 */
const icons: Record<string, LucideIcon> = {
  brain: Brain,
  bug: Bug,
  cloud: Cloud,
  code: Code,
  cpu: Cpu,
  database: Database,
  "flask-conical": FlaskConical,
  gauge: Gauge,
  network: Network,
  "pen-tool": PenTool,
  server: Server,
  shield: Shield,
  "square-plus": SquarePlus,
  waypoints: Waypoints,
};

export function TaxonomyIcon({ name, className }: { name?: string | null; className?: string }) {
  const Icon = (name && icons[name]) || TagIcon;
  return <Icon className={className} aria-hidden />;
}
