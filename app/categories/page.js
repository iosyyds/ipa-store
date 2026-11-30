'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { API } from '@/lib/api';

export default function CategoriesPage() {
  const router = useRouter();
  const [items, setItems] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const cats = await API.categories();
        const total = cats.reduce((s, c) => s + Number(c.app_count || 0), 0);
        setItems([{ id: '', name: '全部应用', app_count: total }, ...cats]);
      } catch (e) {
        setError(true);
      }
    })();
  }, []);

  return (
    <main className="cat-page">
      <header className="page-head">
        <h1>类别</h1>
        <p>按分类浏览精选应用</p>
      </header>

      {error ? (
        <div className="list-empty">
          <div>无法连接数据接口</div>
          <small>请稍后重试，或检查后端服务</small>
        </div>
      ) : items === null ? (
        <div className="list-empty">加载中…</div>
      ) : items.length <= 1 ? (
        <div className="list-empty">暂无分类，请到后台为应用设置分类</div>
      ) : (
        <div className="cat-grid">
          {items.map((c, i) => (
            <button
              key={c.id || 'all'}
              type="button"
              className={'cat-card' + (i === 0 ? ' is-dark' : '')}
              onClick={() => router.push(`/category?id=${encodeURIComponent(c.id)}`)}
            >
              <span className="cat-top">
                <span className="cat-index">{String(i + 1).padStart(2, '0')}</span>
                <span className="cat-count">{c.app_count != null ? `${c.app_count} 款` : ''}</span>
              </span>
              <span className="cat-name">{c.name}</span>
              <span className="cat-arrow">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </span>
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
