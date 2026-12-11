/** License catalog (Blueprint C3, E.6). The solver keeps all rights unless the solution is accepted. */
export const licenses = [
  {
    id: "MIT",
    name: "MIT License",
    summary: "Permissive: the creator may use, copy, modify and distribute the code, keeping the copyright notice. Default for code.",
    url: "https://opensource.org/license/mit",
  },
  {
    id: "CC-BY-4.0",
    name: "Creative Commons Attribution 4.0",
    summary: "The creator may share and adapt the work for any purpose, with credit to you. Default for documents, designs and media.",
    url: "https://creativecommons.org/licenses/by/4.0/",
  },
  {
    id: "Apache-2.0",
    name: "Apache License 2.0",
    summary: "Permissive like MIT, with an explicit patent grant and notice requirements.",
    url: "https://www.apache.org/licenses/LICENSE-2.0",
  },
  {
    id: "CREATOR-ONLY",
    name: "Creator-only license",
    summary: "Non-exclusive permission for the problem creator to use the solution privately. No redistribution; you keep everything else.",
    url: null,
  },
] as const;
