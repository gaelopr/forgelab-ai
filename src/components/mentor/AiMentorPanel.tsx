/**
 * AI Mentor Panel component for ForgeLab AI
 * Receives structured AI mentor responses and renders diagnostic cards,
 * Socratic questions, adaptive hints, and concept unlocks.
 */

import { AiMentorResponse, LearningStyle } from '../../types/mission'

interface AiMentorProps {
  response: AiMentorResponse | null
  learningStyle: LearningStyle
  onRetry: () => void
}

export function AiMentorPanel({ response, learningStyle, onRetry }: AiMentorProps) {
  if (!response) {
    return (
      <div className="p-6 bg-[--card-bg] rounded-2xl border [--border-color] animate-fade-in">
        <p className="text-[--text-color] text-sm">
          Waiting for AI mentor feedback...
        </p>
      </div>
    )
  }

  // Adaptive hint formatting based on learning style
  const styleLabel = learningStyle.id === 'visual' ? 'Visual' : learningStyle.id === 'analytical' ? 'Analytical' : 'Hands-On'

  const adaptiveHint = learningStyle.id === 'visual'
    ? `📊 ${response.adaptiveHint}\n\n(Visual: Consider drawing the vector breakdown showing horizontal/vertical components)`
    : learningStyle.id === 'analytical'
    ? `🧮 ${response.adaptiveHint}\n\n(Analytical: Apply proportional reasoning to adjust the relevant parameter)`
    : `⚙️ ${response.adaptiveHint}\n\n(Hands-On: Try adjusting the slider by the suggested increment and re-run)`

  return (
    <div className="p-6 bg-[--card-bg] rounded-2xl border [--border-color] animate-fade-in">
      {/* Diagnostic Badge */}
      <div className="mb-4">
        <span className="px-3 py-1 text-xs font-medium bg-[--accent-bg] text-[--accent-fg] rounded">
          {response.diagnosisTitle}
        </span>
      </div>

      {/* Socratic Question */}
      <div className="mb-4 p-4 bg-[--panel-bg] rounded-xl border [--border-color]">
        <p className="font-medium text-[--text-color]">Socratic Question:</p>
        <p className="mt-2 text-[--text-color] break-normal">{response.socraticPrompt}</p>
      </div>

      {/* Adaptive Hint */}
      <div className="mb-4 p-4 bg-[--panel-bg] rounded-xl border [--border-color]">
        <p className="font-medium text-[--text-color]">Adaptive Hint ({styleLabel}):</p>
        <p className="mt-2 text-[--text-color] break-normal">{adaptiveHint}</p>
      </div>

      {/* Relevant Concept */}
      <div className="mb-4 p-4 bg-[--panel-bg] rounded-xl border [--border-color]">
        <p className="font-medium text-[--text-color]">Relevant Concept:</p>
        <div className="mt-2 space-y-2">
          <p className="font-bold text-[--accent-fg]">{response.relevantConcept.name}</p>
          <p className="text-[--text-color] small">{response.relevantConcept.formulaOrRule}</p>
          <p className="text-[--text-color] text-sm italic">{response.relevantConcept.whyItApplies}</p>
        </div>
      </div>

      {/* Next Step Suggestion */}
      <div className="mt-4 p-4 bg-[--panel-bg] rounded-xl border [--border-color]">
        <p className="font-medium text-[--text-color]">Next Experiment:</p>
        <p className="mt-2 text-[--text-color] break-normal">{response.nextStepSuggestion}</p>
      </div>

      {/* Retry Button */}
      <div className="mt-6">
        <button
          onClick={onRetry}
          className="px-4 py-2 text-sm font-medium bg-[--primary] text-[--primary-fg] rounded hover:bg-[--primary-hover] transition-colors"
        >
          Generate New Feedback
        </button>
      </div>
    </div>
  )
}