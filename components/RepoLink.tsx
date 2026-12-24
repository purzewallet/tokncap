"use client";

import { faGithub } from "@fortawesome/free-brands-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useConfig } from "./Providers";

export default function RepoLink({ className, label }: { className: string; label?: string }) {
  const { config } = useConfig();
  return (
    <a href={config.repoUrl} target="_blank" rel="noopener noreferrer" aria-label="Source code on GitHub" title="Source code on GitHub" className={className}>
      <FontAwesomeIcon icon={faGithub} className={label ? "mr-1 text-base" : "text-lg"} />
      {label}
    </a>
  );
}
