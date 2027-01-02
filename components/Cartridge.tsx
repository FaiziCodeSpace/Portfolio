import { inkOn, type Project } from "@/lib/projects";

export default function Cartridge({ project }: { project: Pick<Project, "lines" | "tint" | "art" | "state"> }) {
  const ink = inkOn(project.tint);
  const word = project.lines[0];
  return (
    <svg className="cart-art" viewBox="0 0 44 52" aria-hidden="true">
      <path fill="currentColor" d="M4 0h36v2h2v2h2v38h-2v2h-4v2h-32v-2h-4v-2h-2v-38h2v-2h2z" />
      <path fill="var(--page)" opacity="0.3" d="M8 3h28v1.4h-28zM8 6h28v1.4h-28z" />
      <path fill="#feaf3a" d="M9 46h3v6h-3zM14.8 46h3v6h-3zM20.5 46h3v6h-3zM26.2 46h3v6h-3zM32 46h3v6h-3z" />
      <path fill={project.tint} d="M4 10h36v30h-36z" />
      {project.state === "Building now" && <path fill="#0c0b0a" d="M4 10h4l-4 4zM12 10h6l-8 8h-6v-0zM22 10h6l-8 8h-6zM32 10h6l-8 8h-6zM40 12v6h-6z" />}
      <g transform={`translate(13 ${project.state === "Building now" ? 19.6 : 13}) scale(${project.state === "Building now" ? 1.4 : 2})`} fill={ink}>
        {project.art.flatMap((row, y) => row.split("").map((dot, x) => (dot === "#" ? <rect key={`${x}-${y}`} x={x + 0.05} y={y + 0.05} width="0.9" height="0.9" /> : null)))}
      </g>
      <text x="22" y="37.8" fill={ink} textAnchor="middle" textLength={Math.min(32, word.length * 4.6)} lengthAdjust="spacingAndGlyphs">
        {word}
      </text>
    </svg>
  );
}
