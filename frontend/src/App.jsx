import { useEffect, useState } from 'react'

const STORAGE_THEME_KEY = 'quickpoll_theme'
const STORAGE_LANG_KEY = 'quickpoll_lang'
const MAX_OPTIONS = 10

const TRANSLATIONS = {
  en: {
    liveBadge: 'LIVE',
    pollQuestionLabel: 'Poll Question',
    pollQuestionPlaceholder: 'e.g. What is your favorite backend language?',
    pollOptionsLabel: 'Poll Options',
    optionPlaceholder: 'Option {n}',
    addOption: '+ Add Another Option',
    allowMultipleLabel: 'Allow selecting multiple options',
    createPoll: 'Create Live Poll',
    creatingPoll: 'Creating poll...',
    submitVote: 'Submit Vote',
    submittingVote: 'Submitting vote...',
    copyLink: 'Copy shareable live link',
    linkCopied: 'Link copied to clipboard',
    totalVotes: 'Total votes',
    multipleChoiceHint: 'Multiple choices allowed',
    singleChoiceHint: 'Single choice only',
    createNewPoll: '+ Create new poll',
    loadingPoll: 'Loading poll...',
    pollNotFoundError: 'Poll not found or failed to load.',
    invalidFormError: 'Enter a question (at least 3 characters) and at least 2 distinct options.',
    requestFailed: 'Request failed',
    clipboardError: 'Could not copy link to clipboard.',
    themeToDark: 'Dark',
    themeToLight: 'Light',
    langSwitchLabel: 'UK',
    backToCreate: 'Create a new poll',
  },
  uk: {
    liveBadge: 'НАЖИВО',
    pollQuestionLabel: 'Питання опитування',
    pollQuestionPlaceholder: 'Наприклад: Яка ваша улюблена мова для бекенду?',
    pollOptionsLabel: 'Варіанти відповіді',
    optionPlaceholder: 'Варіант {n}',
    addOption: '+ Додати ще варіант',
    allowMultipleLabel: 'Дозволити вибір кількох варіантів',
    createPoll: 'Створити опитування',
    creatingPoll: 'Створення...',
    submitVote: 'Проголосувати',
    submittingVote: 'Надсилання голосу...',
    copyLink: 'Скопіювати посилання для голосування',
    linkCopied: 'Посилання скопійовано',
    totalVotes: 'Усього голосів',
    multipleChoiceHint: 'Можна обрати кілька варіантів',
    singleChoiceHint: 'Можна обрати один варіант',
    createNewPoll: '+ Створити нове опитування',
    loadingPoll: 'Завантаження опитування...',
    pollNotFoundError: 'Опитування не знайдено або не вдалося завантажити.',
    invalidFormError: 'Введіть питання (мінімум 3 символи) та принаймні 2 унікальні варіанти.',
    requestFailed: 'Помилка запиту',
    clipboardError: 'Не вдалося скопіювати посилання.',
    themeToDark: 'Темна',
    themeToLight: 'Світла',
    langSwitchLabel: 'EN',
    backToCreate: 'Створити нове опитування',
  },
}

function getInitialLang() {
  try {
    return localStorage.getItem(STORAGE_LANG_KEY) === 'uk' ? 'uk' : 'en'
  } catch {
    return 'en'
  }
}

