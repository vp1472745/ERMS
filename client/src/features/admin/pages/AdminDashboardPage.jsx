import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { reportService } from '../../../services/reportService';
import { Badge, Button, Card, Loader, PageHeader, Table } from '../../../components/common';
import { formatDateTime } from '../../../utils/formatters';

function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [recentSubmissions, setRecentSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const res = await reportService.getDashboardStats();
        setStats(res.data.stats);
        setRecentSubmissions(res.data.recentSubmissions || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  if (loading) return <Loader text="Loading dashboard..." />;

  const statCards = [
    { label: 'Active Team Members', value: stats?.totalMembers || 0 },
    { label: 'Assigned Tasks', value: stats?.totalAssignments || 0 },
    { label: 'Pending Tasks', value: stats?.pendingAssignments || 0 },
    { label: 'Submitted Research', value: stats?.totalSubmissions || 0 },
    { label: 'Awaiting Review', value: stats?.awaitingReview || 0 },
    { label: 'Approved Designs', value: stats?.approvedDesigns || 0 },
    { label: 'Shortlisted Items', value: stats?.shortlistedCount || 0 },
  ];

  const columns = [
    {
      header: 'Assignment',
      render: (row) => row.assignment?.title || '-',
    },
    {
      header: 'Team Member',
      render: (row) => row.member?.name || '-',
    },
    {
      header: 'Status',
      render: (row) => <Badge status={row.status} />,
    },
    {
      header: 'Updated',
      render: (row) => formatDateTime(row.updatedAt),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Admin Dashboard"
        subtitle="Overview of team research progress, reviews, and shortlisted designs"
        action={
          <Link to="/admin/assignments">
            <Button>Create Assignment</Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
        {statCards.map((item) => (
          <Card key={item.label}>
            <p className="text-xs font-medium text-slate-500">{item.label}</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{item.value}</p>
          </Card>
        ))}
      </div>

      <Card
        title="Recent Submissions"
        action={
          <Link to="/admin/submissions" className="text-sm text-amber-600 font-medium hover:underline">
            View All
          </Link>
        }
      >
        <Table columns={columns} data={recentSubmissions} emptyMessage="No submissions yet." />
      </Card>
    </div>
  );
}

export default AdminDashboardPage;

