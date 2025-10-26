'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Send, Moon, Sun, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Message {
  id: string
  text: string
  sender: 'user' | 'bot'
  timestamp: Date
  sources?: string[]
  confidence?: number
}

interface AgentResponse {
  response: string
  confidence?: number
  sources?: string[]
  metadata?: {
    conversation_context?: string
    processing_time?: string
  }
}

export default function HomePage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [darkMode, setDarkMode] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-scroll to latest message
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages])

  // Apply dark mode to document
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [darkMode])

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!input.trim()) return

    const userMessage: Message = {
      id: Date.now().toString(),
      text: input,
      sender: 'user',
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setError(null)
    setLoading(true)

    try {
      const startTime = Date.now()
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: input,
          agent_id: '68fdee9ebe2defc486f45a2f',
        }),
      })

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`)
      }

      const data = await res.json()
      const processingTime = ((Date.now() - startTime) / 1000).toFixed(1)

      // Handle parsed response from /api/agent
      let botResponse: AgentResponse = {
        response: '',
        confidence: 0,
        sources: [],
        metadata: { processing_time: `${processingTime}s` },
      }

      // The /api/agent endpoint auto-parses JSON, so data.response should be a string
      if (data.success && data.response) {
        try {
          // Try to parse response if it's a JSON string
          if (typeof data.response === 'string') {
            const parsed = JSON.parse(data.response)
            botResponse = {
              response: parsed.response || data.response,
              confidence: parsed.confidence || 0.85,
              sources: parsed.sources || [],
              metadata: {
                conversation_context: parsed.metadata?.conversation_context || '',
                processing_time: `${processingTime}s`,
              },
            }
          } else if (typeof data.response === 'object') {
            botResponse = {
              response: data.response.response || JSON.stringify(data.response),
              confidence: data.response.confidence || 0.85,
              sources: data.response.sources || [],
              metadata: {
                conversation_context:
                  data.response.metadata?.conversation_context || '',
                processing_time: `${processingTime}s`,
              },
            }
          }
        } catch {
          // If parsing fails, use response as-is
          botResponse = {
            response:
              typeof data.response === 'string'
                ? data.response
                : JSON.stringify(data.response),
            confidence: 0.5,
            sources: [],
            metadata: { processing_time: `${processingTime}s` },
          }
        }
      }

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: botResponse.response,
        sender: 'bot',
        timestamp: new Date(),
        sources: botResponse.sources,
        confidence: botResponse.confidence,
      }

      setMessages((prev) => [...prev, botMessage])
    } catch (err) {
      console.error('Error:', err)
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to get response. Please try again.'
      )
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: 'Sorry, I encountered an error while processing your question. Please try again.',
        sender: 'bot',
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  return (
    <div
      className={cn(
        'min-h-screen transition-colors duration-300',
        darkMode ? 'bg-gray-950' : 'bg-white'
      )}
    >
      {/* Error notification */}
      {error && (
        <div
          className={cn(
            'fixed top-4 right-4 p-4 rounded-lg shadow-lg border z-50 max-w-md',
            darkMode
              ? 'bg-red-900 border-red-700 text-red-100'
              : 'bg-red-50 border-red-200 text-red-900'
          )}
        >
          {error}
        </div>
      )}

      {/* Header / App Bar */}
      <header
        className={cn(
          'sticky top-0 z-40 border-b transition-colors duration-300',
          darkMode
            ? 'bg-gray-900 border-gray-800'
            : 'bg-white border-gray-100'
        )}
      >
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'w-10 h-10 rounded-lg flex items-center justify-center font-bold text-lg',
                darkMode
                  ? 'bg-gradient-to-br from-blue-500 to-purple-600'
                  : 'bg-gradient-to-br from-blue-600 to-purple-700'
              )}
            >
              <span className="text-white">PK</span>
            </div>
            <div>
              <h1
                className={cn(
                  'text-xl font-semibold',
                  darkMode ? 'text-white' : 'text-gray-900'
                )}
              >
                Khush's Knowledge
              </h1>
              <p
                className={cn(
                  'text-xs',
                  darkMode ? 'text-gray-400' : 'text-gray-500'
                )}
              >
                Ask anything about patelkhush.com
              </p>
            </div>
          </div>

          <button
            onClick={() => setDarkMode(!darkMode)}
            className={cn(
              'p-2 rounded-lg transition-colors duration-200',
              darkMode
                ? 'bg-gray-800 hover:bg-gray-700 text-yellow-400'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
            )}
            aria-label="Toggle dark mode"
          >
            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
      </header>

      {/* Main chat area */}
      <main className="max-w-4xl mx-auto h-[calc(100vh-180px)] flex flex-col">
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-4">
            {messages.length === 0 ? (
              <div className="h-full flex items-center justify-center">
                <Card
                  className={cn(
                    'p-8 text-center max-w-md',
                    darkMode
                      ? 'bg-gray-900 border-gray-800'
                      : 'bg-gray-50 border-gray-200'
                  )}
                >
                  <div
                    className={cn(
                      'text-5xl mb-4',
                      darkMode ? 'text-gray-700' : 'text-gray-300'
                    )}
                  >
                    ~
                  </div>
                  <h2
                    className={cn(
                      'text-xl font-semibold mb-2',
                      darkMode ? 'text-white' : 'text-gray-900'
                    )}
                  >
                    Ask me anything!
                  </h2>
                  <p
                    className={cn(
                      'text-sm',
                      darkMode ? 'text-gray-400' : 'text-gray-600'
                    )}
                  >
                    I can answer questions about patelkhush.com. Start by asking
                    me something!
                  </p>
                </Card>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    'flex',
                    msg.sender === 'user' ? 'justify-end' : 'justify-start'
                  )}
                >
                  <div
                    className={cn(
                      'max-w-xs lg:max-w-2xl px-4 py-3 rounded-2xl',
                      msg.sender === 'user'
                        ? darkMode
                          ? 'bg-blue-600 text-white'
                          : 'bg-blue-500 text-white'
                        : darkMode
                          ? 'bg-gray-800 text-gray-100'
                          : 'bg-gray-100 text-gray-900'
                    )}
                  >
                    <p className="text-sm leading-relaxed">{msg.text}</p>

                    {msg.sender === 'bot' && msg.sources && msg.sources.length > 0 && (
                      <div
                        className={cn(
                          'mt-3 pt-3 border-t text-xs',
                          darkMode
                            ? 'border-gray-700 text-gray-400'
                            : 'border-gray-200 text-gray-600'
                        )}
                      >
                        <div className="font-semibold mb-1">Sources:</div>
                        <ul className="space-y-1">
                          {msg.sources.map((source, idx) => (
                            <li key={idx} className="flex items-start gap-1">
                              <span>•</span>
                              <span>{source}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {msg.sender === 'bot' && msg.confidence !== undefined && (
                      <div
                        className={cn(
                          'mt-2 text-xs',
                          darkMode
                            ? 'text-gray-500'
                            : 'text-gray-500'
                        )}
                      >
                        Confidence: {(msg.confidence * 100).toFixed(0)}%
                      </div>
                    )}

                    <span
                      className={cn(
                        'text-xs mt-1 block',
                        msg.sender === 'user'
                          ? darkMode
                            ? 'text-blue-100'
                            : 'text-blue-100'
                          : darkMode
                            ? 'text-gray-500'
                            : 'text-gray-500'
                      )}
                    >
                      {msg.timestamp.toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              ))
            )}
            {loading && (
              <div className="flex justify-start">
                <div
                  className={cn(
                    'px-4 py-3 rounded-2xl',
                    darkMode
                      ? 'bg-gray-800 text-gray-100'
                      : 'bg-gray-100 text-gray-900'
                  )}
                >
                  <div className="flex items-center gap-2">
                    <Loader2 size={16} className="animate-spin" />
                    <span className="text-sm">Thinking...</span>
                  </div>
                </div>
              </div>
            )}
            <div ref={scrollRef} />
          </div>
        </ScrollArea>
      </main>

      {/* Input area */}
      <footer
        className={cn(
          'border-t transition-colors duration-300',
          darkMode
            ? 'bg-gray-900 border-gray-800'
            : 'bg-white border-gray-100'
        )}
      >
        <div className="max-w-4xl mx-auto px-4 py-4">
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <Input
              ref={inputRef}
              type="text"
              placeholder="Ask me anything about patelkhush.com..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              className={cn(
                'flex-1 border-none rounded-full px-4',
                darkMode
                  ? 'bg-gray-800 text-white placeholder:text-gray-500 focus:bg-gray-700'
                  : 'bg-gray-100 text-gray-900 placeholder:text-gray-500 focus:bg-gray-50'
              )}
              aria-label="Chat input"
            />
            <Button
              type="submit"
              disabled={loading || !input.trim()}
              className={cn(
                'px-4 rounded-full transition-all duration-200',
                darkMode
                  ? 'bg-blue-600 hover:bg-blue-700 text-white disabled:bg-gray-700'
                  : 'bg-blue-500 hover:bg-blue-600 text-white disabled:bg-gray-300'
              )}
              aria-label="Send message"
            >
              <Send size={20} />
            </Button>
          </form>
        </div>
      </footer>
    </div>
  )
}
