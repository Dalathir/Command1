import { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import PizZip from 'pizzip';
import { TZ_TEMPLATES, TEMPLATE_FIELDS, buildTemplateData, STAGES, PTD_FIELDS, PTD_DEFAULT_STAGES } from '../data/mockData';
import './Constructor.css';

const STEPS = ['Шаблон', 'Реквизиты', 'Этапы работ', 'Скачать'];
const DATE_RE = /^\d{2}\.\d{2}\.\d{4}$/;
const FIO_RE = /^[А-ЯЁа-яё]+ [А-ЯЁа-яё]+\.[А-ЯЁа-яё]+\.$/;

function cleanXml(xml) {
  let r = xml;
  r = r.replace(/<w:highlight[^>]*w:val="yellow"[^>]*\/?>/g, '');
  r = r.replace(/<w:highlight w:val="yellow"\/?>/g, '');
  return r;
}

function decodeXmlEntities(str) {
  return str.replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

function processPtdXml(xml, f) {
  let r = cleanXml(xml);

  r = r.replace(/(<w:t[^>]*>)(.*?)(<\/w:t>)/g, (match, open, text, close) => {
    let t = decodeXmlEntities(text);
    t = t.replace('№________________от ', `№${f.orderNumber || '________'} от `);
    t = t.replace('«__» _________ 202_ г.', f.orderDate || '«__» _________ 202_ г.');
    t = t.replace('юридическое название компании-Заказчика', f.customerFull || '');
    t = t.replace('Название работы согласно производственной программы»', `${f.workName || 'Название работы'}»`);
    t = t.replace('Подготовка и согласование технического проекта разработки месторождений: ', `Подготовка и согласование технического проекта разработки месторождений: ${f.fieldName || '_______'}`);
    t = t.replace('расположенных в ____, на', `расположенных в ${f.region || '____'}, на`);
    t = t.replace('участках недр: ', `участках недр: ${f.subsoilSections || '_______'}`);
    t = t.replace('лицензии на пользование недрами _______.', `лицензии на пользование недрами ${f.licenseNumber || '_______'}.`);
    t = t.replace('Начало: _._', `Начало: ${f.startDate || '__.__.202_г.'}`);
    t = t.replace('Окончание: _._', `Окончание: ${f.endDate || '__.__.202_г.'}`);
    if (f.executorShort) {
      t = t.replace('{Краткое-Наименование-ДО-Исполнителя}', f.executorShort);
      t = t.replace('Краткое-Наименование-ДО-Исполнителя', f.executorShort);
    }
    if (f.executorPosition) {
      t = t.replace('{Должность-Подписанта-Исполнителя}', f.executorPosition);
      t = t.replace('Должность-Подписанта-Исполнителя', f.executorPosition);
    }
    if (f.executorFio) {
      t = t.replace('{ФИО-Подписанта-Исполнителя}', f.executorFio);
      t = t.replace('ФИО-Подписанта-Исполнителя', f.executorFio);
    }
    t = t.replace('{Краткое-Наименование-ДО-Заказчика}', '');
    t = t.replace('{Должность-Подписанта-Заказчика}', '');
    t = t.replace('{ФИО-Подписанта-Заказчика}', '');
    t = t.replace(/[{}]/g, '');
    return open + t + close;
  });

  return r;
}

function processDocxZip(zip, fields) {
  const files = Object.keys(zip.files).filter(f =>
    (f.endsWith('.xml') || f.endsWith('.rels')) && !zip.files[f].dir
  );
  for (const fileName of files) {
    const content = zip.files[fileName].asText();
    zip.file(fileName, processPtdXml(content, fields));
  }
}

function validatePtdFields(fields) {
  const e = {};
  if (!fields.orderNumber) e.orderNumber = 'Укажите номер Заказа';
  if (!fields.orderDate) e.orderDate = 'Укажите дату Заказа (напр. «15» января 2026)';
  if (!fields.workName) e.workName = 'Укажите название работы';
  if (!fields.customerFull) e.customerFull = 'Укажите наименование Заказчика';
  if (!fields.fieldName) e.fieldName = 'Укажите наименование месторождения';
  if (fields.startDate && !DATE_RE.test(fields.startDate)) e.startDate = 'Формат: ДД.ММ.ГГГГ (напр. 01.02.2026)';
  if (fields.endDate && !DATE_RE.test(fields.endDate)) e.endDate = 'Формат: ДД.ММ.ГГГГ (напр. 31.12.2026)';
  if (fields.executorFio && !FIO_RE.test(fields.executorFio)) e.executorFio = 'Формат: Фамилия И.О. (напр. Иванов И.И.)';
  return e;
}

export default function Constructor() {
  const [searchParams] = useSearchParams();
  const preselectedType = searchParams.get('type');

  const [step, setStep] = useState(0);
  const [templateId, setTemplateId] = useState(() => {
    if (preselectedType && TZ_TEMPLATES.find(t => t.id === preselectedType)) return preselectedType;
    return '';
  });
  const [fields, setFields] = useState({});
  const [selectedStages, setSelectedStages] = useState([]);
  const [ptdStages, setPtdStages] = useState(() => PTD_DEFAULT_STAGES.map(s => ({
    ...s,
    subStages: s.subStages.map(sub => ({ ...sub })),
  })));
  const [downloading, setDownloading] = useState(false);
  const [downloadDone, setDownloadDone] = useState(false);

  const currentTemplate = TZ_TEMPLATES.find(t => t.id === templateId);
  const isPtd = currentTemplate?.customConstructor === true;

  const ptdFieldGroups = useMemo(() => {
    if (!isPtd) return {};
    const g = {};
    for (const f of PTD_FIELDS) { if (!g[f.group]) g[f.group] = []; g[f.group].push(f); }
    return g;
  }, [isPtd]);

  const filledCount = useMemo(() => {
    if (isPtd) return PTD_FIELDS.filter(f => fields[f.key]?.trim()).length;
    return TEMPLATE_FIELDS.filter(f => fields[f.key]?.trim()).length;
  }, [fields, isPtd]);

  const totalFields = isPtd ? PTD_FIELDS.length : TEMPLATE_FIELDS.length;

  const readinessPct = useMemo(() => {
    const total = totalFields + 1;
    let filled = filledCount;
    if (isPtd ? ptdStages.some(s => s.subStages.length > 0) : selectedStages.length > 0) filled++;
    return Math.round((filled / total) * 100);
  }, [filledCount, isPtd, ptdStages, selectedStages.length, totalFields]);

  const ptdErrors = useMemo(() => {
    if (!isPtd || step !== 1) return {};
    return validatePtdFields(fields);
  }, [isPtd, step, fields]);
  const ptdErrorCount = Object.keys(ptdErrors).length;

  const handleSelectTemplate = (id) => {
    setTemplateId(id);
    setFields({});
    setSelectedStages([]);
    setDownloadDone(false);
  };

  const handleFieldChange = (key, value) => {
    setFields(prev => ({ ...prev, [key]: value }));
  };

  const toggleStage = (name) => {
    setSelectedStages(prev => prev.includes(name) ? prev.filter(s => s !== name) : [...prev, name]);
  };

  const handlePtdStageChange = (stageIdx, subIdx, field, value) => {
    setPtdStages(prev => {
      const next = prev.map(s => ({ ...s, subStages: s.subStages.map(sub => ({ ...sub })) }));
      next[stageIdx].subStages[subIdx][field] = value;
      return next;
    });
  };

  const canProceed = () => {
    if (step === 0) return !!templateId;
    if (step === 1 && isPtd) return Object.keys(validatePtdFields(fields)).length === 0;
    if (step === 1) return filledCount >= 1;
    return true;
  };

  const handleDownload = async () => {
    if (!currentTemplate || downloading) return;
    if (isPtd) {
      const v = validatePtdFields(fields);
      if (Object.keys(v).length > 0) return;
    }
    setDownloading(true);
    setDownloadDone(false);
    try {
      const resp = await fetch(`/templates/${encodeURIComponent(currentTemplate.file)}`);
      if (!resp.ok) throw new Error('Не удалось загрузить шаблон');
      const arrayBuffer = await resp.arrayBuffer();
      const zip = PizZip(arrayBuffer);

      if (isPtd) {
        processDocxZip(zip, fields);
      } else {
        const { default: Docxtemplater } = await import('docxtemplater');
        const doc = new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true });
        doc.render(buildTemplateData(fields));
        const out = doc.getZip().generate({ type: 'blob' });
        const url = URL.createObjectURL(out);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ТЗ_${currentTemplate.shortName}_${fields.fieldName || 'документ'}.docx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setDownloadDone(true);
        setDownloading(false);
        return;
      }

      const out = zip.generate({ type: 'blob' });
      const url = URL.createObjectURL(out);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ТЗ_${currentTemplate.shortName}_${fields.fieldName || 'документ'}.docx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setDownloadDone(true);
    } catch (err) {
      console.error('Ошибка:', err);
      alert('Ошибка: ' + err.message);
    } finally {
      setDownloading(false);
    }
  };

  const groupLabels = {
    header: 'Шапка документа',
    goals: 'Цели и задачи',
    perimeter: 'Периметр работ',
    deadlines: 'Сроки',
    signatures: 'Подписи сторон',
  };

  return (
    <div className="constructor">
      <div className="constructor-header">
        <h1>Конструктор технического задания</h1>
        <p>Выберите шаблон ТЗ, заполните реквизиты и скачайте готовый документ в формате .docx</p>
      </div>

      <div className="step-indicator">
        {STEPS.map((name, i) => (
          <div key={i} className={`step ${i === step ? 'active' : ''} ${i < step ? 'done' : ''}`}>
            <div className="step-number">{i < step ? '✓' : i + 1}</div>
            <span className="step-label">{name}</span>
          </div>
        ))}
      </div>

      <div className="constructor-body">
        {step === 0 && (
          <div className="step-content">
            <h2>Выберите шаблон технического задания</h2>
            <p className="step-desc">10 доступных шаблонов — каждый соответствует реальному формату ТЗ ПАО «Газпром нефть»</p>
            <div className="template-grid">
              {TZ_TEMPLATES.map(t => (
                <button
                  key={t.id}
                  className={`template-card ${templateId === t.id ? 'selected' : ''} ${t.customConstructor ? 'has-custom' : ''}`}
                  onClick={() => handleSelectTemplate(t.id)}
                >
                  <div className="template-card-top">
                    <div className={`type-radio ${templateId === t.id ? 'checked' : ''}`} />
                    <span className="type-badge">{t.shortName}</span>
                    {t.customConstructor && <span className="custom-badge">Детальный</span>}
                  </div>
                  <h3>{t.name}</h3>
                  <p>{t.description}</p>
                  <div className="template-file">{t.file}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && !isPtd && (
          <div className="step-content">
            <h2>Реквизиты ТЗ</h2>
            <p className="step-desc">Заполните данные — они автоматически подставятся в шаблон.</p>
            <div className="fields-form">
              {TEMPLATE_FIELDS.map(f => (
                <div key={f.key} className="field-group">
                  <label htmlFor={f.key}>{f.label}</label>
                  <input id={f.key} type="text" value={fields[f.key] || ''} onChange={e => handleFieldChange(f.key, e.target.value)} placeholder={f.placeholder} />
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 1 && isPtd && (
          <div className="step-content">
            <h2>Реквизиты ТЗ — Проектно-технический документ</h2>
            <p className="step-desc">Заполните поля — они подставятся в шаблон «Прил 1_ТЗ_ПТД».</p>
            {Object.entries(groupLabels).map(([groupKey, groupLabel]) => {
              const groupFields = ptdFieldGroups[groupKey];
              if (!groupFields) return null;
              return (
                <div key={groupKey} className="ptd-group">
                  <h3 className="ptd-group-title">{groupLabel}</h3>
                  <div className="fields-form">
                    {groupFields.map(f => (
                      <div key={f.key} className={`field-group ${ptdErrors[f.key] ? 'field-missing' : ''}`}>
                        <label htmlFor={f.key}>
                          {f.label}
                          {['orderNumber', 'orderDate', 'workName', 'customerFull', 'fieldName'].includes(f.key) && <span className="req-note"> *</span>}
                        </label>
                        <input id={f.key} type="text" value={fields[f.key] || ''} onChange={e => handleFieldChange(f.key, e.target.value)} placeholder={f.placeholder} />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {step === 2 && !isPtd && (
          <div className="step-content">
            <h2>Этапы работ</h2>
            <p className="step-desc">Выберите этапы работ.</p>
            <div className="stages-list">
              {STAGES.map(stage => (
                <label key={stage.name} className={`stage-item ${selectedStages.includes(stage.name) ? 'selected' : ''}`}>
                  <input type="checkbox" checked={selectedStages.includes(stage.name)} onChange={() => toggleStage(stage.name)} />
                  <div className="stage-info">
                    <span className="stage-name">{stage.name}</span>
                    <span className="stage-meta">{stage.category} · {stage.typicalDuration}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>
        )}

        {step === 2 && isPtd && (
          <div className="step-content">
            <h2>Этапы работ — таблица ТЗ</h2>
            <p className="step-desc">Отредактируйте описания — они попадут в Таблицы №1 и №2.</p>
            {ptdStages.map((stage, si) => (
              <div key={si} className="ptd-stage-block">
                <h3 className="ptd-stage-title">{stage.name}</h3>
                <div className="ptd-substages">
                  {stage.subStages.map((sub, subi) => (
                    <div key={subi} className="ptd-substage-row">
                      <div className="ptd-substage-field ptd-substage-name">
                        <label>Описание этапа</label>
                        <textarea value={sub.name} onChange={e => handlePtdStageChange(si, subi, 'name', e.target.value)} rows={2} />
                      </div>
                      <div className="ptd-substage-field">
                        <label>Требования</label>
                        <textarea value={sub.requirement} onChange={e => handlePtdStageChange(si, subi, 'requirement', e.target.value)} rows={2} />
                      </div>
                      <div className="ptd-substage-field">
                        <label>Результат</label>
                        <textarea value={sub.result} onChange={e => handlePtdStageChange(si, subi, 'result', e.target.value)} rows={2} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {step === 3 && (
          <div className="step-content">
            <h2>Проверка и скачивание</h2>
            <div className="review-grid">
              <div className="readiness-panel">
                <div className="readiness-circle">
                  <svg viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r="50" fill="none" stroke="#e5e7eb" strokeWidth="8" />
                    <circle cx="60" cy="60" r="50" fill="none" stroke={readinessPct >= 80 ? '#16a34a' : readinessPct >= 50 ? '#d97706' : '#dc2626'} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${readinessPct * 3.14} 314`} transform="rotate(-90 60 60)" />
                  </svg>
                  <span className="readiness-value">{readinessPct}%</span>
                </div>
                <span className="readiness-label">Готовность ТЗ</span>
              </div>
              <div className="review-section">
                <h3>Параметры документа</h3>
                <div className="structure-summary">
                  <div className="summary-row"><span>Шаблон:</span><strong>{currentTemplate?.name}</strong></div>
                  <div className="summary-row"><span>Месторождение:</span><strong>{fields.fieldName || '—'}</strong></div>
                  <div className="summary-row"><span>Заказчик:</span><strong>{fields.customerFull || '—'}</strong></div>
                  <div className="summary-row"><span>Реквизитов:</span><strong>{filledCount} из {totalFields}</strong></div>
                  <div className="summary-row"><span>Этапов:</span><strong>{isPtd ? ptdStages.reduce((a, s) => a + s.subStages.length, 0) : selectedStages.length}</strong></div>
                </div>
              </div>
              {downloadDone && <div className="review-section download-success">Документ сформирован и скачан.</div>}
              <button className="btn btn-success btn-download" onClick={handleDownload} disabled={downloading}>
                {downloading ? 'Формирование...' : 'Скачать ТЗ (.docx)'}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="constructor-footer">
        <div className="footer-left">
          {step > 0 && <button className="btn btn-secondary" onClick={() => setStep(s => s - 1)}>← Назад</button>}
        </div>
        <div className="footer-right">
          {step === 1 && isPtd && ptdErrorCount > 0 && (
            <span className="footer-hint">Заполните обязательные поля (*)</span>
          )}
          {step < 3 && <button className="btn btn-primary" disabled={!canProceed()} onClick={() => setStep(s => s + 1)}>Далее →</button>}
        </div>
      </div>
    </div>
  );
}
