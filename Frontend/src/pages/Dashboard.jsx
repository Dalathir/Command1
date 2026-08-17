import { Link } from 'react-router-dom';
import { TZ_TEMPLATES } from '../data/mockData';
import './Dashboard.css';

export default function Dashboard() {
  return (
    <div className="dashboard">
      <div className="dashboard-hero">
        <div className="hero-badge">Платформа НТЦ Газпромнефть</div>
        <h1>ПРОСТОР</h1>
        <p>Интеллектуальное управление техническими заданиями и подбор услуг для нефтегазовых проектов</p>
      </div>

      <div className="cards">
        <Link to="/constructor" className="card card-constructor">
          <div className="card-icon constructor-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="16" y1="13" x2="8" y2="13"/>
              <line x1="16" y1="17" x2="8" y2="17"/>
            </svg>
          </div>
          <h2>Кейс 1: Умный конструктор ТЗ</h2>
          <p>Формирование технических заданий по стандарту ПАО «Газпром нефть» — выбор шаблона, заполнение реквизитов, скачивание docx</p>
          <div className="card-features">
            <span>10 шаблонов ТЗ</span>
            <span>Автозаполнение</span>
            <span>Экспорт docx</span>
          </div>
          <span className="card-cta">Перейти к конструктору →</span>
        </Link>

        <Link to="/search" className="card card-search">
          <div className="card-icon search-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/>
              <path d="M12 7v4"/>
            </svg>
          </div>
          <h2>Кейс 2: ИИ-агент поиска</h2>
          <p>Интеллектуальный помощник для подбора продуктов и исполнителей на основе данных о заявках, услугах и исполнителях</p>
          <div className="card-features">
            <span>Запрос на языке</span>
            <span>Подбор продуктов</span>
            <span>Рекомендации исполнителей</span>
            <span>Переход к ТЗ</span>
          </div>
          <span className="card-cta">Начать диалог →</span>
        </Link>
      </div>

      <div className="products-section">
        <h3>Доступные типы технических заданий</h3>
        <div className="products-grid">
          {TZ_TEMPLATES.map(t => (
            <Link key={t.id} to={`/constructor?type=${t.id}`} className="product-item">
              <span className="product-badge">{t.shortName}</span>
              <span className="product-name">{t.name}</span>
            </Link>
          ))}
        </div>
      </div>

      <div className="stats">
        <div className="stat">
          <span className="stat-value">156</span>
          <span className="stat-label">Созданных ТЗ</span>
        </div>
        <div className="stat">
          <span className="stat-value">10</span>
          <span className="stat-label">Шаблонов</span>
        </div>
        <div className="stat">
          <span className="stat-value">14</span>
          <span className="stat-label">Исполнителей</span>
        </div>
        <div className="stat">
          <span className="stat-value">31</span>
          <span className="stat-label">Продуктов</span>
        </div>
      </div>
    </div>
  );
}
