import { useState } from 'react';
import { Query } from '@lucasmarkes/hairline/react';
import { aiApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import { format, addDays } from 'date-fns';
import { Empty, PageHead } from '@/components/console';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function AiChatPage() {
  const { role, plantId } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const send = async (text: string) => {
    setMessages((m) => [...m, { role: 'user', content: text }]);
    setLoading(true);
    try {
      const res = await aiApi.insights(text);
      setMessages((m) => [...m, { role: 'assistant', content: res.content + (res.stub ? ' (stub)' : '') }]);
    } catch {
      setMessages((m) => [...m, { role: 'assistant', content: 'Failed to get response.' }]);
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    ...(role === 'PLANT_OPERATOR' && plantId ? [{
      label: 'Suggest my bid for tomorrow',
      action: () => aiApi.bidStrategy(plantId, format(addDays(new Date(), 1), 'yyyy-MM-dd'))
        .then(r => setMessages(m => [...m, { role: 'assistant', content: r.content }]))
    }] : []),
    { label: 'Explain merit-order dispatch', action: () => send('Explain merit-order dispatch in electricity markets') },
    { label: 'Market trend analysis', action: () => send('What factors affect market clearing prices?') },
  ];

  return (
    <>
      <PageHead title="AI Market Advisor" />
      <section className="panel w-full max-w-4xl">
        <div aria-live="polite" className="max-h-[60dvh] min-h-96 overflow-y-auto">
          {messages.length === 0 && !loading && (
            <Empty figure={<Query label="A question mark" />} title="Ask a question about the electricity market">
              <div className="flex flex-wrap gap-2">
                {quickActions.map((qa) => (
                  <button key={qa.label} type="button" onClick={qa.action} className="btn btn-sm">{qa.label}</button>
                ))}
              </div>
            </Empty>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`grid gap-1 border-b px-6 py-4 ${m.role === 'user' ? 'bg-paper-3' : ''}`}>
              <span className={`text-sm font-medium ${m.role === 'user' ? 'text-signal' : 'text-cool'}`}>{m.role === 'user' ? 'You' : 'Advisor'}</span>
              <p className="max-w-[70ch] whitespace-pre-wrap">{m.content}</p>
            </div>
          ))}
          {loading && <p role="status" className="px-6 py-4 text-dim">Thinking…</p>}
        </div>
        {messages.length > 0 && (
          <div className="flex flex-wrap gap-2 px-6 py-3">
            {quickActions.map((qa) => (
              <button key={qa.label} type="button" onClick={qa.action} className="btn btn-sm">{qa.label}</button>
            ))}
          </div>
        )}
        <form onSubmit={(e) => { e.preventDefault(); if (input.trim()) { send(input); setInput(''); } }} className="flex gap-2 px-6 py-4">
          <input aria-label="Your question" className="input flex-1" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about bids, clearing, strategy…" />
          <button type="submit" className="btn btn-primary">Send</button>
        </form>
      </section>
    </>
  );
}
