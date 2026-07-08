import { FormEvent, useState } from 'react';

interface Props {
  onAsk: (question: string) => void;
  disabled?: boolean;
}

export function QuestionPanel({ onAsk, disabled = false }: Props) {
  const [question, setQuestion] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!question.trim() || disabled) return;
    onAsk(question.trim());
    setQuestion('');
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        display: 'flex',
        padding: '12px 20px',
        borderTop: '1px solid #263348',
        background: '#172033',
      }}
    >
      <input
        type="text"
        value={question}
        onChange={e => setQuestion(e.target.value)}
        placeholder={disabled ? 'Import documents before asking...' : 'Ask a question about your documents...'}
        disabled={disabled}
        style={{
          flex: 1,
          padding: '10px 14px',
          background: '#0f1729',
          color: disabled ? '#71819c' : '#e0e0e0',
          border: '1px solid #3b4b66',
          borderRadius: '6px',
          fontSize: '14px',
          outline: 'none',
        }}
      />
      <button
        type="submit"
        disabled={disabled || !question.trim()}
        style={{
          marginLeft: '10px',
          padding: '10px 20px',
          background: disabled || !question.trim() ? '#3b4b66' : '#2d6cdf',
          color: '#fff',
          border: 'none',
          borderRadius: '6px',
          cursor: disabled || !question.trim() ? 'default' : 'pointer',
          fontSize: '14px',
          fontWeight: 500,
        }}
      >
        Ask
      </button>
    </form>
  );
}
