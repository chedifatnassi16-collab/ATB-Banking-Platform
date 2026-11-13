import { useEffect, useMemo, useState } from 'react';
import { fetchNotifications, markNotificationsRead } from '../../api/client';

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchNotifications().then(setItems);
  }, []);

  const filtered = useMemo(() => {
    if (filter === 'unread') return items.filter((n) => !n.read);
    if (filter === 'read') return items.filter((n) => n.read);
    return items;
  }, [items, filter]);

  const unreadCount = items.filter((n) => !n.read).length;

  const markAll = async () => {
    const updated = await markNotificationsRead();
    setItems(updated);
  };

  return (
    <div>
      <div className="cp-head">
        <div>
          <h1>Notifications</h1>
          <p>
            {unreadCount > 0
              ? `${unreadCount} notification(s) non lue(s).`
              : 'Tout est à jour.'}
          </p>
        </div>
        <button className="btn-atb ghost" type="button" onClick={markAll}>
          Tout marquer comme lu
        </button>
      </div>

      <div className="filter-row">
        {[
          ['all', 'Toutes'],
          ['unread', 'Non lues'],
          ['read', 'Lues'],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`chip-btn ${filter === key ? 'active' : ''}`}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="cp-card" style={{ padding: 0, overflow: 'hidden' }}>
        {filtered.length === 0 && <div className="empty-state">Aucune notification.</div>}
        {filtered.map((n) => (
          <div key={n.id} className={`notif-item ${n.read ? '' : 'unread'}`}>
            <div>
              <strong>{n.title}</strong>
              <div className="list-meta">
                <span>
                  {n.message}
                  <br />
                  {new Date(n.created_at).toLocaleString('fr-FR')}
                </span>
              </div>
            </div>
            <span className={`pill ${n.read ? 'neutral' : 'bad'}`}>
              {n.read ? 'Lu' : 'Nouveau'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
