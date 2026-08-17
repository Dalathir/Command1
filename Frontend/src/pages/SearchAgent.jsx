import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { COMPANIES, ANALOG_REQUESTS, CHAT_RESPONSES, SUGGESTIONS } from '../data/mockData';
import './SearchAgent.css';

function findResponse(text) {
  const lower = text.toLowerCase();
  for (const [keyword, response] of Object.entries(CHAT_RESPONSES)) {
    if (lower.includes(keyword)) return response;
  }
  return null;
}

function formatMessage(text) {
  return text.replace(/\n/g, '<br/>');
}

export default function SearchAgent() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Добро пожаловать! Я интеллектуальный помощник платформы ПРОСТОР. Помогу подобрать нужный продукт, исполнителя и сформировать техническое задание. Опишите вашу задачу — и я предложу лучшее решение.',
      suggestions: SUGGESTIONS,
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = (text) => {
    const query = text || input.trim();
    if (!query) return;

    setMessages(prev => [...prev, { role: 'user', text: query }]);
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      const response = findResponse(query);
      if (response) {
        const executorData = response.executors.map(id => COMPANIES.find(c => c.id === id)).filter(Boolean);
        const analogCards = ANALOG_REQUESTS.filter(a =>
          response.relatedServices.some(s => a.product.includes(s) || a.title.toLowerCase().includes(query.toLowerCase().slice(0, 5)))
        ).slice(0, 3);

        setMessages(prev => [
          ...prev,
          {
            role: 'assistant',
            type: 'service-response',
            service: response.service,
            description: response.description,
            dataNeeds: response.dataNeeds,
            relatedServices: response.relatedServices,
            executors: executorData,
            analogs: analogCards.length > 0 ? analogCards : ANALOG_REQUESTS.slice(0, 2),
            tzType: response.templateId,
          },
        ]);
      } else {
        setMessages(prev => [
          ...prev,
          {
            role: 'assistant',
            text: 'Я пока не могу точно определить ваш запрос. Попробуйте переформулировать или выберите один из предложенных вариантов:',
            suggestions: SUGGESTIONS,
          },
        ]);
      }
      setIsTyping(false);
    }, 800);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const goToConstructor = (tzType) => {
    navigate(`/constructor?type=${tzType}`);
  };

  return (
    <div className="search-agent">
      <div className="chat-container">
        <div className="chat-messages">
          {messages.map((msg, i) => (
            <div key={i} className={`message ${msg.role}`}>
              {msg.role === 'assistant' && (
                <div className="avatar avatar-ai">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/>
                    <path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/>
                    <line x1="16" y1="16" x2="16" y2="16"/>
                  </svg>
                </div>
              )}
              <div className="message-content">
                {msg.text && (
                  <div className="message-text" dangerouslySetInnerHTML={{ __html: formatMessage(msg.text) }} />
                )}
                {msg.suggestions && (
                  <div className="suggestions">
                    {msg.suggestions.map((s, j) => (
                      <button key={j} className="suggestion-chip" onClick={() => handleSend(s)}>
                        {s}
                      </button>
                    ))}
                  </div>
                )}
                {msg.type === 'service-response' && (
                  <ServiceResponse msg={msg} goToConstructor={goToConstructor} />
                )}
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="message assistant">
              <div className="avatar avatar-ai">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/>
                  <path d="M12 7v4"/>
                </svg>
              </div>
              <div className="message-content">
                <div className="typing-indicator"><span /><span /><span /></div>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <div className="chat-input-area">
          <div className="chat-input-wrapper">
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Опишите вашу задачу, например: «Нужно посчитать запасы по Новому месторождению»"
              rows={1}
            />
            <button className="send-btn" onClick={() => handleSend()} disabled={!input.trim()}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ServiceResponse({ msg, goToConstructor }) {
  return (
    <div className="service-response">
      <div className="service-card">
        <div className="service-card-header">
          <div className="service-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1a56db" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
            </svg>
          </div>
          <div>
            <h4>{msg.service}</h4>
            <p>{msg.description}</p>
          </div>
        </div>
      </div>

      <div className="data-needs">
        <h5>Необходимые исходные данные:</h5>
        <ul>
          {msg.dataNeeds.map((d, i) => <li key={i}>{d}</li>)}
        </ul>
      </div>

      <div className="executors-section">
        <h5>Рекомендуемые исполнители:</h5>
        <div className="executors-grid">
          {msg.executors.map((ex, i) => (
            <div key={i} className="executor-card">
              <div className="executor-avatar">{ex.id}</div>
              <div className="executor-info">
                <span className="executor-name">{ex.name}</span>
                <span className="executor-meta">{ex.services.split(',').slice(0, 2).join(', ')}</span>
                <span className="executor-rating">
                  {'★'.repeat(ex.rating)}{'☆'.repeat(5 - ex.rating)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {msg.relatedServices.length > 0 && (
        <div className="related-services">
          <h5>Связанные продукты:</h5>
          <div className="related-chips">
            {msg.relatedServices.map((s, i) => (
              <span key={i} className="related-chip">{s}</span>
            ))}
          </div>
        </div>
      )}

      {msg.analogs.length > 0 && (
        <div className="analogs-section">
          <h5>Аналогичные выполненные заявки:</h5>
          {msg.analogs.map((a, i) => (
            <div key={i} className="analog-item">
              <span className="analog-title">{a.title}</span>
              <span className="analog-meta">{a.executor} · {a.product} · {a.status}</span>
            </div>
          ))}
        </div>
      )}

      <button className="create-tz-btn" onClick={() => goToConstructor(msg.tzType)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
        </svg>
        Сформировать ТЗ
      </button>
    </div>
  );
}