function getInitialTheme() {
  try {
    return localStorage.getItem(STORAGE_THEME_KEY) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

export default function App() {
  const [lang, setLang] = useState(getInitialLang)
  const [theme, setTheme] = useState(getInitialTheme)
  const [pollId, setPollId] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    return params.get('poll') || ''
  })

  const [poll, setPoll] = useState(null)
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [allowMultiple, setAllowMultiple] = useState(false)
  const [selectedOptions, setSelectedOptions] = useState([])
  const [hasVoted, setHasVoted] = useState(false)
  const [copied, setCopied] = useState(false)

  const [loadingPoll, setLoadingPoll] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [voting, setVoting] = useState(false)
  const [error, setError] = useState('')

  const t = (key) => TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme)
    } catch {
      // ignore storage error
    }
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem(STORAGE_LANG_KEY, lang)
    } catch {
      // ignore storage error
    }
  }, [lang])

  useEffect(() => {
    if (!pollId) {
      setPoll(null)
      setLoadingPoll(false)
      return
    }

    let cancelled = false
    setLoadingPoll(true)
    setError('')

    fetch(`/api/polls/${encodeURIComponent(pollId)}`)
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          throw new Error(data.detail || res.statusText || `HTTP ${res.status}`)
        }
        return res.json()
      })
      .then((data) => {
        if (!cancelled) {
          setPoll(data)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setPoll(null)
          setError(`${t('pollNotFoundError')} (${err.message})`)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingPoll(false)
        }
      })

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws/polls/${encodeURIComponent(pollId)}`)

    ws.onmessage = (event) => {
      try {
        const updated = JSON.parse(event.data)
        if (!cancelled) {
          setPoll(updated)
        }
      } catch (err) {
        console.error(err)
      }
    }

    return () => {
      cancelled = true
      ws.close()
    }
  }, [pollId])

  const handleAddOption = () => {
    if (options.length < MAX_OPTIONS) {
      setOptions([...options, ''])
    }
  }

  const handleOptionChange = (idx, val) => {
    const next = [...options]
    next[idx] = val
    setOptions(next)
  }

  const handleRemoveOption = (idx) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== idx))
    }
  }

  const resetToCreate = () => {
    setPoll(null)
    setPollId('')
    setHasVoted(false)
    setSelectedOptions([])
    setError('')
    window.history.pushState({}, '', '/')
  }

  const handleCreatePoll = async (e) => {
    e.preventDefault()
    setError('')

    const cleanedQuestion = question.trim()
    const validOptions = []
    const seen = new Set()
    for (const raw of options) {
      const item = raw.trim()
      if (item && !seen.has(item.toLowerCase())) {
        seen.add(item.toLowerCase())
        validOptions.push(item)
      }
    }

    if (cleanedQuestion.length < 3 || validOptions.length < 2) {
      setError(t('invalidFormError'))
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/polls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: cleanedQuestion,
          options: validOptions,
          allow_multiple: allowMultiple,
        }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.detail || res.statusText || `HTTP ${res.status}`)
      }

      const data = await res.json()
      setPoll(data)
      setPollId(data.id)
      setHasVoted(false)
      setSelectedOptions([])
      window.history.pushState({}, '', `?poll=${data.id}`)
    } catch (err) {
      setError(`${t('requestFailed')}: ${err.message}`)
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleSelect = (optId) => {
    if (hasVoted || !poll) return

    if (poll.allow_multiple) {
      setSelectedOptions((prev) =>
        prev.includes(optId) ? prev.filter((id) => id !== optId) : [...prev, optId]
      )
    } else {
      setSelectedOptions([optId])
    }
  }

  const handleVote = async () => {
    if (!selectedOptions.length || hasVoted || !poll) return

    setVoting(true)
    setError('')
    try {
      const res = await fetch(`/api/polls/${encodeURIComponent(poll.id)}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ option_ids: selectedOptions }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.detail || res.statusText || `HTTP ${res.status}`)
      }

      const data = await res.json()
      setPoll(data)
      setHasVoted(true)
    } catch (err) {
      setError(`${t('requestFailed')}: ${err.message}`)
    } finally {
      setVoting(false)
    }
  }

  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError(t('clipboardError'))
    }
  }

  return (
    <div className="container">
      <div className="header">
        <div className="header-left">
          <div className="logo">QuickPoll</div>
          {poll && <span className="badge">{t('liveBadge')}</span>}
        </div>
        <div className="header-controls">
          <button
            type="button"
            className="btn-control"
            onClick={() => setLang(lang === 'en' ? 'uk' : 'en')}
          >
            {t('langSwitchLabel')}
          </button>
          <button
            type="button"
            className="btn-control"
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          >
            {theme === 'light' ? t('themeToDark') : t('themeToLight')}
          </button>
        </div>
      </div>

      {error && (
        <div className="error-banner" role="alert">
          <span>{error}</span>
          <div className="error-actions">
            {pollId && !poll && (
              <button type="button" className="error-link" onClick={resetToCreate}>
                {t('backToCreate')}
              </button>
            )}
            <button
              type="button"
              className="error-dismiss"
              aria-label="Dismiss error"
              onClick={() => setError('')}
            >
              &times;
            </button>
          </div>
        </div>
      )}

      {loadingPoll ? (
        <div className="state-box">{t('loadingPoll')}</div>
      ) : !poll ? (
        <form onSubmit={handleCreatePoll}>
          <div className="form-group">
            <label htmlFor="questionInput">{t('pollQuestionLabel')}</label>
            <input
              id="questionInput"
              type="text"
              placeholder={t('pollQuestionPlaceholder')}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>{t('pollOptionsLabel')}</label>
            <div className="options-list">
              {options.map((opt, idx) => (
                <div key={idx} className="option-input-row">
                  <input
                    type="text"
                    placeholder={t('optionPlaceholder').replace('{n}', String(idx + 1))}
                    value={opt}
                    onChange={(e) => handleOptionChange(idx, e.target.value)}
                    required
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      className="btn-remove"
                      onClick={() => handleRemoveOption(idx)}
                      aria-label="Remove option"
                    >
                      &times;
                    </button>
                  )}
                </div>
              ))}
            </div>

            {options.length < MAX_OPTIONS && (
              <button
                type="button"
                className="btn-add-opt"
                onClick={handleAddOption}
              >
                {t('addOption')}
              </button>
            )}
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={allowMultiple}
              onChange={(e) => setAllowMultiple(e.target.checked)}
            />
            <span>{t('allowMultipleLabel')}</span>
          </label>

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? t('creatingPoll') : t('createPoll')}
          </button>
        </form>
      ) : (
        <div className="poll-view">
          <h2>{poll.question}</h2>
          <p className="poll-mode-hint">
            {poll.allow_multiple ? t('multipleChoiceHint') : t('singleChoiceHint')}
          </p>

          <div className="options-view">
            {poll.options.map((opt) => {
              const isSelected = selectedOptions.includes(opt.id)
              return (
                <div
                  key={opt.id}
                  className={`poll-option-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => handleToggleSelect(opt.id)}
                >
                  <div
                    className="progress-bar"
                    style={{ width: `${opt.percentage}%` }}
                  />
                  <span className="option-text">{opt.text}</span>
                  <span className="option-stats">
                    {opt.percentage}% ({opt.votes})
                  </span>
                </div>
              )
            })}
          </div>

          {!hasVoted ? (
            <button
              type="button"
              className="btn-primary"
              style={{ marginTop: 12 }}
              disabled={!selectedOptions.length || voting}
              onClick={handleVote}
            >
              {voting ? t('submittingVote') : t('submitVote')}
            </button>
          ) : (
            <button
              type="button"
              className="share-link-box"
              onClick={copyShareLink}
            >
              {copied ? t('linkCopied') : t('copyLink')}
            </button>
          )}

          <div className="poll-footer">
            <span>{t('totalVotes')}: {poll.total_votes}</span>
            <a
              href="/"
              className="footer-link"
              onClick={(e) => {
                e.preventDefault()
                resetToCreate()
              }}
            >
              {t('createNewPoll')}
            </a>
          </div>
        </div>
      )}
    </div>
  )
}
