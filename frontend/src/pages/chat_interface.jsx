import { useMemo, useState } from 'react'

export const chatConversations = []

function getRecentMessage(conversation) {
  if (!conversation?.messages?.length) {
    return 'No messages yet.'
  }

  return conversation.messages[conversation.messages.length - 1].text
}

function ChatHeader({ activeConversation, onDeleteConversation, isDarkTheme }) {
  return (
    <header className={`px-5 py-4 ${isDarkTheme ? 'border-b border-white/10' : 'border-b border-slate-200'}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className={`text-base font-semibold sm:text-lg ${isDarkTheme ? 'text-white' : 'text-slate-900'}`}>{activeConversation?.name ?? 'Select a chat'}</h1>
          <p className={`mt-1 text-xs uppercase tracking-wide ${isDarkTheme ? 'text-white/45' : 'text-slate-500'}`}>{activeConversation?.status ?? 'inactive'}</p>
        </div>
        {activeConversation?.id ? (
          <button
            type="button"
            onClick={() => onDeleteConversation(activeConversation.id)}
            className={`rounded-md px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide transition ${
              isDarkTheme
                ? 'border border-red-400/40 text-red-300 hover:border-red-300 hover:text-red-200'
                : 'border border-red-200 text-red-600 hover:border-red-300 hover:text-red-700'
            }`}
          >
            Delete Contact
          </button>
        ) : null}
      </div>
    </header>
  )
}

function MessageBubble({ message, isDarkTheme }) {
  const isMine = message.sender === 'me'

  return (
    <div className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
      <article
        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm sm:max-w-[70%] ${
          isMine
            ? 'rounded-br-md border border-cyan-300/20 bg-linear-to-br from-cyan-500/90 to-blue-600/90 text-white'
            : isDarkTheme
              ? 'rounded-bl-md border border-white/10 bg-white/5 text-white'
              : 'rounded-bl-md border border-slate-200 bg-white text-slate-800'
        }`}
      >
        <p>{message.text}</p>
        <p className={`mt-2 text-[11px] ${isMine ? 'text-white/70' : isDarkTheme ? 'text-white/45' : 'text-slate-500'}`}>{message.time}</p>
      </article>
    </div>
  )
}

function MessageList({ items, isDarkTheme }) {
  if (!items.length) {
    return (
      <section
        aria-label="Conversation messages"
        className="pretty-scrollbar flex min-h-0 flex-1 items-center justify-center overflow-y-scroll px-5 py-5"
      >
        <p className={`text-sm ${isDarkTheme ? 'text-white/45' : 'text-slate-500'}`}>No messages yet.</p>
      </section>
    )
  }

  return (
    <section
      aria-label="Conversation messages"
      className="pretty-scrollbar flex min-h-0 flex-1 flex-col gap-4 overflow-y-scroll px-5 py-5"
    >
      {items.map((message) => (
        <MessageBubble key={message.id} message={message} isDarkTheme={isDarkTheme} />
      ))}
    </section>
  )
}

function SendIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 2 11 13" />
      <path d="m22 2-7 20-4-9-9-4Z" />
    </svg>
  )
}

function MessageInput({ onSendMessage, isDisabled = false, isSending = false, isDarkTheme }) {
  const [value, setValue] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()

    const trimmedValue = value.trim()
    if (!trimmedValue || isDisabled || isSending) {
      return
    }

    const wasSent = await onSendMessage(trimmedValue)
    if (wasSent) {
      setValue('')
    }
  }

  return (
    <form
      className={`px-5 py-4 ${isDarkTheme ? 'border-t border-white/10' : 'border-t border-slate-200'}`}
      onSubmit={handleSubmit}
    >
      <label htmlFor="chat-message" className="sr-only">
        Type a message
      </label>
      <div
        className={`flex items-center gap-3 rounded-full px-3 py-2 shadow-inner ${
          isDarkTheme
            ? 'border border-white/12 bg-slate-900/75 shadow-black/35'
            : 'border border-slate-200 bg-slate-50 shadow-slate-200/60'
        }`}
      >
        <input
          id="chat-message"
          type="text"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={isDisabled ? 'Select a chat to start messaging...' : 'Type your message here...'}
          disabled={isDisabled || isSending}
          className={`w-full bg-transparent px-2 text-sm caret-cyan-300 outline-none ${
            isDarkTheme ? 'text-slate-100 placeholder:text-slate-400' : 'text-slate-900 placeholder:text-slate-500'
          }`}
        />
        <button
          type="submit"
          aria-label="Send message"
          disabled={isDisabled || isSending}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-cyan-500 text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-cyan-800/50 disabled:text-slate-400"
        >
          <SendIcon />
        </button>
      </div>
    </form>
  )
}

