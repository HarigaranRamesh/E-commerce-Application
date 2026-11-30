import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { MessageSquare, X, Send, Sparkles, RotateCcw, ChevronRight, Star, ExternalLink, Bot } from "lucide-react";
import { chatAPI } from "../../../services/api";
import "./Chatbot.css";

const INITIAL_SUGGESTIONS = [
  "👕 Show Trending Shirts",
  "👗 Women's Dresses",
  "🚚 Delivery & Shipping",
  "🔄 7-Day Return Policy",
];

const INITIAL_MESSAGES = [
  {
    id: "welcome-1",
    sender: "bot",
    text: "Hello! 👋 I'm **LuxeBot**, your AI shopping stylist and store assistant.\n\nI can help you discover outfits, check real-time stock and prices, track orders, or answer questions about sizing and returns. What can I find for you today?",
    products: [],
    suggestions: INITIAL_SUGGESTIONS,
    timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  },
];

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      setHasUnread(false);
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen, messages, isLoading]);

  const handleSendMessage = async (textToSend = null) => {
    const query = (textToSend || inputMessage).trim();
    if (!query || isLoading) return;

    const userMsgId = `user-${Date.now()}`;
    const userMsg = {
      id: userMsgId,
      sender: "user",
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage("");
    setIsLoading(true);

    try {
      // Build conversation history payload
      const history = messages
        .filter((m) => m.id !== "welcome-1")
        .slice(-6)
        .map((m) => ({
          role: m.sender === "user" ? "user" : "assistant",
          content: m.text,
        }));

      const res = await chatAPI.sendMessage({ message: query, history });
      const data = res.data || {};

      const botMsg = {
        id: `bot-${Date.now()}`,
        sender: "bot",
        text: data.reply || "I'm here to help! Could you please clarify your request?",
        products: Array.isArray(data.products) ? data.products : [],
        suggestions: Array.isArray(data.suggestedQuestions) ? data.suggestedQuestions : [],
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, botMsg]);
      if (!isOpen) setHasUnread(true);
    } catch (err) {
      const errorMsg = {
        id: `err-${Date.now()}`,
        sender: "bot",
        text: "I'm temporarily having trouble connecting to the store inventory. Please try asking again in a moment, or explore our curated categories above!",
        products: [],
        suggestions: ["Show Men's Shirts", "Women's Collection"],
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleResetChat = () => {
    setMessages(INITIAL_MESSAGES);
  };

  const handleProductClick = (productId) => {
    navigate(`/product/${productId}`);
    setIsOpen(false);
  };

  const formatMessageText = (text) => {
    if (!text) return "";
    return text.split("\n").map((line, idx) => {
      // Bold formatter
      const formattedLine = line.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
      return (
        <span
          key={idx}
          dangerouslySetInnerHTML={{ __html: formattedLine }}
          style={{ display: "block", minHeight: line.trim() ? "auto" : "8px" }}
        />
      );
    });
  };

  return (
    <div className="luxebot-container">
      {/* Floating Action Trigger Button */}
      {!isOpen && (
        <button
          type="button"
          className="luxebot-floating-btn"
          onClick={() => setIsOpen(true)}
          aria-label="Open AI Store Assistant"
        >
          <div className="luxebot-btn-icon-wrap">
            <Sparkles size={20} className="luxebot-sparkle-icon" />
            <span className="luxebot-status-pulse"></span>
          </div>
          <span className="luxebot-btn-label">Ask AI Stylist</span>
          {hasUnread && <span className="luxebot-unread-badge">1</span>}
        </button>
      )}

      {/* Chat Window Panel */}
      {isOpen && (
        <div className="luxebot-window">
          {/* Header */}
          <div className="luxebot-header">
            <div className="luxebot-header-info">
              <div className="luxebot-avatar">
                <Bot size={18} color="#ffffff" />
                <span className="luxebot-avatar-dot"></span>
              </div>
              <div>
                <div className="luxebot-title-row">
                  <h3 className="luxebot-name">LuxeBot AI</h3>
                  <span className="luxebot-badge">Store Stylist</span>
                </div>
                <p className="luxebot-subtitle">Online • Live Catalog & Order Support</p>
              </div>
            </div>

            <div className="luxebot-header-actions">
              <button
                type="button"
                className="luxebot-icon-btn"
                onClick={handleResetChat}
                title="Restart conversation"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                className="luxebot-icon-btn"
                onClick={() => setIsOpen(false)}
                title="Close chat"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Messages Body */}
          <div className="luxebot-messages">
            {messages.map((msg) => (
              <div key={msg.id} className={`luxebot-message-row ${msg.sender}`}>
                {msg.sender === "bot" && (
                  <div className="luxebot-msg-avatar">
                    <Sparkles size={13} color="#4f46e5" />
                  </div>
                )}

                <div className="luxebot-msg-bubble">
                  <div className="luxebot-msg-text">{formatMessageText(msg.text)}</div>

                  {/* Render Embedded RAG Product Cards */}
                  {msg.products && msg.products.length > 0 && (
                    <div className="luxebot-product-cards-grid">
                      {msg.products.map((prod) => (
                        <div
                          key={prod.id}
                          className="luxebot-product-card"
                          onClick={() => handleProductClick(prod.id)}
                          role="button"
                          tabIndex={0}
                        >
                          <img
                            src={prod.image}
                            alt={prod.name}
                            className="luxebot-product-thumb"
                            onError={(e) => {
                              e.target.src = "/images/placeholder.png";
                            }}
                          />
                          <div className="luxebot-product-details">
                            <span className="luxebot-product-cat">{prod.category}</span>
                            <h4 className="luxebot-product-name">{prod.name}</h4>
                            <div className="luxebot-product-meta">
                              <span className="luxebot-product-price">₹{prod.price}</span>
                              {prod.rating > 0 && (
                                <span className="luxebot-product-rating">
                                  <Star size={11} fill="#f59e0b" color="#f59e0b" />
                                  {prod.rating}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="luxebot-product-arrow">
                            <ChevronRight size={14} color="#64748b" />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Follow-up Suggestion Chips */}
                  {msg.suggestions && msg.suggestions.length > 0 && (
                    <div className="luxebot-suggestions-wrap">
                      {msg.suggestions.map((sug, sIdx) => (
                        <button
                          key={sIdx}
                          type="button"
                          className="luxebot-suggestion-pill"
                          onClick={() => handleSendMessage(sug)}
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  )}

                  <span className="luxebot-msg-time">{msg.timestamp}</span>
                </div>
              </div>
            ))}

            {/* Typing Loader Dots */}
            {isLoading && (
              <div className="luxebot-message-row bot">
                <div className="luxebot-msg-avatar">
                  <Sparkles size={13} color="#4f46e5" />
                </div>
                <div className="luxebot-msg-bubble loading">
                  <div className="luxebot-typing-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Footer Input */}
          <div className="luxebot-footer">
            <div className="luxebot-input-wrap">
              <input
                ref={inputRef}
                type="text"
                placeholder="Ask about styles, orders, sizes..."
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isLoading}
                className="luxebot-input"
              />
              <button
                type="button"
                className="luxebot-send-btn"
                onClick={() => handleSendMessage()}
                disabled={!inputMessage.trim() || isLoading}
                aria-label="Send message"
              >
                <Send size={15} />
              </button>
            </div>
            <div className="luxebot-footnote">
              Powered by Live Store Catalog • Instant Answers
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
