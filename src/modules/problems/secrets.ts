/**
 * Warns creators before they publish credentials (Blueprint D.2 step 4, "secret warning").
 * A warning only: it never blocks publishing and never stores what it found.
 */

const PATTERNS: { label: string; regex: RegExp }[] = [
  { label: "AWS access key", regex: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { label: "GitHub token", regex: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})\b/ },
  { label: "GitLab token", regex: /\bglpat-[A-Za-z0-9_-]{20,}\b/ },
  { label: "Slack token", regex: /\bxox[abposr]-[A-Za-z0-9-]{10,}\b/ },
  { label: "Google API key", regex: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { label: "Stripe secret key", regex: /\b[rs]k_live_[0-9A-Za-z]{20,}\b/ },
  { label: "OpenAI or Anthropic API key", regex: /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{32,}\b/ },
  { label: "Hugging Face token", regex: /\bhf_[A-Za-z0-9]{30,}\b/ },
  { label: "Private key", regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY( BLOCK)?-----/ },
  { label: "JSON Web Token", regex: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/ },
  { label: "Connection string with a password", regex: /\b[a-z][a-z0-9+.-]*:\/\/[^\s:/@]+:[^\s@/]{3,}@[^\s/]+/i },
  {
    label: "Password or secret assignment",
    regex: /(?<![a-z0-9])(?:password|passwd|pwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token|client[_-]?secret)(?![a-z0-9])\s*[:=]\s*["']?(?!\*{3}|x{3}|<|\$\{|your|example|changeme|placeholder|redacted)[^\s"']{6,}/i,
  },
];

export type SecretFinding = { field: string; label: string };

/** Returns one finding per (field, kind). `fields` maps a human field name to its text. */
export function findPossibleSecrets(fields: Record<string, string | null | undefined>): SecretFinding[] {
  const findings: SecretFinding[] = [];
  for (const [field, text] of Object.entries(fields)) {
    if (!text) continue;
    for (const { label, regex } of PATTERNS) {
      if (regex.test(text)) findings.push({ field, label });
    }
  }
  return findings;
}
