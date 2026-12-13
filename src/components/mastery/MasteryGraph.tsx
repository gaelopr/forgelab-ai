/**
 * Mastery Graph component for ForgeLab AI
 * Interactive visual knowledge graph linking the 6 STEM subjects
 * and tracking mastery progression with cross-disciplinary bridges.
 */

import { CrossDisciplinaryBridge, MasteryNode } from '../../types/mission'

interface MasteryGraphProps {
  nodes: MasteryNode[]
  bridges: CrossDisciplinaryBridge[]
  onNodeClick: (nodeId: string) => void
}

export function MasteryGraph({ nodes, bridges, onNodeClick }: MasteryGraphProps) {
  // Group nodes by subject
  const subjects = ['physics', 'chemistry', 'biology', 'computer_science', 'mathematics', 'robotics']

  const subjectColors: Record<string, string> = {
    physics: 'electric-cyan',
    chemistry: 'amber',
    biology: 'violet',
    computer_science: 'emerald',
    mathematics: 'sky-blue',
    robotics: 'emerald',
  }

  // Build adjacency map from bridges
  const adjacencyMap: Record<string, string[]> = {}
  bridges.forEach((bridge) => {
    if (!adjacencyMap[bridge.sourceSubject]) {
      adjacencyMap[bridge.sourceSubject] = []
    }
    if (!adjacencyMap[bridge.targetSubject]) {
      adjacencyMap[bridge.targetSubject] = []
    }
    adjacencyMap[bridge.sourceSubject].push(bridge.targetSubject)
    adjacencyMap[bridge.targetSubject].push(bridge.sourceSubject)
  })

  return (
    <div className="p-4">
      <h3 className="text-sm font-medium mb-4 text-[--text-color]">
        Interdisciplinary Mastery Map
      </h3>
      <div className="relative h-[300px] overflow-hidden">
        {/* SVG Canvas for the graph */}
        <svg
          className="w-full h-full"
          viewBox="0 0 600 400"
          preserveAspectRatio="xMidYMid meet"
        >
          {/* Link lines */}
          {bridges.map((bridge) => (
            <line
              key={bridge.id}
              x1={getX(bridge.sourceSubject)}
              y1={50}
              x2={getX(bridge.targetSubject)}
              y2={250}
              stroke={getColor(bridge.sourceSubject)}
              stroke-width={2}
              opacity={0.4}
            />
          ))}

          {/* Node circles */}
          {nodes.map((node) => (
            <g key={node.id} onClick={() => onNodeClick(node.id)}>
              <circle
                cx={getX(node.subject)}
                cy={node.masteryScore > 50 ? 50 : 150}
                r={20}
                fill={getColor(node.subject)}
                stroke="white"
                stroke-width={2}
              />
              <text
                x={getX(node.subject)}
                y={node.masteryScore > 50 ? 55 : 165}
                textAnchor="middle"
                className="text-xs font-bold white"
              >
                {node.title}
              </text>
              <text
                x={getX(node.subject)}
                y={node.masteryScore > 50 ? 75 : 185}
                textAnchor="middle"
                className="text-xs opacity-80"
              >
                {node.masteryScore}%
              </text>
            </g>
          ))}

          {/* Bridge labels */}
          {bridges.map((bridge) => (
            <text
              key={bridge.id}
              x={getX(bridge.sourceSubject) + (getX(bridge.targetSubject) - getX(bridge.sourceSubject)) / 2}
              y={150}
              textAnchor="middle"
              className="text-xs opacity-60"
            >
              {bridge.title.split(' = ')[0]}
            </text>
          ))}
        </svg>
      </div>
      <div className="mt-4 text-xs text-[--text-color]">
        {Object.entries(subjectColors as Record<string, string>).map(([subject, color]) => (
          <span key={subject}>
            <span
              className="inline-flex items-center px-2 py-1 rounded text-xs"
              style={{ backgroundColor: '#10b981' }}
            >
              {subject.split('_').map((w: string) => w[0].toUpperCase() + w.slice(1)).join(' ')}
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}

function getX(subject: string): number {
  const positions: Record<string, number> = {
    physics: 100,
    chemistry: 200,
    biology: 300,
    computer_science: 400,
    mathematics: 500,
    robotics: 500,
  }
  return positions[subject] || 300
}

function getColor(subject: string): string {
  const colors: Record<string, string> = {
    physics: '--electric-cyan',
    chemistry: '--amber',
    biology: '--violet',
    computer_science: '--emerald',
    mathematics: '--sky-blue',
    robotics: '--emerald',
  }
  return colors[subject] || '--gray'
}