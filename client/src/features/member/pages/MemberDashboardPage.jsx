import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { assignmentService } from '../../../services/assignmentService';
import { submissionService } from '../../../services/submissionService';
import { notificationService } from '../../../services/notificationService';
import { useAuth } from '../../../context/AuthContext';
import { Badge, Button, Card, Loader, PageHeader, Table } from '../../../components/common';
import { formatDate, formatDateTime, getNotificationPath } from '../../../utils/formatters';

function MemberDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [assignRes, subRes, notifRes] = await Promise.all([
          assignmentService.getAssignments(),
          submissionService.getSubmissions(),
          notificationService.getNotifications(),
        ]);
        setAssignments(assignRes.data.assignments || []);
        setSubmissions(subRes.data.submissions || []);
        setNotifications((notifRes.data.notifications || []).slice(0, 5));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) return <Loader text="Loading your dashboard..." />;

  const revisionCount = submissions.filter((s) => s.status === 'revision_requested').length;
  const submittedCount = submissions.filter((s) => s.status !== 'draft').length;
  const pendingCount = assignments.filter(
    (a) => !a.mySubmission || a.mySubmission.status === 'draft'
  ).length;

  const assignColumns = [
    { header: 'Title', key: 'title' },
    { header: 'Category', render: (row) => row.category?.name || '-' },
    { header: 'Target', render: (row) => `${row.myProductCount || 0} / ${row.expectedDesigns}` },
    { header: 'Due Date', render: (row) => formatDate(row.dueDate) },
    {
      header: 'Status',
      render: (row) => <Badge status={row.mySubmission?.status || 'not_started'} />,
    },
    {
      header: 'Action',
      render: (row) => (
        <Link to={`/member/research-entry?assignmentId=${row._id}`}>
          <Button size="sm">Open</Button>
        </Link>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="My Dashboard"
        subtitle="Track your assigned earring research tasks, due dates, and feedback"
        action={
          <Link to="/member/research-entry">
            <Button>Submit Research</Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card>
          <p className="text-xs text-slate-500">Assigned Tasks</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{assignments.length}</p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500">Pending Work</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{pendingCount}</p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500">Submitted Batches</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{submittedCount}</p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500">Revision Requests</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{revisionCount}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card title="My Assigned Tasks">
            <Table
              columns={assignColumns}
              data={assignments}
              emptyMessage="No tasks assigned to you yet."
            />
          </Card>
        </div>

        <Card
          title="Recent Alerts"
          action={
            <Link to="/member/notifications" className="text-xs text-amber-600 font-medium hover:underline">
              View All
            </Link>
          }
        >
          {notifications.length === 0 ? (
            <p className="text-sm text-slate-500">No recent notifications.</p>
          ) : (
            <div className="space-y-3">
              {notifications.map((n) => (
                <button
                  key={n._id}
                  type="button"
                  onClick={async () => {
                    if (!n.isRead) {
                      await notificationService.markAsRead(n._id).catch(() => {});
                    }
                    navigate(getNotificationPath(n, user?.role));
                  }}
                  className="w-full text-left p-3 rounded-lg bg-slate-50 border border-slate-100 hover:bg-amber-50/60 transition cursor-pointer"
                >
                  <p className="text-sm font-medium text-slate-900">{n.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{n.body}</p>
                  <p className="text-[11px] text-slate-400 mt-1">{formatDateTime(n.createdAt)}</p>
                </button>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

export default MemberDashboardPage;