function ChatWindow({ activeConversation, onSendMessage, onDeleteConversation, isSendingMessage = false, isDarkTheme }) {
  return (
    <section
      className={`flex h-full min-h-0 flex-1 flex-col rounded-[28px] shadow-[0_24px_80px_rgba(0,0,0,0.35)] ${
        isDarkTheme ? 'border border-white/10 bg-[#111111]' : 'border border-slate-200 bg-white'
      }`}
    >
      <ChatHeader activeConversation={activeConversation} onDeleteConversation={onDeleteConversation} isDarkTheme={isDarkTheme} />
      <MessageList items={activeConversation?.messages ?? []} isDarkTheme={isDarkTheme} />
      <MessageInput
        onSendMessage={onSendMessage}
        isDisabled={!activeConversation?.id}
        isSending={isSendingMessage}
        isDarkTheme={isDarkTheme}
      />
    </section>
  )
}

function Sidebar({ items, activeId, onSelectConversation, isDarkTheme }) {
  const [query, setQuery] = useState('')
  const filteredItems = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()

    if (!normalizedQuery) {
      return items
    }

    return items.filter((item) => {
      const recentMessage = getRecentMessage(item).toLowerCase()
      return item.name.toLowerCase().includes(normalizedQuery) || recentMessage.includes(normalizedQuery)
    })
  }, [items, query])

  return (
    <aside
      className={`flex h-full w-full min-h-0 flex-col rounded-[28px] p-4 shadow-[0_24px_80px_rgba(0,0,0,0.28)] ${
        isDarkTheme ? 'border border-white/10 bg-[#111111]' : 'border border-slate-200 bg-white/90'
      }`}
    >
      <label htmlFor="chat-search" className="sr-only">
        Search chats
      </label>
      <input
        id="chat-search"
        type="search"
        placeholder="Search chats"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className={`rounded-full px-4 py-3 text-sm outline-none ${
          isDarkTheme
            ? 'border border-white/10 bg-black/30 text-white placeholder:text-white/35 focus:border-white/20'
            : 'border border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-500 focus:border-slate-300'
        }`}
      />
      <div className="pretty-scrollbar mt-4 flex min-h-0 flex-1 flex-col gap-2 overflow-y-scroll">
        {filteredItems.map((item) => {
          const isActive = item.id === activeId

          return (
            <div
              key={item.id}
              className={`flex items-center gap-2 rounded-2xl border px-3 py-3 transition ${
                isActive
                  ? isDarkTheme
                    ? 'border-white/20 bg-white/10 shadow-sm'
                    : 'border-slate-200 bg-slate-100 shadow-sm'
                  : isDarkTheme
                    ? 'border-transparent bg-transparent hover:border-white/10 hover:bg-white/4'
                    : 'border-transparent bg-transparent hover:border-slate-200 hover:bg-slate-50'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectConversation(item.id)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                    isDarkTheme ? 'bg-white/10 text-white' : 'bg-slate-200 text-slate-800'
                  }`}
                >
                  {item.avatar}
                </div>
                <div className="min-w-0">
                  <p className={`truncate text-sm font-medium ${isDarkTheme ? 'text-white' : 'text-slate-900'}`}>{item.name}</p>
                  <p className={`truncate text-xs ${isDarkTheme ? 'text-white/50' : 'text-slate-500'}`}>{getRecentMessage(item)}</p>
                </div>
              </button>
            </div>
          )
        })}
      </div>
    </aside>
  )
}

export function ChatInterfaceMain({ activeConversation, onSendMessage, onDeleteConversation, isSendingMessage, isDarkTheme }) {
  return (
    <ChatWindow
      activeConversation={activeConversation}
      onSendMessage={onSendMessage}
      onDeleteConversation={onDeleteConversation}
      isSendingMessage={isSendingMessage}
      isDarkTheme={isDarkTheme}
    />
  )
}

export function ChatSidebar({
  items = chatConversations,
  activeId,
  onSelectConversation = () => {},
  isDarkTheme,
}) {
  return (
    <Sidebar
      items={items}
      activeId={activeId}
      onSelectConversation={onSelectConversation}
      isDarkTheme={isDarkTheme}
    />
  )
}

export default function ChatInterface() {
  const [activeConversationId, setActiveConversationId] = useState(chatConversations[0]?.id ?? null)
  const activeConversation = useMemo(
    () => chatConversations.find((item) => item.id === activeConversationId) ?? chatConversations[0],
    [activeConversationId]
  )

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 md:flex-row">
      <div className="flex min-h-0 w-full md:w-[65%]">
        <ChatWindow
          activeConversation={activeConversation}
          onSendMessage={async () => false}
          onDeleteConversation={() => {}}
          isDarkTheme
        />
      </div>
      <div className="flex min-h-0 w-full md:w-[35%]">
        <Sidebar
          items={chatConversations}
          activeId={activeConversation?.id}
          onSelectConversation={setActiveConversationId}
          isDarkTheme
        />
      </div>
    </div>
  )
}
