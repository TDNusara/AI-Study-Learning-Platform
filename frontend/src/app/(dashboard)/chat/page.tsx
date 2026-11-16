'use client';

import { useEffect, useState, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { 
  BrainCircuit, 
  Send, 
  Plus, 
  MessageSquare, 
  Trash2, 
  BookOpen, 
  FileText, 
  ExternalLink, 
  ChevronDown, 
  ChevronUp, 
  Loader2, 
  Sparkles, 
  HelpCircle,
  Clock
} from 'lucide-react';
import { aiService } from '@/services/aiService';
import { subjectService } from '@/services/subjectService';
import { documentService } from '@/services/documentService';
import { Conversation, Message, Citation } from '@/types/chat';
import { Subject } from '@/types/subject';
import { Document } from '@/types/document';

const PROMPT_SUGGESTIONS = [
  'Explain the main concepts from my notes step-by-step',
  'What are the key definitions and formulas covered in this course?',
  'Can you test me on the most important points with an example question?',
  'Compare and contrast the primary mechanisms mentioned in my slides',
];

export default function ChatPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  
  // Scoping options
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('ALL');
  const [selectedDocumentId, setSelectedDocumentId] = useState<string>('ALL');

  // Input & loading
  const [inputQuestion, setInputQuestion] = useState('');
  const [loadingAnswer, setLoadingAnswer] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  // Citation expansion states: messageId -> boolean
  const [expandedCitations, setExpandedCitations] = useState<{ [key: string]: boolean }>({});

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [convs, subs, docs] = await Promise.all([
          aiService.getConversations(),
          subjectService.getAll(),
          documentService.getAll(),
        ]);
        setConversations(convs);
        setSubjects(subs);
        setDocuments(docs);

        if (convs.length > 0) {
          selectConversation(convs[0].id);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setInitialLoading(false);
      }
    };

    loadInitialData();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, loadingAnswer]);

  const selectConversation = async (id: string) => {
    setActiveConversationId(id);
    try {
      const fullConv = await aiService.getConversationById(id);
      setMessages(fullConv.messages || []);
      if (fullConv.subjectId) {
        setSelectedSubjectId(fullConv.subjectId);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const startNewChat = () => {
    setActiveConversationId(null);
    setMessages([]);
  };

  const handleDeleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this chat session?')) return;

    try {
      await aiService.deleteConversation(id);
      const remaining = conversations.filter((c) => c.id !== id);
      setConversations(remaining);
      if (activeConversationId === id) {
        if (remaining.length > 0) {
          selectConversation(remaining[0].id);
        } else {
          startNewChat();
        }
      }
    } catch (err: any) {
      alert(err.message || 'Failed to delete conversation');
    }
  };

  const handleSend = async (questionToSend?: string) => {
    const query = questionToSend || inputQuestion;
    if (!query.trim() || loadingAnswer) return;

    const userMessageDraft: Message = {
      id: `temp-${Date.now()}`,
      conversationId: activeConversationId || '',
      sender: 'USER',
      content: query.trim(),
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessageDraft]);
    setInputQuestion('');
    setLoadingAnswer(true);

    try {
      const res = await aiService.askQuestion({
        conversationId: activeConversationId || undefined,
        subjectId: selectedSubjectId === 'ALL' ? undefined : selectedSubjectId,
        documentId: selectedDocumentId === 'ALL' ? undefined : selectedDocumentId,
        question: query.trim(),
      });

      const assistantMessage: Message = {
        id: res.messageId,
        conversationId: res.conversationId,
        sender: 'ASSISTANT',
        content: res.answer,
        citations: res.citations,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMessage]);

      if (!activeConversationId) {
        setActiveConversationId(res.conversationId);
        // Refresh conversations list
        const updatedConvs = await aiService.getConversations();
        setConversations(updatedConvs);
      }
    } catch (err: any) {
      const errorMessage: Message = {
        id: `err-${Date.now()}`,
        conversationId: activeConversationId || '',
        sender: 'ASSISTANT',
        content: `⚠️ **Error generating response:** ${err.message || 'Please check your connection and try again.'}`,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoadingAnswer(false);
    }
  };

  const toggleCitations = (msgId: string) => {
    setExpandedCitations((prev) => ({
      ...prev,
      [msgId]: !prev[msgId],
    }));
  };

  const filteredDocuments = documents.filter((d) =>
    selectedSubjectId === 'ALL' ? true : d.subjectId === selectedSubjectId
  );

  return (
    <div className="flex h-[calc(100vh-6.5rem)] rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-sm">
      {/* Sidebar: Conversation History */}
      <div className="hidden md:flex w-72 flex-col border-r border-slate-200 bg-slate-50/50">
        <div className="p-4 border-b border-slate-200">
          <button
            onClick={startNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition"
          >
            <Plus className="h-4 w-4" />
            New Chat Session
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          <span className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Recent Sessions
          </span>

          {conversations.length === 0 ? (
            <p className="px-3 py-4 text-xs text-slate-400 italic">No previous chats</p>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.id}
                onClick={() => selectConversation(conv.id)}
                className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold cursor-pointer transition ${
                  activeConversationId === conv.id
                    ? 'bg-blue-100/80 text-blue-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <MessageSquare className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-blue-600" />
                  <span className="truncate">{conv.title}</span>
                </div>

                <button
                  onClick={(e) => handleDeleteConversation(conv.id, e)}
                  title="Delete chat"
                  className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-600 transition p-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main Chat Pane */}
      <div className="flex flex-1 flex-col bg-white">
        {/* Scoping Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-3 bg-slate-50/30">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
              <BrainCircuit className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">AI Study Assistant</h2>
              <p className="text-[11px] text-slate-500">Grounded strictly in your uploaded materials</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Subject Selector */}
            <select
              value={selectedSubjectId}
              onChange={(e) => {
                setSelectedSubjectId(e.target.value);
                setSelectedDocumentId('ALL');
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm focus:border-blue-500 focus:outline-none"
            >
              <option value="ALL">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            {/* Document Selector */}
            {selectedSubjectId !== 'ALL' && (
              <select
                value={selectedDocumentId}
                onChange={(e) => setSelectedDocumentId(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm focus:border-blue-500 focus:outline-none max-w-xs truncate"
              >
                <option value="ALL">All Documents in Subject</option>
                {filteredDocuments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.length === 0 ? (
            <div className="mx-auto flex max-w-xl flex-col items-center justify-center pt-10 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 mb-4 shadow-sm">
                <Sparkles className="h-7 w-7" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">What would you like to study today?</h3>
              <p className="mt-1 text-xs text-slate-500 max-w-md">
                Ask any question about your lecture notes, slides, or readings. Every answer will cite source documents and page numbers.
              </p>

              <div className="mt-8 grid gap-2.5 w-full text-left">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Try asking:
                </span>
                {PROMPT_SUGGESTIONS.map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => handleSend(prompt)}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50/30 transition text-left"
                  >
                    <HelpCircle className="h-4 w-4 text-blue-500 shrink-0" />
                    <span>{prompt}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-3xl ${
                  msg.sender === 'USER' ? 'ml-auto justify-end' : 'mr-auto justify-start'
                }`}
              >
                {msg.sender === 'ASSISTANT' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm mt-1">
                    <BrainCircuit className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`rounded-2xl p-4 text-sm leading-relaxed ${
                    msg.sender === 'USER'
                      ? 'bg-blue-600 text-white shadow-sm rounded-tr-none'
                      : 'bg-slate-50 text-slate-900 border border-slate-200 rounded-tl-none prose prose-sm max-w-none'
                  }`}
                >
                  {msg.sender === 'USER' ? (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <>
                      <ReactMarkdown>{msg.content}</ReactMarkdown>

                      {/* Verified Citations Drawer */}
                      {msg.citations && msg.citations.length > 0 && (
                        <div className="mt-4 pt-3 border-t border-slate-200/60 not-prose">
                          <button
                            onClick={() => toggleCitations(msg.id)}
                            className="flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700"
                          >
                            <BookOpen className="h-3.5 w-3.5" />
                            <span>
                              {msg.citations.length} Verified Course Citation
                              {msg.citations.length > 1 ? 's' : ''}
                            </span>
                            {expandedCitations[msg.id] ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>

                          {expandedCitations[msg.id] && (
                            <div className="mt-2.5 space-y-2">
                              {msg.citations.map((cite, cIdx) => (
                                <div
                                  key={cIdx}
                                  className="rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-xs"
                                >
                                  <div className="flex items-center justify-between text-slate-500 font-semibold mb-1">
                                    <span className="flex items-center gap-1.5 text-blue-700 font-bold">
                                      <FileText className="h-3 w-3" />
                                      {cite.title}
                                    </span>
                                    {cite.pageNumber && (
                                      <span className="bg-slate-100 rounded-md px-1.5 py-0.5 text-[10px]">
                                        Page {cite.pageNumber}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-slate-600 italic leading-relaxed text-[11px]">
                                    "{cite.snippet}"
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))
          )}

          {loadingAnswer && (
            <div className="flex gap-3 max-w-xl mr-auto">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm mt-1 animate-pulse">
                <BrainCircuit className="h-4 w-4" />
              </div>
              <div className="rounded-2xl rounded-tl-none bg-slate-50 p-4 border border-slate-200 text-xs font-semibold text-slate-600 flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                <span>Searching course vector embeddings and synthesizing answer...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-slate-200 bg-white">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-3 rounded-2xl border border-slate-300 bg-slate-50/50 p-2 focus-within:border-blue-500 focus-within:bg-white focus-within:ring-1 focus-within:ring-blue-500 transition shadow-sm"
          >
            <input
              type="text"
              value={inputQuestion}
              onChange={(e) => setInputQuestion(e.target.value)}
              placeholder="Ask a question grounded in your course materials..."
              disabled={loadingAnswer}
              className="flex-1 bg-transparent px-3 py-1.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loadingAnswer || !inputQuestion.trim()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm hover:bg-blue-700 disabled:opacity-40 transition"
            >
              {loadingAnswer ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
