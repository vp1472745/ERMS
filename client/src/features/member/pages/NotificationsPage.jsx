import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationService } from '../../../services/notificationService';
import { useAuth } from '../../../context/AuthContext';
import { Badge, Button, Card, Loader, PageHeader } from '../../../components/common';
import { formatDateTime, getNotificationPath } from '../../../utils/formatters';

function NotificationsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNotifications();
  }, []);

  async function loadNotifications() {
    try {
      const res = await notificationService.getNotifications();
      setNotifications(res.data.notifications || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleMarkRead(e, id) {
    e.stopPropagation();
    try {
      await notificationService.markAsRead(id);
      loadNotifications();
    } catch (err) {
      console.error(err);
    }
  }

  async function handleOpenNotification(item) {
    if (!item.isRead) {
      try {
        await notificationService.markAsRead(item._id);
      } catch (err) {
        console.error(err);
      }
    }
    navigate(getNotificationPath(item, user?.role));
  }

  async function handleMarkAllRead() {
    try {
      await notificationService.markAllAsRead();
      loadNotifications();
    } catch (err) {
      console.error(err);
    }
  }

  if (loading) return <Loader text="Loading notifications..." />;

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle="Click any notification to jump directly to that section"
        action={
          notifications.length > 0 && (
            <Button variant="outline" onClick={handleMarkAllRead}>
              Mark All as Read
            </Button>
          )
        }
      />

      <Card>
        {notifications.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-8">No notifications yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {notifications.map((n) => (
              <div
                key={n._id}
                onClick={() => handleOpenNotification(n)}
                className={`py-4 px-2 rounded-lg flex items-start justify-between gap-4 cursor-pointer hover:bg-slate-50 transition ${
                  n.isRead ? 'opacity-70' : ''
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-semibold text-slate-900">{n.title}</h4>
                    {!n.isRead && <Badge status="published" text="New" />}
                  </div>
                  <p className="text-sm text-slate-600 mt-1">{n.body}</p>
                  <p className="text-xs text-slate-400 mt-1">{formatDateTime(n.createdAt)}</p>
                </div>

                {!n.isRead && (
                  <Button size="sm" variant="outline" onClick={(e) => handleMarkRead(e, n._id)}>
                    Mark Read
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export default NotificationsPage;
