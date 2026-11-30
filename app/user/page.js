'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { API } from '@/lib/api';
import { isLoggedIn, userLogout, clearSession } from '@/lib/auth';
import { useToast } from '@/components/ToastProvider';

function LicStatusTag({ l }) {
  if (Number(l.status) === 2) return <span className="tag tag-red">已禁用</span>;
  if (l.expires_at && new Date(l.expires_at).getTime() < Date.now())
    return <span className="tag tag-gray">已过期</span>;
  return <span className="tag tag-green">有效</span>;
}

export default function UserPage() {
  const router = useRouter();
  const toast = useToast();

  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [profile, setProfile] = useState(null);
  const [licenses, setLicenses] = useState([]);
  const [logs, setLogs] = useState([]);
  const [logLimit, setLogLimit] = useState(10); // 下载记录每页 10 条，前端分页

  const [redeemCode, setRedeemCode] = useState('');
  const [oldP, setOldP] = useState('');
  const [newP, setNewP] = useState('');

  useEffect(() => {
    if (!isLoggedIn()) {
      router.replace('/login?redirect=' + encodeURIComponent('/user'));
      return;
    }
    setReady(true);
    (async () => {
      try {
        const [p, lic, lg] = await Promise.all([
          API.user.profile(),
          API.user.licenses(),
          API.user.logs(),
        ]);
        setProfile(p);
        setLicenses(lic);
        setLogs(lg);
      } catch (e) {
        // 登录态失效（401）：清掉过期令牌并回到登录页，避免停留在无入口的错误页
        if (e.status === 401 || e.code === 401) {
          clearSession();
          router.replace('/login?redirect=' + encodeURIComponent('/user'));
          return;
        }
        setError(e.message);
      }
    })();
  }, [router]);

  async function onRedeem() {
    const code = redeemCode.trim();
    if (!code) return toast('请输入授权码', 'error');
    try {
      await API.user.redeem(code);
      toast('兑换成功', 'success');
      setRedeemCode('');
      setLicenses(await API.user.licenses());
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  async function onPassword() {
    try {
      await API.user.password({ old_password: oldP, new_password: newP });
      toast('密码修改成功', 'success');
      setOldP('');
      setNewP('');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  function onLogout() {
    userLogout();
    router.push('/');
  }

  if (!ready) return <div className="empty">加载中…</div>;
  if (error) return (
    <div className="empty">
      <div>加载失败：{error}</div>
      <button
        className="btn btn-primary"
        style={{ marginTop: 16 }}
        onClick={() => {
          clearSession();
          router.replace('/login?redirect=' + encodeURIComponent('/user'));
        }}
      >
        去登录
      </button>
    </div>
  );
  if (!profile) return <div className="empty">加载中…</div>;

  return (
    <div className="page-wrap">
      <header className="profile-hero">
        <img
          className="profile-avatar"
          alt="头像"
          src={profile.avatar ? API.fileUrl(profile.avatar) : '/default-avatar.svg'}
        />
        <div className="profile-id">
          <div className="profile-name">{profile.nickname || profile.username}</div>
          <div className="profile-badges">
            <span className="uid-pill">ID {profile.uid}</span>
            <span className="uname">@{profile.username}</span>
          </div>
        </div>
      </header>

      <section className="group">
        <h2 className="group-title">我的授权码 · {licenses.length}</h2>
        <div className="group-card">
          {licenses.length ? licenses.map((l, i) => (
            <div key={i} className="lic-row">
              <div className="lic-top">
                <span className="lic-code">{l.code}</span>
                <LicStatusTag l={l} />
              </div>
              <div className="lic-sub">
                {Number(l.scope) === 1 ? (l.app_name || '指定应用') : '通用授权'} · 到期 {l.expires_at || '永久'}
              </div>
            </div>
          )) : (
            <div className="list-empty" style={{ padding: '32px 20px' }}>还没有授权码</div>
          )}
        </div>
      </section>

      <section className="group">
        <h2 className="group-title">兑换授权码</h2>
        <div className="group-card pad">
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="input"
              style={{ flex: 1 }}
              value={redeemCode}
              onChange={(e) => setRedeemCode(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onRedeem()}
              placeholder="输入卡密"
            />
            <button className="btn btn-primary" style={{ flex: 'none', padding: '0 20px' }} onClick={onRedeem}>
              兑换
            </button>
          </div>
          <p className="lic-sub" style={{ marginTop: 9 }}>兑换后即可下载对应的受限应用</p>
        </div>
      </section>

      <section className="group">
        <h2 className="group-title">下载记录 · {logs.length}</h2>
        <div className="group-card">
          {logs.length ? logs.slice(0, logLimit).map((l, i) => (
            <div key={i} className="log-row">
              <div className="log-main">
                <div className="log-app">{l.app_name || '—'}</div>
                <div className="log-time">{l.created_at}</div>
              </div>
              <div className="log-right">
                {l.license_id
                  ? <span className="tag tag-orange">授权</span>
                  : <span className="tag tag-green">免费</span>}
                <span className="log-ip">{l.ip}</span>
              </div>
            </div>
          )) : (
            <div className="list-empty" style={{ padding: '32px 20px' }}>暂无下载记录</div>
          )}
          {logs.length > logLimit && (
            <div className="table-more">
              <button className="more-btn" onClick={() => setLogLimit((v) => v + 10)}>
                加载更多（剩余 {logs.length - logLimit} 条）
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="group">
        <h2 className="group-title">账户</h2>
        <div className="group-card">
          <div className="row-item">
            <span className="row-ico">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
                <path d="M3 6.5l9 6.5 9-6.5" />
              </svg>
            </span>
            <span className="row-label">邮箱</span>
            <span className="row-value">{profile.email || '未绑定'}</span>
          </div>
          <div className="row-item">
            <span className="row-ico">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="5" width="18" height="16" rx="2.5" />
                <path d="M3 10h18M8 3v4M16 3v4" />
              </svg>
            </span>
            <span className="row-label">注册时间</span>
            <span className="row-value">{profile.created_at}</span>
          </div>
          <div className="row-item" onClick={onLogout} style={{ cursor: 'pointer' }}>
            <span className="row-label" style={{ color: 'var(--red)', fontWeight: 560 }}>退出登录</span>
          </div>
        </div>
      </section>

      <section className="group">
        <h2 className="group-title">修改密码</h2>
        <div className="group-card pad">
          <div className="field">
            <label>原密码</label>
            <input className="input" type="password" value={oldP} onChange={(e) => setOldP(e.target.value)} />
          </div>
          <div className="field" style={{ marginBottom: 12 }}>
            <label>新密码（至少 6 位）</label>
            <input className="input" type="password" value={newP} onChange={(e) => setNewP(e.target.value)} />
          </div>
          <button className="btn btn-primary" style={{ width: '100%', height: 46 }} onClick={onPassword}>
            保存新密码
          </button>
        </div>
      </section>
    </div>
  );
}
