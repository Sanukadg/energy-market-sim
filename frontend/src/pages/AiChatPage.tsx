import { useState } from 'react';
import { aiApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import { format, addDays } from 'date-fns';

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
    <div className="max-w-2xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">AI Market Advisor</h1>
      <div className="flex flex-wrap gap-2">
        {quickActions.map((qa) => (
          <button key={qa.label} onClick={qa.action} className="btn btn-secondary text-xs">{qa.label}</button>
        ))}
      </div>
      <div className="card min-h-96 flex flex-col">
        <div className="flex-1 space-y-3 overflow-y-auto mb-4">
          {messages.length === 0 && <p className="text-slate-400 text-sm">Ask a question about the electricity market...</p>}
          {messages.map((m, i) => (
            <div key={i} className={`p-3 rounded-lg text-sm ${m.role === 'user' ? 'bg-blue-100 ml-8' : 'bg-slate-100 mr-8'}`}>
              {m.content}
            </div>
          ))}
          {loading && <p className="text-slate-400 text-sm">Thinking...</p>}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); if (input.trim()) { send(input); setInput(''); } }} className="flex gap-2">
          <input className="input flex-1" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about bids, clearing, strategy..." />
          <button type="submit" className="btn btn-primary">Send</button>
        </form>
      </div>
    </div>
  );
}
