import React, { useState, useEffect, useRef, useContext } from "react";
import { Send, Loader2, AlertCircle, Maximize2, Minimize2 } from "lucide-react";
import { AuthContext } from "../context/AuthContext.jsx";
import { useProjectChat } from "../hooks/useProjectChat";

const ChatWindow = ({ projectId, partnerName, isExpanded, onToggleExpand }) => {
  const { user } = useContext(AuthContext);
  const { messages, sendMessage, connected } = useProjectChat(
    projectId,
    user?.token,
  );
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    setLoading(true);
    setError("");

    try {
      await sendMessage(inputText.trim());
      setInputText("");
    } catch (err) {
      setError(err?.message || "Failed to send message. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const containerClass = isExpanded
    ? "fixed inset-0 z-50 bg-black/90 flex flex-col"
    : "h-96 flex flex-col";

  const headerClass = isExpanded
    ? "p-6 border-b border-gray-700"
    : "p-4 border-b border-gray-800";

  return (
    <div
      className={`bg-gray-900 border border-gray-800 rounded-lg ${containerClass}`}
    >
      <div className={`flex justify-between items-center ${headerClass}`}>
        <div>
          <h3 className="text-lg font-bold text-cyan-400">
            Chat with {partnerName}
          </h3>
          <p className="text-xs text-gray-500">
            {connected ? "Live" : "Connecting..."}
          </p>
        </div>
        <button
          onClick={onToggleExpand}
          className="text-gray-400 hover:text-cyan-400 transition-colors"
        >
          {isExpanded ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-900/30 border border-red-700 rounded text-red-300 text-sm">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            <p className="text-center">
              No messages yet. Start the conversation!
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg._id || `${msg.timestamp}-${msg.text}`}
              className={`flex ${
                msg.senderId === user?.id ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                  msg.senderId === user?.id
                    ? "bg-cyan-600 text-white"
                    : "bg-gray-800 text-gray-100"
                }`}
              >
                <p className="text-sm">{msg.text}</p>
                <span className="text-xs opacity-70 mt-1 block">
                  {new Date(msg.timestamp).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <form
        onSubmit={handleSendMessage}
        className="p-4 border-t border-gray-800 flex gap-2"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Type a message..."
          disabled={loading}
          className="flex-1 bg-gray-800 text-white px-4 py-2 rounded border border-gray-700 focus:border-cyan-500 focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={loading || !inputText.trim()}
          className="bg-cyan-600 hover:bg-cyan-500 disabled:bg-gray-700 text-white p-2 rounded transition-colors"
        >
          {loading ? (
            <Loader2 size={20} className="animate-spin" />
          ) : (
            <Send size={20} />
          )}
        </button>
      </form>
    </div>
  );
};

export default ChatWindow;
