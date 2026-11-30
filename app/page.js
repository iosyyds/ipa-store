'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { API } from '@/lib/api';
import Icon from '@/components/Icon';
import NoticeBar from '@/components/NoticeBar';
import AdCard from '@/components/AdCard';
import { useToast } from '@/components/ToastProvider';

const PAGE_SIZE = 10;

function fmtSize(bytes) {
  const n = Number(bytes || 0);
  if (!n) return '';
  const mb = n / 1048576;
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  if (mb < 1) return '< 1 MB';
  return `${Math.round(mb)} MB`;
}

export default function HomePage() {
  const toast = useToast();
  const router = useRouter();

  const [dateStr, setDateStr] = useState('');
  const [notice, setNotice] = useState('');
  const [adEnabled, setAdEnabled] = useState(true);
  const [cats, setCats] = useState([]);
  const [categoryId, setCategoryId] = useState('');
  const [search, setSearch] = useState('');
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [list, setList] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const timerRef = useRef(null);
  const reqId = useRef(0);

  useEffect(() => {
    const now = new Date();
    const week = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][now.getDay()];
    setDateStr(`${now.getMonth() + 1}月${now.getDate()}日 · ${week}`);
    (async () => {
      try {
        const settings = await API.settings();
        setNotice(settings.notice || '');
        setAdEnabled(settings.ad_enabled !== '0');
        setCats(await API.categories());
      } catch (e) {
        /* 分类加载失败不阻断列表 */
      }
    })();
  }, []);

  useEffect(() => {
    const id = ++reqId.current;
    setLoading(true);
    API.apps({ keyword, category_id: categoryId, page, page_size: PAGE_SIZE })
      .then((data) => {
        if (id !== reqId.current) return;
        setList((prev) => (page === 1 ? data.list : [...prev, ...data.list]));
        setTotal(data.total);
        setError(false);
      })
      .catch((e) => {
        if (id !== reqId.current) return;
        setError(true);
        toast(e.message, 'error');
      })
      .finally(() => {
        if (id === reqId.current) setLoading(false);
      });
  }, [keyword, categoryId, page]);

  function onSearchInput(v) {
    setSearch(v);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setKeyword(v.trim());
      setPage(1);
    }, 450);
  }

  function clearSearch() {
    setSearch('');
    setKeyword('');
    setPage(1);
  }

  function applyCategory(cid) {
    setCategoryId(String(cid || ''));
    setPage(1);
  }

  const headTitle = keyword ? `“${keyword}”的结果` : categoryId ? '分类应用' : '全部应用';

  return (
    <div className="home-wrap">
      <header className="masthead">
        <div className="masthead-eyebrow">{dateStr}</div>
        <div className="masthead-row">
          <h1 className="masthead-title">应用精选</h1>
          <span className="masthead-badge">IPA</span>
        </div>
        <p className="masthead-sub">为 iPhone 与 iPad 精选，登录后即可安装</p>
        <div className="masthead-rule" />
      </header>

      <div className="search-bar">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" />
          <path d="M21 21l-4.3-4.3" />
        </svg>
        <input
          className="search-input"
          value={search}
          onChange={(e) => onSearchInput(e.target.value)}
          placeholder="搜索应用名称"
          autoComplete="off"
        />
        <button className="search-clear" hidden={!search} onClick={clearSearch} aria-label="清除">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      <div className="chips-row">
        <button className={'chip' + (categoryId === '' ? ' active' : '')} onClick={() => applyCategory('')}>
          全部
        </button>
        {cats.map((c) => (
          <button
            key={c.id}
            className={'chip' + (categoryId === String(c.id) ? ' active' : '')}
            onClick={() => applyCategory(c.id)}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="account-entry home-rocket" onClick={() => router.push('/accounts')}>
        <span className="account-entry-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2c2.2 2.4 3.4 5.2 3.4 8.2 0 1.6-.4 3-1 4.2l4.4 2.6a1 1 0 0 1 .1 1.7l-4.9 2.9a1 1 0 0 1-1.5-.8V9.5" />
            <path d="M12 2C9.8 4.4 8.6 7.2 8.6 10.2c0 1.6.4 3 1 4.2l-4.4 2.6a1 1 0 0 0-.1 1.7l4.9 2.9a1 1 0 0 0 1.5-.8V9.5" />
          </svg>
        </span>
        <span className="account-entry-body">
          <span className="account-entry-name">小火箭共享账号</span>
          <span className="account-entry-desc">登录并授权后查看精选共享账号站</span>
        </span>
        <span className="account-entry-chevron">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </span>
      </div>

      <NoticeBar text={notice} />
      {adEnabled && <AdCard />}

      {error ? (
        <div className="list-empty">
          <div>无法连接数据接口</div>
          <small>请稍后重试，或检查后端服务</small>
        </div>
      ) : list.length === 0 ? (
        <div className="list-empty">
          {loading ? (
            <div>加载中…</div>
          ) : (
            <>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="11" cy="11" r="7" />
                <path d="M21 21l-4.3-4.3" />
              </svg>
              <div>{keyword ? '没有找到相关应用' : '暂无应用'}</div>
            </>
          )}
        </div>
      ) : (
        <div className="list-wrap">
          <div className="section-head">
            <h2>{headTitle}</h2>
            <span>共 {total} 款</span>
          </div>
          <div className="app-list-card">
            {list.map((a) => (
              <div key={a.id} className="app-row" onClick={() => router.push(`/app?id=${a.id}`)}>
                <Icon app={a} className="app-icon" />
                <div className="app-info">
                  <div className="app-name">{a.name}</div>
                  <div className="app-sub">{a.short_desc || a.category_name || 'iOS 应用'}</div>
                  <div className="app-meta">
                    {a.version ? `v${a.version}` : ''}
                    {a.version && fmtSize(a.size) ? ' · ' : ''}
                    {fmtSize(a.size)}
                  </div>
                </div>
                <span className="get-pill">获取</span>
              </div>
            ))}
          </div>

          {list.length < total && (
            <div className="list-more">
              <button className="more-btn" disabled={loading} onClick={() => setPage((p) => p + 1)}>
                {loading ? '加载中…' : '加载更多'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
