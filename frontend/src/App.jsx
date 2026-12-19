import { memo, useLayoutEffect, useRef, useState } from 'react'
import { Plus, RotateCw, Send, Sparkles } from 'lucide-react'
import Markdown from 'react-markdown'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'
import Profile from './Profile.jsx'
import assistantImage from './assets/assistant.webp'
import './App.css'

export default function App() {
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState([])
  const isLoading = messages.some(message => message.isLoading)
  const pendingRequest = useRef(null)
  const conversation = useRef(null)
  const followLatest = useRef(true)

  // Let someone scroll up to read earlier text while the reply keeps growing.
  function handleScroll(event) {
    const { scrollHeight, scrollTop, clientHeight } = event.currentTarget
    followLatest.current = scrollHeight - scrollTop - clientHeight < 32
  }

  useLayoutEffect(() => {
    const chat = conversation.current
    if (chat && followLatest.current) chat.scrollTop = chat.scrollHeight
  }, [messages])

  async function sendQuestion(text, retryIndex = null) {
    const currentQuestion = text.trim()
    if (!currentQuestion || isLoading) return

    const controller = new AbortController()
    pendingRequest.current = controller
    const messageIndex = retryIndex ?? messages.length
    followLatest.current = retryIndex === null || retryIndex === messages.length - 1

    // Every chunk and retry updates the same question in the conversation.
    function updateMessage(reply) {
      if (controller.signal.aborted) return
      const updatedMessages = [...messages]
      updatedMessages[messageIndex] = { question: currentQuestion, ...reply }
      setMessages(updatedMessages)
    }

    updateMessage({ isLoading: true })
    let answer = ''
    let error = ''

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/plain' },
        body: JSON.stringify({ question: currentQuestion }),
        signal: controller.signal,
      })

      if (!response.ok) {
        error = 'The assistant couldn’t answer right now. Please try again.'
      } else if (response.headers.get('content-type')?.startsWith('text/plain') && response.body) {
        // Decode across chunks so a character split between packets stays intact.
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
        while (true) {
          const { value, done } = await reader.read()
          if (done) break
          answer += value
          updateMessage({ answer, isLoading: true })
        }
      } else {
        // Older servers return the whole reply as JSON.
        const data = await response.json()
        if (typeof data?.answer === 'string') answer = data.answer
      }
      if (!error && !answer.trim()) {
        error = 'The assistant returned an incomplete reply. Please try again.'
      }
    } catch (requestError) {
      if (answer) {
        error = 'The connection was interrupted before the answer was complete.'
      } else if (requestError instanceof SyntaxError) {
        error = 'The assistant returned an unreadable reply. Please try again.'
      } else {
        error = 'Couldn’t reach the assistant. Check your connection and try again.'
      }
    }

    // New chat may have cleared this conversation while we were waiting.
    if (controller.signal.aborted) return
    pendingRequest.current = null
    updateMessage({ answer, error })
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (!isLoading && question.trim()) {
      sendQuestion(question)
      setQuestion('')
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      event.currentTarget.form.requestSubmit()
    }
  }

  function startNewChat() {
    pendingRequest.current?.abort()
    setMessages([])
    setQuestion('')
  }

  return (
    <>
      <header className="site-header">
        <div className="header-content">
          <div className="wordmark">
            <img src="/favicon.svg" width="36" height="36" alt="" />
            knowme<span>AI</span>
          </div>
          <button className="new-chat" onClick={startNewChat}>
            <Plus size={18} aria-hidden="true" /> New chat
          </button>
        </div>
      </header>

      <main>
        <Profile sendQuestion={sendQuestion} isLoading={isLoading} />
        <section className="chat-panel" aria-label="Portfolio chat">
          <div role="status" className="visually-hidden">
            {isLoading && 'Preparing an answer…'}
          </div>
          {messages.length === 0 ? (
            <div className="welcome">
              <img src={assistantImage} alt="" width="940" height="470" />
              <h2>Ask me about <span>Chandan’s</span><br /> skills, projects, or education.</h2>
            </div>
          ) : (
            <div
              className="conversation"
              role="region"
              aria-label="Conversation"
              tabIndex={0}
              ref={conversation}
              onScroll={handleScroll}
            >
              {messages.map((message, index) => (
                <ChatMessage
                  key={index}
                  message={message}
                  onRetry={() => sendQuestion(message.question, index)}
                  isLoading={isLoading}
                />
              ))}
            </div>
          )}

          <form className="chat-composer" onSubmit={handleSubmit}>
            <textarea
              aria-label="Ask a question about Chandan"
              placeholder="Ask about Chandan…"
              rows={1}
              value={question}
              onChange={event => setQuestion(event.target.value)}
              onKeyDown={handleKeyDown}
            />
            <button type="submit" disabled={isLoading || !question.trim()}>
              Send <Send size={17} aria-hidden="true" />
            </button>
          </form>
          <p className="keyboard-hint">
            <kbd>Enter</kbd> to send
            <span aria-hidden="true">·</span>
            <kbd>Shift</kbd> + <kbd>Enter</kbd> for a new line
          </p>
        </section>
      </main>
    </>
  )
}

function ChatMessage({ message, onRetry, isLoading }) {
  return (
    <article className="chat-message">
      <div className="user-question" role="group" aria-label="You">{message.question}</div>
      <div className="assistant-reply">
        <div className="assistant-label">
          <Sparkles size={17} aria-hidden="true" /> AI assistant
          {message.isLoading && <span className="stream-indicator" aria-hidden="true" />}
        </div>
        {message.isLoading && !message.answer?.trim() && (
          <p className="loading" aria-hidden="true">Preparing an answer…</p>
        )}
        <div className="answer" aria-live="polite" aria-busy={message.isLoading} aria-atomic="true">
          <FormattedAnswer text={message.answer} />
        </div>
        {message.error && (
          <div className="request-error" role="alert">
            <p>{message.error}</p>
            <button onClick={onRetry} disabled={isLoading}>
              <RotateCw size={16} aria-hidden="true" /> Retry
            </button>
          </div>
        )}
      </div>
    </article>
  )
}

// Only reformat the answer that received new text.
const FormattedAnswer = memo(function FormattedAnswer({ text }) {
  return (
    <Markdown skipHtml remarkPlugins={[remarkGfm, remarkBreaks]} disallowedElements={['img']}>
      {text}
    </Markdown>
  )
})
