
import { useState, useRef, useEffect } from "react";
import {
  ArrowUp,
  Sparkles,
  Plus,
  Gift,
  Package,
  Users,
  CalendarDays,
  MapPin,
  Menu,
  X,
  MessageCircle,
  AlertCircle,
  LoaderCircle,
  CheckCircle2,
  SlidersHorizontal,
} from "lucide-react";

import { sendChatMessage } from "./services/api";
import "./App.css";

const initialMessage = {
  role: "assistant",
  text: "Hello! I'm your corporate gifting assistant. I can help you discover thoughtful gifts for employees, clients, business events and more.\n\nTell me what you're looking for, and I'll help you find the right gifting solutions.",
};

const suggestions = [
  "Employee welcome kits",
  "Corporate gifts under ₹1,000",
  "Client appreciation gifts",
  "Customized gifts for an event",
];

const defaultRequirements = {
  category: "Employee Welcome Kits",
  quantity: "50",
  budget: "₹500 – ₹1,000",
  recipient: "Employees",
  occasion: "Employee onboarding",
  gender: "No preference",
  productPreferences: "Practical and premium mix",
  customization: "No",
  location: "",
  deliveryDate: "",
};

function App() {
  const [messages, setMessages] = useState([initialMessage]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);

  const [showRequirements, setShowRequirements] = useState(false);
  const [requirements, setRequirements] = useState(defaultRequirements);
  const [confirmed, setConfirmed] = useState(false);

  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  const hasUserMessages = messages.some(
    (message) => message.role === "user"
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping, error, showRequirements]);

  const updateRequirement = (field, value) => {
    setRequirements((previous) => ({
      ...previous,
      [field]: value,
    }));
    setConfirmed(false);
  };

  // Start the requirements flow when a category is selected.
  const startRequirements = (category) => {
    if (isTyping) return;

    const updatedRequirements = {
      ...defaultRequirements,
      category,
    };

    setRequirements(updatedRequirements);
    setShowRequirements(true);
    setConfirmed(false);
    setError("");

    setMessages((previous) => [
      ...previous,
      { role: "user", text: category },
      {
        role: "assistant",
        text: `Great! Let's plan your ${category.toLowerCase()}. I've prepared some starting preferences below. You can change any of them before confirming your requirements.`,
      },
    ]);
  };

  const handleSend = async (value = input) => {
    const text = value.trim();

    if (!text || isTyping) return;

    // Recognise the category if the customer types it directly.
    if (!hasUserMessages) {
      const lowerText = text.toLowerCase();

      const categoryMatch = suggestions.find(
        (item) => item.toLowerCase() === lowerText
      );

      if (categoryMatch) {
        setInput("");
        startRequirements(categoryMatch);
        return;
      }
    }

    setInput("");
    setError("");

    const userMessage = { role: "user", text };
    const updatedMessages = [...messages, userMessage];

    setMessages(updatedMessages);
    setIsTyping(true);

    try {
      const reply = await sendChatMessage(updatedMessages);

      if (!reply || !reply.trim()) {
        throw new Error("The assistant returned an empty response.");
      }

      setMessages((previous) => [
        ...previous,
        { role: "assistant", text: reply },
      ]);
    } catch (err) {
      console.error("Chat API error:", err);

      setError(
        err.response?.data?.reply ||
        err.response?.data?.message ||
        err.message ||
        "Unable to connect to the assistant."
      );
    } finally {
      setIsTyping(false);
      setTimeout(() => textareaRef.current?.focus(), 100);
    }
  };

  // Send the customer's selected requirements to Gemini.
  const confirmRequirements = async () => {
    if (!requirements.location.trim()) {
      setError("Please enter your delivery location.");
      return;
    }

    setError("");
    setConfirmed(true);

    const summary = `
My corporate gifting requirements are:

Category: ${requirements.category}
Quantity: ${requirements.quantity} kits (suggested quantity)
Budget per kit: ${requirements.budget} (suggested budget)
Recipient: ${requirements.recipient}
Occasion: ${requirements.occasion}
Gender preference: ${requirements.gender}
Product preferences: ${requirements.productPreferences}
Customization: ${requirements.customization}
Delivery location: ${requirements.location}
Required delivery date: ${requirements.deliveryDate || "Not decided"}

Please review these requirements with me. Do not start product discovery until I confirm the final requirements.
    `.trim();

    const updatedMessages = [
      ...messages,
      { role: "user", text: summary },
    ];

    setMessages(updatedMessages);
    setShowRequirements(false);
    setIsTyping(true);

    try {
      const reply = await sendChatMessage(updatedMessages);

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text: reply || "Your requirements have been submitted for review.",
        },
      ]);
    } catch (err) {
      console.error("Chat API error:", err);
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to submit your requirements."
      );
    } finally {
      setIsTyping(false);
    }
  };

  const resetChat = () => {
    setMessages([initialMessage]);
    setInput("");
    setError("");
    setIsTyping(false);
    setShowRequirements(false);
    setRequirements(defaultRequirements);
    setConfirmed(false);
    setMobileMenu(false);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="chat-app">

      {/* SIDEBAR */}
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="sidebar-top">
          <div className="assistant-mark">
            <Sparkles size={21} />
          </div>

          <button
            className="icon-button close-menu"
            onClick={() => setMobileMenu(false)}
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        <button className="new-chat-button" onClick={resetChat}>
          <Plus size={17} />
          New conversation
        </button>

        <div className="sidebar-label">YOUR WORKSPACE</div>

        <div className="sidebar-item active">
          <MessageCircle size={17} />
          <span>Gift discovery</span>
        </div>

        <div className="sidebar-item">
          <Gift size={17} />
          <span>Corporate gifting</span>
        </div>

        <div className="sidebar-bottom">
          <div className="privacy-note">
            <Sparkles size={16} />
            <div>
              <strong>AI-powered discovery</strong>
              <p>Find thoughtful gifts with ease.</p>
            </div>
          </div>
        </div>
      </aside>

      {mobileMenu && (
        <div
          className="mobile-overlay"
          onClick={() => setMobileMenu(false)}
        />
      )}

      {/* MAIN CHAT */}
      <main className="chat-main">

        <header className="chat-header">
          <div className="header-left">
            <button
              className="icon-button menu-button"
              onClick={() => setMobileMenu(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>

            <div>
              <h2>Gift discovery assistant</h2>
              <div className="online-status">
                <span />
                AI assistant
              </div>
            </div>
          </div>
        </header>

        <section className="conversation">
          <div className="conversation-content">

            {!hasUserMessages && (
              <div className="welcome-block">
                <div className="welcome-icon">
                  <Sparkles size={25} />
                </div>

                <div className="welcome-eyebrow">
                  YOUR PERSONAL GIFTING ASSISTANT
                </div>

                <h1>
                  Let's find the
                  <br />
                  <span>perfect gift.</span>
                </h1>

                <p>
                  Tell me what you have in mind.
                  I'll help you explore gifting ideas
                  based on your budget, quantity and
                  preferences.
                </p>

                <div className="suggestion-heading">
                  GET STARTED WITH
                </div>

                <div className="welcome-suggestions">
                  {suggestions.map((item) => (
                    <button
                      key={item}
                      onClick={() => startRequirements(item)}
                      disabled={isTyping}
                    >
                      {item}
                      <ArrowUp
                        size={15}
                        className="suggestion-arrow"
                      />
                    </button>
                  ))}
                </div>

                <div className="feature-strip">
                  <div>
                    <Package size={18} />
                    <span>Bulk gifting</span>
                  </div>
                  <div>
                    <Users size={18} />
                    <span>Employee & client gifts</span>
                  </div>
                  <div>
                    <CalendarDays size={18} />
                    <span>Occasion-based ideas</span>
                  </div>
                </div>
              </div>
            )}

            {/* CHAT MESSAGES */}
            <div className="messages">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`message-row ${message.role}`}
                >
                  {message.role === "assistant" && (
                    <div className="message-avatar">
                      <Sparkles size={15} />
                    </div>
                  )}

                  <div className="message-content">
                    <div className="message-name">
                      {message.role === "assistant" ? "Assistant" : "You"}
                    </div>

                    <div className="message-bubble">
                      {message.text}
                    </div>
                  </div>
                </div>
              ))}

              {/* REQUIREMENTS PANEL */}
              {showRequirements && (
                <div className="requirements-panel">
                  <div className="requirements-heading">
                    <div className="requirements-title-icon">
                      <SlidersHorizontal size={19} />
                    </div>

                    <div>
                      <h3>Gift requirements</h3>
                      <p>Review and customise your preferences.</p>
                    </div>
                  </div>

                  <div className="suggested-note">
                    <Sparkles size={15} />
                    Some values are suggested starting points.
                    You can change them anytime.
                  </div>

                  <div className="requirement-field">
                    <label>Gift category</label>
                    <select
                      value={requirements.category}
                      onChange={(e) =>
                        updateRequirement("category", e.target.value)
                      }
                    >
                      {suggestions.map((item) => (
                        <option key={item} value={item}>{item}</option>
                      ))}
                    </select>
                  </div>

                  <div className="requirement-grid">
                    <div className="requirement-field">
                      <label>Quantity</label>
                      <select
                        value={requirements.quantity}
                        onChange={(e) =>
                          updateRequirement("quantity", e.target.value)
                        }
                      >
                        <option value="10">1–10 kits</option>
                        <option value="50">11–50 kits</option>
                        <option value="100">51–100 kits</option>
                        <option value="200">101–200 kits</option>
                        <option value="500">200+ kits</option>
                      </select>
                      <small>Suggested quantity</small>
                    </div>

                    <div className="requirement-field">
                      <label>Budget per kit</label>
                      <select
                        value={requirements.budget}
                        onChange={(e) =>
                          updateRequirement("budget", e.target.value)
                        }
                      >
                        <option>Below ₹500</option>
                        <option>₹500 – ₹1,000</option>
                        <option>₹1,000 – ₹2,000</option>
                        <option>₹2,000 – ₹5,000</option>
                        <option>Above ₹5,000</option>
                        <option>Custom budget</option>
                      </select>
                      <small>Suggested budget</small>
                    </div>

                    <div className="requirement-field">
                      <label>Recipient</label>
                      <select
                        value={requirements.recipient}
                        onChange={(e) =>
                          updateRequirement("recipient", e.target.value)
                        }
                      >
                        <option>Employees</option>
                        <option>Clients</option>
                        <option>Business Partners</option>
                        <option>New Joiners</option>
                        <option>Event Attendees</option>
                      </select>
                    </div>

                    <div className="requirement-field">
                      <label>Occasion</label>
                      <select
                        value={requirements.occasion}
                        onChange={(e) =>
                          updateRequirement("occasion", e.target.value)
                        }
                      >
                        <option>Employee onboarding</option>
                        <option>Annual appreciation</option>
                        <option>Corporate event</option>
                        <option>Festive gifting</option>
                        <option>Other</option>
                      </select>
                    </div>

                    <div className="requirement-field">
                      <label>Gender preference</label>
                      <select
                        value={requirements.gender}
                        onChange={(e) =>
                          updateRequirement("gender", e.target.value)
                        }
                      >
                        <option>No preference</option>
                        <option>Male</option>
                        <option>Female</option>
                        <option>Mixed group</option>
                      </select>
                    </div>

                    <div className="requirement-field">
                      <label>Customization</label>
                      <select
                        value={requirements.customization}
                        onChange={(e) =>
                          updateRequirement("customization", e.target.value)
                        }
                      >
                        <option>No</option>
                        <option>Yes</option>
                        <option>Not sure</option>
                      </select>
                    </div>
                  </div>

                  <div className="requirement-field">
                    <label>Product preferences</label>
                    <select
                      value={requirements.productPreferences}
                      onChange={(e) =>
                        updateRequirement("productPreferences", e.target.value)
                      }
                    >
                      <option>Practical and premium mix</option>
                      <option>Eco-friendly products</option>
                      <option>Technology accessories</option>
                      <option>Stationery and desk essentials</option>
                      <option>Luxury gifting</option>
                      <option>Let me explore suggestions</option>
                    </select>
                  </div>

                  <div className="requirement-grid">
                    <div className="requirement-field">
                      <label>Delivery location *</label>
                      <input
                        value={requirements.location}
                        onChange={(e) =>
                          updateRequirement("location", e.target.value)
                        }
                        placeholder="Enter city or PIN code"
                      />
                    </div>

                    <div className="requirement-field">
                      <label>Required delivery date</label>
                      <input
                        type="date"
                        value={requirements.deliveryDate}
                        onChange={(e) =>
                          updateRequirement("deliveryDate", e.target.value)
                        }
                      />
                    </div>
                  </div>

                  <div className="requirements-footer">
                    <span>
                      <MapPin size={14} />
                      Your requirements can be edited later.
                    </span>

                    <button
                      className="confirm-requirements-button"
                      onClick={confirmRequirements}
                      disabled={isTyping}
                    >
                      <CheckCircle2 size={16} />
                      Confirm requirements
                    </button>
                  </div>
                </div>
              )}

              {isTyping && (
                <div className="message-row assistant">
                  <div className="message-avatar">
                    <Sparkles size={15} />
                  </div>

                  <div className="message-content">
                    <div className="message-name">Assistant</div>
                    <div className="typing-indicator">
                      <span />
                      <span />
                      <span />
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div className="chat-error">
                  <AlertCircle size={17} />
                  <span>{error}</span>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          </div>
        </section>

        {/* MESSAGE COMPOSER */}
        <div className="composer-area">
          <div className="composer">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Tell me what you're looking for..."
              rows={1}
              disabled={isTyping}
            />

            <button
              className="send-button"
              onClick={() => handleSend()}
              disabled={!input.trim() || isTyping}
              aria-label="Send message"
            >
              {isTyping ? (
                <LoaderCircle size={19} className="loading-icon" />
              ) : (
                <ArrowUp size={19} />
              )}
            </button>
          </div>

          <div className="composer-footer">
            <span>
              <MapPin size={12} />
              Gifting solutions for businesses
            </span>
            <span>AI-generated suggestions should be verified.</span>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
