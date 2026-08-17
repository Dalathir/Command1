import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { SUGGESTIONS, TZ_TEMPLATES } from '../data/mockData';
import { chatWithAgent } from '../api/agent';
import './SearchAgent.css';

function formatMessage(text) {
  return text.replace(/\n/g, '<br/>');
}

function mapServiceToTemplate(serviceName) {
  if (!serviceName) return null;
  const lower = serviceName.toLowerCase();
  const t = TZ_TEMPLATES.find(tpl =>
    tpl.name.toLowerCase().includes(lower.slice(0, 6)) ||
    lower.includes(tpl.shortName.toLowerCase())
  );
  return t ? t.id : null;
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

  const handleSend = async (text) => {
    const query = text || input.trim();
    if (!query || isTyping) return;

    setMessages(prev => [...prev, { role: 'user', text: query }]);
    setInput('');
    setIsTyping(true);

    try {
      const data = await chatWithAgent(query);
      if (data.error) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          text: 'Произошла ошибка: ' + data.error,
          suggestions: SUGGESTIONS,
        }]);
      } else {
        setMessages(prev => [
          ...prev,
          {
            role: 'assistant',
            type: 'rag-response',
            data,
            tzType: mapServiceToTemplate(data.draft?.service || data.services?.[0]?.name),
          },
        ]);
      }
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        text: 'Не удалось связаться с сервером. Проверьте, что Backend запущен (python main.py).',
        suggestions: SUGGESTIONS,
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const goToConstructor = (tzType) => {
    navigate(`/constructor${tzType ? `?type=${tzType}` : ''}`);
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
                    <path d="M12 7v4"/>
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
                {msg.type === 'rag-response' && (
                  <RagResponse data={msg.data} goToConstructor={goToConstructor} tzType={msg.tzType} />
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
            <button className="send-btn" onClick={() => handleSend()} disabled={!input.trim() || isTyping}>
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

function RagResponse({ data, goToConstructor, tzType }) {
  const { summary, services, executors, recommendations, similar_works, related_services, draft } = data;

  return (
    <div className="service-response">
      {summary && <div className="rag-summary">{summary}</div>}

      {services && services.length > 0 && (
        <div className="rag-section">
          <h5>Подобранные услуги</h5>
          {services.map((s, i) => (
            <div key={i} className="rag-item">
              <span className="rag-item-name">{s.name}</span>
              <span className="rag-item-reason">{s.reason}</span>
            </div>
          ))}
        </div>
      )}

      {executors && executors.length > 0 && (
        <div className="rag-section">
          <h5>Рекомендуемые исполнители</h5>
          <div className="executors-grid">
            {executors.map((ex, i) => (
              <div key={i} className="executor-card">
                <div className="executor-avatar">{ex.name?.slice(0, 3)}</div>
                <div className="executor-info">
                  <span className="executor-name">{ex.name}</span>
                  <span className="executor-meta">{ex.reason}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {recommendations && recommendations.length > 0 && (
        <div className="rag-section">
          <h5>Рекомендации по заполнению заявки</h5>
          <ul className="rag-list">
            {recommendations.map((r, i) => <li key={i}>{r}</li>)}
          </ul>
        </div>
      )}

      {similar_works && similar_works.length > 0 && (
        <div className="rag-section">
          <h5>Аналогичные выполненные работы</h5>
          {similar_works.map((w, i) => (
            <div key={i} className="analog-item">
              <span className="analog-title">{w}</span>
            </div>
          ))}
        </div>
      )}

      {related_services && related_services.length > 0 && (
        <div className="rag-section">
          <h5>Связанные услуги</h5>
          <div className="related-chips">
            {related_services.map((s, i) => <span key={i} className="related-chip">{s}</span>)}
          </div>
        </div>
      )}

      {draft && (draft.service || draft.scope || draft.deadline) && (
        <div className="rag-section">
          <h5>Черновик заявки</h5>
          <div className="rag-draft">
            <div className="rag-draft-row"><span>Услуга:</span><strong>{draft.service || '—'}</strong></div>
            <div className="rag-draft-row"><span>Состав работ:</span><strong>{draft.scope || '—'}</strong></div>
            <div className="rag-draft-row"><span>Срок:</span><strong>{draft.deadline || '—'}</strong></div>
          </div>
        </div>
      )}

      <button className="create-tz-btn" onClick={() => goToConstructor(tzType)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
        </svg>
        Сформировать ТЗ
      </button>
    </div>
  );
}
