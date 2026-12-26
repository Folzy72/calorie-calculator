import React, { useEffect, useMemo, useState } from 'react';

const API = 'http://localhost:3001/api';

async function request(path) {
  const response = await fetch(API + path);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Ошибка сервера (${response.status})`);
  return data;
}

const number = (value) => Number(value || 0);
const format = (value) => Number(value || 0).toLocaleString('ru-RU', { maximumFractionDigits: 1 });

export default function App() {
  const [query, setQuery] = useState('');
  const [foods, setFoods] = useState([]);
  const [selected, setSelected] = useState(null);
  const [grams, setGrams] = useState('100');
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!query.trim()) {
      setFoods([]);
      setLoading(false);
      setError('');
      return undefined;
    }

    setLoading(true);
    const timer = setTimeout(() => {
      request(`/foods?q=${encodeURIComponent(query)}`)
        .then((data) => {
          if (!cancelled) {
            setFoods(data.foods || []);
            setError('');
          }
        })
        .catch((e) => { if (!cancelled) setError(e.message); })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const total = useMemo(() => items.reduce((sum, item) => sum + item.calories, 0), [items]);
  const currentCalories = selected ? number(selected.calories) * number(grams) / 100 : 0;

  function addItem(event) {
    event.preventDefault();
    if (!selected || number(grams) <= 0) return;

    setItems((current) => [...current, {
      key: `${Date.now()}-${Math.random()}`,
      name: selected.name,
      grams: number(grams),
      calories: currentCalories,
    }]);
    setSelected(null);
    setGrams('100');
    setQuery('');
    setFoods([]);
  }

  function clearAll() {
    setItems([]);
    setSelected(null);
    setGrams('100');
    setQuery('');
    setFoods([]);
  }

  async function exportCalculation() {
    if (!items.length || exporting) return;
    setExporting(true);
    setError('');
    try {
      const response = await fetch(`${API}/export`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map(({ name, grams, calories }) => ({ name, grams, calories })),
        }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Не удалось экспортировать расчёт.');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'расчёт.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e.message);
    } finally {
      setExporting(false);
    }
  }

  return (
    <main className="app">
      <h1>Калькулятор калорий</h1>

      <section>
        <h2>1. Найти продукт</h2>
        <label htmlFor="food-search">Введите название продукта:</label>
        <input
          id="food-search"
          className="text-input"
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setSelected(null);
          }}
          placeholder="Например, куриная грудка"
          autoComplete="off"
        />

        {loading && <p>Поиск...</p>}
        {error && <p className="error">Ошибка: {error}</p>}
        {query.trim() && !loading && !error && foods.length === 0 && (
          <p>Продукты не найдены. Проверьте название.</p>
        )}
        {foods.length > 0 && (
          <div className="food-results">
            <p>Выберите продукт:</p>
            {foods.map((food) => (
              <button
                type="button"
                className="food-choice"
                key={food.id}
                onClick={() => setSelected(food)}
              >
                {food.name} — {format(food.calories)} ккал на 100 г
              </button>
            ))}
          </div>
        )}
      </section>

      {selected && (
        <section>
          <h2>2. Указать вес</h2>
          <p>Выбранный продукт: <strong>{selected.name}</strong></p>
          <form onSubmit={addItem}>
            <label htmlFor="grams">Введите вес в граммах:</label>
            <input
              id="grams"
              className="text-input grams-input"
              type="number"
              min="1"
              max="100000"
              step="1"
              value={grams}
              onChange={(event) => setGrams(event.target.value)}
              required
            />
            <p>Калорийность этого количества: <strong>{format(currentCalories)} ккал</strong></p>
            <button type="submit" disabled={!number(grams) || number(grams) <= 0}>Добавить продукт</button>
            <button type="button" className="plain-button" onClick={() => setSelected(null)}>Отмена</button>
          </form>
        </section>
      )}

      <section>
        <h2>3. Состав блюда</h2>
        {items.length === 0 ? (
          <p>Пока ничего не добавлено.</p>
        ) : (
          <ul className="items-list">
            {items.map((item) => (
              <li key={item.key}>
                <span>{item.name} — {format(item.grams)} г — {format(item.calories)} ккал</span>
                <button
                  type="button"
                  className="plain-button"
                  onClick={() => setItems((current) => current.filter((entry) => entry.key !== item.key))}
                >
                  Удалить
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="total">Общая калорийность: <strong>{format(total)} ккал</strong></p>
        <button type="button" className="plain-button" onClick={clearAll} disabled={!items.length}>
          Очистить расчёт
        </button>
        <button type="button" className="plain-button" onClick={exportCalculation} disabled={!items.length || exporting}>
          {exporting ? 'Экспорт...' : 'Экспортировать CSV'}
        </button>
        {error && <p className="error">Ошибка: {error}</p>}
      </section>

      <p className="note">Расчёт выполняется по калорийности продуктов из базы данных на 100 граммов.</p>
    </main>
  );
}
