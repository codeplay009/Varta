import { useEffect, useMemo, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Navbar from './components/navbar'
import { chatConversations, ChatInterfaceMain, ChatSidebar } from './pages/chat_interface'
import LoginSignUp from './pages/login_SignUp'
import { useAuth } from './hooks/useAuth'
import api from './services/api'

const SAVED_CONVERSATIONS_KEY = 'varta-saved-conversations'
const HIDDEN_CONVERSATION_IDS_KEY = 'varta-hidden-conversation-ids'

function getInitials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'NA'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

function getConversationDisplayParticipant(conversation, requestedEmail) {
  const normalizedRequestedEmail = requestedEmail.trim().toLowerCase()
  const participants = conversation.participants || []
  return participants.find((participant) => participant.email?.toLowerCase() === normalizedRequestedEmail) || participants[0]
}

function getConversationDisplayParticipantByCurrentUser(conversation, currentUserEmail) {
  const participants = conversation.participants || []
  if (!participants.length) {
    return null
  }

  if (!currentUserEmail) {
    return participants[0]
  }

  return (
    participants.find((participant) => participant.email?.toLowerCase() !== currentUserEmail.toLowerCase()) ||
    participants[0]
  )
}

function formatMessageTime(dateLike) {
  const date = new Date(dateLike)
  if (Number.isNaN(date.getTime())) {
    return 'Now'
  }

  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function ChatPage({ isDarkTheme, onToggleTheme, onLogout }) {
  const [conversations, setConversations] = useState(() => {
    const savedConversations = localStorage.getItem(SAVED_CONVERSATIONS_KEY)
    if (!savedConversations) {
      return chatConversations
    }

    try {
      const parsedConversations = JSON.parse(savedConversations)
      return Array.isArray(parsedConversations) ? parsedConversations : chatConversations
    } catch {
      return chatConversations
    }
  })
  const [activeConversationId, setActiveConversationId] = useState(() => {
    const savedConversations = localStorage.getItem(SAVED_CONVERSATIONS_KEY)
    if (!savedConversations) {
      return chatConversations[0]?.id ?? null
    }

    try {
      const parsedConversations = JSON.parse(savedConversations)
      return parsedConversations[0]?.id ?? null
    } catch {
      return chatConversations[0]?.id ?? null
    }
  })
  const [currentUserId, setCurrentUserId] = useState(null)
  const [currentUserEmail, setCurrentUserEmail] = useState(null)
  const [isSendingMessage, setIsSendingMessage] = useState(false)
  const activeConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === activeConversationId) ?? conversations[0],
    [activeConversationId, conversations]
  )

  useEffect(() => {
    localStorage.setItem(SAVED_CONVERSATIONS_KEY, JSON.stringify(conversations))
  }, [conversations])

  useEffect(() => {
    let isMounted = true

    async function loadConversations() {
      try {
        const [meResponse, conversationsResponse] = await Promise.all([
          api.get('/auth/me'),
          api.get('/chat/conversations'),
        ])
        if (!isMounted) {
          return
        }

        const myUser = meResponse.data?.user
        const myUserId = myUser?.id || myUser?._id || null
        const myUserEmail = myUser?.email?.toLowerCase() || null
        setCurrentUserId(myUserId)
        setCurrentUserEmail(myUserEmail)

        const hiddenConversationIds = new Set(JSON.parse(localStorage.getItem(HIDDEN_CONVERSATION_IDS_KEY) || '[]'))
        const existingConversationMap = new Map(conversations.map((conversation) => [conversation.id, conversation]))
        const apiConversations = conversationsResponse.data?.conversations || []
        const mappedConversations = apiConversations
          .filter((conversation) => !hiddenConversationIds.has(conversation.id))
          .map((conversation) => {
            const displayParticipant = getConversationDisplayParticipantByCurrentUser(conversation, myUserEmail)
            const previous = existingConversationMap.get(conversation.id)
            return {
              id: conversation.id,
              name: displayParticipant?.fullName || displayParticipant?.email || 'Unknown User',
              avatar: getInitials(displayParticipant?.fullName || displayParticipant?.email || 'Unknown User'),
              status: 'active',
              messages: previous?.messages || [],
            }
          })

        setConversations(mappedConversations)
        setActiveConversationId((currentId) => {
          if (mappedConversations.some((conversation) => conversation.id === currentId)) {
            return currentId
          }
          return mappedConversations[0]?.id ?? null
        })
      } catch {
        // Keep locally saved conversations when server fetch fails.
      }
    }

    loadConversations()
    return () => {
      isMounted = false
    }
  }, [])

  const loadMessagesForConversation = async (conversationId) => {
    if (!conversationId) {
      return
    }

    try {
      const response = await api.get(`/chat/conversations/${conversationId}/messages?limit=100`)
      const apiMessages = response.data?.messages || []
      const mappedMessages = apiMessages.map((message) => ({
        id: message.id,
        sender:
          message?.sender?.id === currentUserId ||
          message?.sender?.email?.toLowerCase() === currentUserEmail
            ? 'me'
            : 'other',
        text: message.text,
        time: formatMessageTime(message.createdAt),
      }))

      setConversations((currentConversations) =>
        currentConversations.map((conversation) =>
          conversation.id === conversationId
            ? { ...conversation, messages: mappedMessages }
            : conversation
        )
      )
    } catch {
      // Keep the currently loaded messages on fetch failure.
    }
  }

  const handleSelectConversation = (conversationId) => {
    setActiveConversationId(conversationId)
    loadMessagesForConversation(conversationId)
  }

  useEffect(() => {
    if (!activeConversation?.id) {
      return
    }

    if ((activeConversation.messages || []).length > 0) {
      return
    }

    loadMessagesForConversation(activeConversation.id)
  }, [activeConversation?.id, currentUserId, currentUserEmail])

  const handleDeleteConversation = (conversationId) => {
    const hiddenConversationIds = new Set(JSON.parse(localStorage.getItem(HIDDEN_CONVERSATION_IDS_KEY) || '[]'))
    hiddenConversationIds.add(conversationId)
    localStorage.setItem(HIDDEN_CONVERSATION_IDS_KEY, JSON.stringify([...hiddenConversationIds]))

    setConversations((currentConversations) => {
      const filteredConversations = currentConversations.filter((conversation) => conversation.id !== conversationId)
      setActiveConversationId((currentId) => {
        if (currentId !== conversationId) {
          return currentId
        }
        return filteredConversations[0]?.id ?? null
      })
      return filteredConversations
    })
  }

  const handleAddContact = async () => {
    const emailInput = window.prompt('Enter the contact email:')
    if (!emailInput) {
      return
    }

    const participantEmail = emailInput.trim().toLowerCase()
    if (!participantEmail) {
      return
    }

    try {
      const response = await api.post('/chat/conversations/direct', { participantEmail })
      const apiConversation = response.data?.conversation

      if (!apiConversation?.id) {
        throw new Error('Conversation was not returned.')
      }

      const displayParticipant = getConversationDisplayParticipant(apiConversation, participantEmail)
      const mappedConversation = {
        id: apiConversation.id,
        name: displayParticipant?.fullName || displayParticipant?.email || 'Unknown User',
        avatar: getInitials(displayParticipant?.fullName || displayParticipant?.email || 'Unknown User'),
        status: 'active',
        messages: [],
      }

      const hiddenConversationIds = new Set(JSON.parse(localStorage.getItem(HIDDEN_CONVERSATION_IDS_KEY) || '[]'))
      if (hiddenConversationIds.has(mappedConversation.id)) {
        hiddenConversationIds.delete(mappedConversation.id)
        localStorage.setItem(HIDDEN_CONVERSATION_IDS_KEY, JSON.stringify([...hiddenConversationIds]))
      }

      setConversations((currentConversations) => {
        const exists = currentConversations.some((conversation) => conversation.id === mappedConversation.id)
        if (exists) {
          return currentConversations.map((conversation) =>
            conversation.id === mappedConversation.id ? { ...conversation, ...mappedConversation } : conversation
          )
        }
        return [mappedConversation, ...currentConversations]
      })

      setActiveConversationId(mappedConversation.id)
    } catch (error) {
      const message = error?.response?.data?.message || 'Unable to add contact.'
      window.alert(message)
    }
  }

  const handleSendMessage = async (text) => {
    if (!activeConversation?.id) {
      window.alert('Please select a contact first.')
      return false
    }

    try {
      setIsSendingMessage(true)
      const response = await api.post(`/chat/conversations/${activeConversation.id}/messages`, { text })
      const apiMessage = response.data?.message
      const localMessage = {
        id: apiMessage?.id || `${Date.now()}`,
        sender: 'me',
        text: apiMessage?.text || text,
        time: formatMessageTime(apiMessage?.createdAt || new Date()),
      }

      setConversations((currentConversations) =>
        currentConversations.map((conversation) =>
          conversation.id === activeConversation.id
            ? { ...conversation, messages: [...(conversation.messages || []), localMessage] }
            : conversation
        )
      )

      return true
    } catch (error) {
      const message = error?.response?.data?.message || 'Failed to send message.'
      window.alert(message)
      return false
    } finally {
      setIsSendingMessage(false)
    }
  }

  return (
    <div className={`h-screen w-full overflow-hidden px-3 py-4 transition-colors duration-300 sm:px-4 lg:px-5 ${isDarkTheme ? 'bg-gray-600' : 'bg-gray-400'}`}>
      <div className="mx-auto flex h-full w-full max-w-[1600px] flex-col gap-4 md:flex-row md:gap-3">
        <section className="flex min-h-0 w-full flex-col gap-4 md:w-[65%]">
          <Navbar
            isDarkTheme={isDarkTheme}
            onToggleTheme={onToggleTheme}
            onLogout={onLogout}
            onAddContact={handleAddContact}
          />
          <div className="min-h-0 flex-1">
            <ChatInterfaceMain
              activeConversation={activeConversation}
              onSendMessage={handleSendMessage}
              onDeleteConversation={handleDeleteConversation}
              isSendingMessage={isSendingMessage}
              isDarkTheme={isDarkTheme}
            />
          </div>
        </section>
        <aside className="flex min-h-0 w-full md:h-full md:w-[35%]">
          <ChatSidebar
            items={conversations}
            activeId={activeConversation?.id}
            onSelectConversation={handleSelectConversation}
            isDarkTheme={isDarkTheme}
          />
        </aside>
      </div>
    </div>
  )
}

function App() {
  const [isDarkTheme, setIsDarkTheme] = useState(true)
  const { isAuthenticated, isAuthLoading, logout } = useAuth()

  const handleToggleTheme = () => {
    setIsDarkTheme((currentTheme) => !currentTheme)
  }

  const handleLogout = async () => {
    await logout()
  }

  if (isAuthLoading) {
    return <div className="min-h-screen bg-slate-950" />
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          isAuthenticated
            ? <Navigate to="/chat" replace />
            : (
              <div className={`min-h-screen transition-colors duration-300 ${isDarkTheme ? 'bg-gray-700' : 'bg-slate-100'}`}>
                <LoginSignUp isDarkTheme={isDarkTheme} />
              </div>
            )
        }
      />
      <Route
        path="/chat"
        element={
          isAuthenticated
            ? (
              <ChatPage
                isDarkTheme={isDarkTheme}
                onToggleTheme={handleToggleTheme}
                onLogout={handleLogout}
              />
            )
            : <Navigate to="/login" replace />
        }
      />
      <Route path="*" element={<Navigate to={isAuthenticated ? '/chat' : '/login'} replace />} />
    </Routes>
  )
}

export default App
