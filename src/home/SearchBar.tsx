import { useState, type FormEvent } from 'react';
import { Icon } from '../components/Controls';

export function SearchBar() {
  const [q, setQ] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const v = q.trim();
    if (!v) return;
    window.open(`https://www.google.com/search?q=${encodeURIComponent(v)}`, '_blank', 'noopener');
    setQ('');
  };

  return (
    <form className="search-bar" role="search" onSubmit={submit}>
      <Icon name="search" />
      <input type="search" value={q} enterKeyHint="search" placeholder="Google で検索" aria-label="Google で検索" onChange={e => setQ(e.target.value)} />
      <span className="search-dots" aria-hidden="true">
        <i /><i /><i /><i />
      </span>
    </form>
  );
}
