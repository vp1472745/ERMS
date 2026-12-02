import { useEffect, useState } from 'react';
import { submissionService } from '../../../services/submissionService';
import { productService } from '../../../services/productService';
import { shortlistService } from '../../../services/shortlistService';
import {
  Badge,
  Button,
  Card,
  ImagePreview,
  Input,
  Loader,
  Modal,
  PageHeader,
  Select,
  Table,
  Textarea,
} from '../../../components/common';
import { useToast } from '../../../context/ToastContext';
import { formatDateTime, formatPrice, getImageUrl } from '../../../utils/formatters';

function SubmissionsReviewPage() {
  const toast = useToast();
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedData, setSelectedData] = useState(null);
  const [reviewComment, setReviewComment] = useState('');
  const [batchStatus, setBatchStatus] = useState('approved');

  // Proper modal for approving / rejecting individual earring design
  const [productReviewTarget, setProductReviewTarget] = useState(null);
  const [productReviewFeedback, setProductReviewFeedback] = useState('');
  const [savingProductReview, setSavingProductReview] = useState(false);

  const [shortlistTarget, setShortlistTarget] = useState(null);
  const [shortlistForm, setShortlistForm] = useState({
    plannedQuantity: 50,
    targetCost: 0,
    notes: '',
  });

  useEffect(() => {
    loadSubmissions();
  }, []);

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

  async function openSubmission(id) {
    try {
      const res = await submissionService.getSubmissionById(id);
      setSelectedData(res.data);
      setReviewComment(res.data.submission.reviewComment || '');
    } catch (err) {
      toast.error('Failed to load submission details');
    }
  }

  async function handleBatchReview() {
    if (!selectedData) return;
    try {
      await submissionService.reviewSubmission(selectedData.submission._id, {
        status: batchStatus,
        comment: reviewComment,
      });
      toast.success('Batch decision saved');
      await openSubmission(selectedData.submission._id);
      loadSubmissions();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update review');
    }
  }

  function openProductReviewModal(product, reviewStatus) {
    setProductReviewTarget({ product, reviewStatus });
    setProductReviewFeedback(product.adminFeedback || '');
  }

  async function handleConfirmProductReview(e) {
    e.preventDefault();
    if (!productReviewTarget) return;

    setSavingProductReview(true);
    try {
      await productService.reviewProduct(productReviewTarget.product._id, {
        reviewStatus: productReviewTarget.reviewStatus,
        adminFeedback: productReviewFeedback,
      });
      toast.success(`Design marked as ${productReviewTarget.reviewStatus}`);
      setProductReviewTarget(null);
      await openSubmission(selectedData.submission._id);
      loadSubmissions();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to review product');
    } finally {
      setSavingProductReview(false);
    }
  }

  async function handleAddShortlist(e) {
    e.preventDefault();
    try {
      await shortlistService.addToShortlist({
        productId: shortlistTarget._id,
        plannedQuantity: shortlistForm.plannedQuantity,
        targetCost: shortlistForm.targetCost,
        notes: shortlistForm.notes,
      });
      toast.success('Added to shortlist');
      setShortlistTarget(null);
      await openSubmission(selectedData.submission._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add to shortlist');
    }
  }

  const columns = [
    { header: 'Assignment', render: (row) => row.assignment?.title || '-' },
    { header: 'Researcher', render: (row) => row.member?.name || '-' },
    { header: 'Designs', render: (row) => `${row.productCount} (${row.approvedCount} approved)` },
    { header: 'Status', render: (row) => <Badge status={row.status} /> },
    { header: 'Submitted', render: (row) => formatDateTime(row.submittedAt) },
    {
      header: 'Action',
      render: (row) => (
        <Button size="sm" onClick={() => openSubmission(row._id)}>
          Review
        </Button>
      ),
    },
  ];

  if (loading) return <Loader text="Loading submissions..." />;

  return (
    <div>
      <PageHeader
        title="All Research Submissions"
        subtitle="Review each team member's submission batch and approve individual earring designs"
      />

      <Card>
        <Table columns={columns} data={submissions} emptyMessage="No research submissions yet." />
      </Card>

      <Modal
        isOpen={Boolean(selectedData)}
        onClose={() => setSelectedData(null)}
        title={`Review: ${selectedData?.submission?.assignment?.title || ''}`}
        maxWidth="max-w-4xl"
      >
        {selectedData && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Member: {selectedData.submission.member?.name}
                </p>
                <p className="text-xs text-slate-500">
                  Member Notes: {selectedData.submission.notes || 'None'}
                </p>
              </div>
              <Badge status={selectedData.submission.status} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {selectedData.products.map((product) => (
                <div
                  key={product._id}
                  className="border border-slate-200 rounded-xl p-4 bg-white space-y-3"
                >
                  <div className="flex gap-3">
                    {product.images?.[0] && (
                      <ImagePreview
                        src={getImageUrl(product.images[0].url)}
                        alt={product.name}
                        className="w-24 h-24 object-cover rounded-lg border border-slate-200 shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-semibold text-sm text-slate-900 truncate">
                          {product.name}
                        </h4>
                        <Badge status={product.reviewStatus} />
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Per Piece: {formatPrice(product.estimatedPrice, product.currency)} • Qty:{' '}
                        {product.suggestedQuantity}
                      </p>
                      <p className="text-xs font-semibold text-emerald-700 mt-0.5">
                        Total:{' '}
                        {formatPrice(
                          product.totalEstimatedPrice ||
                            product.estimatedPrice * product.suggestedQuantity,
                          product.currency
                        )}
                      </p>
                      <p className="text-xs text-slate-500">
                        Trend: {product.trendContext.replace('_', ' ')}
                      </p>
                      {product.sourceName && (
                        <p className="text-xs text-slate-500 truncate">Source: {product.sourceName}</p>
                      )}
                    </div>
                  </div>

                  {product.researchNotes && (
                    <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded">
                      {product.researchNotes}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="success"
                      onClick={() => openProductReviewModal(product, 'approved')}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => openProductReviewModal(product, 'rejected')}
                    >
                      Reject
                    </Button>
                    {product.reviewStatus === 'approved' && (
                      <Button
                        size="sm"
                        variant="warning"
                        onClick={() => {
                          setShortlistTarget(product);
                          setShortlistForm({
                            plannedQuantity: product.suggestedQuantity || 50,
                            targetCost: product.estimatedPrice || 0,
                            notes: '',
                          });
                        }}
                      >
                        Add to Shortlist
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-200 pt-4 space-y-3">
              <h4 className="text-sm font-semibold text-slate-900">Overall Batch Decision</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Select
                  label="Batch Status"
                  value={batchStatus}
                  onChange={(e) => setBatchStatus(e.target.value)}
                  options={[
                    { value: 'under_review', label: 'Under Review' },
                    { value: 'approved', label: 'Approved' },
                    { value: 'revision_requested', label: 'Revision Requested' },
                    { value: 'rejected', label: 'Rejected' },
                  ]}
                />
                <div className="sm:col-span-2">
                  <Textarea
                    label="Admin Review Comment"
                    rows={2}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Add feedback for the team member..."
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button onClick={handleBatchReview}>Save Batch Decision</Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(shortlistTarget)}
        onClose={() => setShortlistTarget(null)}
        title={`Shortlist: ${shortlistTarget?.name || ''}`}
      >
        <form onSubmit={handleAddShortlist} className="space-y-4">
          <Input
            label="Planned Purchase Quantity"
            type="number"
            min="1"
            value={shortlistForm.plannedQuantity}
            onChange={(e) => setShortlistForm({ ...shortlistForm, plannedQuantity: e.target.value })}
            required
          />
          <Input
            label="Target Cost (per unit)"
            type="number"
            min="0"
            value={shortlistForm.targetCost}
            onChange={(e) => setShortlistForm({ ...shortlistForm, targetCost: e.target.value })}
            required
          />
          <Textarea
            label="Purchase Notes"
            value={shortlistForm.notes}
            onChange={(e) => setShortlistForm({ ...shortlistForm, notes: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShortlistTarget(null)}>
              Cancel
            </Button>
            <Button type="submit">Confirm Shortlist</Button>
          </div>
        </form>
      </Modal>

      {/* Individual Design Approve / Reject Feedback Modal */}
      <Modal
        isOpen={Boolean(productReviewTarget)}
        onClose={() => setProductReviewTarget(null)}
        title={
          productReviewTarget?.reviewStatus === 'approved'
            ? `Approve Design: ${productReviewTarget?.product?.name || ''}`
            : `Reject Design: ${productReviewTarget?.product?.name || ''}`
        }
        maxWidth="max-w-md"
      >
        {productReviewTarget && (
          <form onSubmit={handleConfirmProductReview} className="space-y-4">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
              {productReviewTarget.product.images?.[0] && (
                <ImagePreview
                  src={getImageUrl(productReviewTarget.product.images[0].url)}
                  alt={productReviewTarget.product.name}
                  className="w-16 h-16 object-cover rounded-lg border shrink-0"
                />
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {productReviewTarget.product.name}
                </p>
                <p className="text-xs text-slate-600">
                  {formatPrice(
                    productReviewTarget.product.estimatedPrice,
                    productReviewTarget.product.currency
                  )}{' '}
                  / pc × {productReviewTarget.product.suggestedQuantity} pcs
                </p>
              </div>
            </div>

            <Textarea
              label="Feedback for Team Member (Optional)"
              rows={3}
              placeholder={
                productReviewTarget.reviewStatus === 'rejected'
                  ? 'Explain what needs to be changed...'
                  : 'Optional approval note...'
              }
              value={productReviewFeedback}
              onChange={(e) => setProductReviewFeedback(e.target.value)}
            />

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setProductReviewTarget(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant={productReviewTarget.reviewStatus === 'approved' ? 'success' : 'danger'}
                loading={savingProductReview}
              >
                {productReviewTarget.reviewStatus === 'approved'
                  ? 'Confirm Approve'
                  : 'Confirm Reject'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

export default SubmissionsReviewPage;

