import { useState } from 'react'
import {
  ArrowUpRight, ChevronDown, CodeXml, FolderOpen, GraduationCap, Sparkles, SquareTerminal,
} from 'lucide-react'

const suggestedQuestions = [
  { icon: CodeXml, text: 'What technical skills do you have?' },
  { icon: FolderOpen, text: 'Can you walk me through one of your projects?' },
  { icon: GraduationCap, text: 'What is your educational background?' },
  { icon: SquareTerminal, text: 'What experience do you have with Python?' },
]

export default function Profile({ sendQuestion, isLoading }) {
  const [isExpanded, setIsExpanded] = useState(false)

  return (
    <aside className="profile" aria-label="Candidate profile">
      <div className="profile-intro">
        <div className="monogram" aria-hidden="true">CK</div>
        <div>
          <h1>Chandan Kumar</h1>
          <p><Sparkles size={17} aria-hidden="true" /> AI portfolio assistant</p>
        </div>
      </div>

      <h2 className="suggestions-heading">Suggested questions</h2>
      <button
        className="suggestions-toggle"
        aria-expanded={isExpanded}
        aria-controls="suggestions"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        Suggested questions
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      <div id="suggestions" className={isExpanded ? 'suggested-questions expanded' : 'suggested-questions'}>
        {suggestedQuestions.map(({ icon: Icon, text }) => (
          <button
            key={text}
            disabled={isLoading}
            onClick={() => {
              setIsExpanded(false)
              sendQuestion(text)
            }}
          >
            <Icon className="question-icon" size={21} aria-hidden="true" />
            {text}
            <ArrowUpRight className="question-arrow" size={17} aria-hidden="true" />
          </button>
        ))}
      </div>
    </aside>
  )
}
