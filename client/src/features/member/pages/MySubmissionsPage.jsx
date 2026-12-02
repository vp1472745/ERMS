import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { submissionService } from '../../../services/submissionService';
import { useToast } from '../../../context/ToastContext';
import {
  Badge,
  Button,
  Card,
  ImagePreview,
  Loader,
  Modal,
  PageHeader,
  Table,
} from '../../../components/common';
import { formatDateTime, formatPrice, getImageUrl } from '../../../utils/formatters';

function MySubmissionsPage() {
  const toast = useToast();
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    async function loadSubmissions() {
      try {
        const res = await submissionService.getSubmissions();
        setSubmissions(res.data.submissions || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadSubmissions();
  }, []);

  async function viewDetail(id) {
    try {
      const res = await submissionService.getSubmissionById(id);
      setDetail(res.data);
    } catch (err) {
      toast.error('Could not load submission details');
    }
  }

  const columns = [
    { header: 'Assignment', render: (row) => row.assignment?.title || '-' },
    { header: 'Designs', key: 'productCount' },
    { header: 'Approved', key: 'approvedCount' },
    { header: 'Status', render: (row) => <Badge status={row.status} /> },
    { header: 'Admin Feedback', render: (row) => row.reviewComment || '-' },
    { header: 'Updated', render: (row) => formatDateTime(row.updatedAt) },
    {
      header: 'Action',
      render: (row) => (
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => viewDetail(row._id)}>
            View Designs
          </Button>
          {['draft', 'revision_requested', 'rejected'].includes(row.status) &&
            row.assignment?._id && (
              <Link to={`/member/research-entry?assignmentId=${row.assignment._id}`}>
                <Button size="sm" variant="warning">
                  Edit &amp; Resubmit
                </Button>
              </Link>
            )}
        </div>
      ),
    },
  ];

  if (loading) return <Loader text="Loading your research history..." />;

  return (
    <div>
      <PageHeader
        title="My Research History"
        subtitle="Track your submitted research batches, product statuses, and admin feedback"
      />
      <Card>
        <Table
          columns={columns}
          data={submissions}
          emptyMessage="You have not created any submissions yet."
        />
      </Card>

      <Modal
        isOpen={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={`Submission Details: ${detail?.submission?.assignment?.title || ''}`}
        maxWidth="max-w-3xl"
      >
        {detail && (
          <div className="space-y-4">
            {detail.submission.reviewComment && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-900">
                <strong>Admin Comment:</strong> {detail.submission.reviewComment}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {detail.products.map((p) => (
                <div key={p._id} className="p-3 border border-slate-200 rounded-lg flex gap-3">
                  {p.images?.[0] && (
                    <ImagePreview
                      src={getImageUrl(p.images[0].url)}
                      alt={p.name}
                      className="w-16 h-16 object-cover rounded border shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium text-sm truncate">{p.name}</p>
                      <Badge status={p.reviewStatus} />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {formatPrice(p.estimatedPrice, p.currency)} / pc × {p.suggestedQuantity} pcs
                    </p>
                    <p className="text-xs font-semibold text-emerald-700 mt-0.5">
                      Total:{' '}
                      {formatPrice(
                        p.totalEstimatedPrice || p.estimatedPrice * p.suggestedQuantity,
                        p.currency
                      )}
                    </p>
                    {p.adminFeedback && (
                      <p className="text-xs text-rose-600 mt-1">Feedback: {p.adminFeedback}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {['draft', 'revision_requested', 'rejected'].includes(detail.submission.status) &&
              detail.submission.assignment?._id && (
                <div className="flex justify-end pt-2 border-t border-slate-200">
                  <Link
                    to={`/member/research-entry?assignmentId=${detail.submission.assignment._id}`}
                  >
                    <Button variant="warning">Edit &amp; Resubmit Designs</Button>
                  </Link>
                </div>
              )}
          </div>
        )}
      </Modal>
    </div>
  );
}

export default MySubmissionsPage;
