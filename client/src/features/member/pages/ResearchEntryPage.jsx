import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp, Pencil, Trash2, Upload, X } from 'lucide-react';
import { assignmentService } from '../../../services/assignmentService';
import { categoryService } from '../../../services/categoryService';
import { submissionService } from '../../../services/submissionService';
import { productService } from '../../../services/productService';
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  ImagePreview,
  Input,
  Loader,
  Modal,
  PageHeader,
  Select,
  Textarea,
} from '../../../components/common';
import { useToast } from '../../../context/ToastContext';
import { TREND_OPTIONS } from '../../../utils/constants';
import { formatPrice, getImageUrl } from '../../../utils/formatters';

function getDefaultNameFromFile(fileName) {
  return fileName
    .replace(/\.[^/.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
}

function ResearchEntryPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [assignments, setAssignments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(
    searchParams.get('assignmentId') || ''
  );

  const [submission, setSubmission] = useState(null);
  const [products, setProducts] = useState([]);
  const [batchNotes, setBatchNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingAll, setSavingAll] = useState(false);
  const [submittingBatch, setSubmittingBatch] = useState(false);

  // Each selected earring image becomes its own card item
  const [selectedCards, setSelectedCards] = useState([]);

  // Edit saved draft design modal state
  const [editingProduct, setEditingProduct] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    category: '',
    trendContext: 'trending_now',
    estimatedPrice: '',
    suggestedQuantity: '',
    currency: 'INR',
    trendBasis: '',
    quantityReason: '',
    sourceName: '',
    sourceUrl: '',
    targetAudience: '',
    researchNotes: '',
  });
  const [editFile, setEditFile] = useState(null);
  const [editPreviewUrl, setEditPreviewUrl] = useState('');
  const [updatingProduct, setUpdatingProduct] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(false);

  useEffect(() => {
    async function init() {
      try {
        const [assignRes, catRes] = await Promise.all([
          assignmentService.getAssignments(),
          categoryService.getCategories(true),
        ]);
        const list = assignRes.data.assignments || [];
        setAssignments(list);
        setCategories(catRes.data.categories || []);

        if (!selectedAssignmentId && list.length > 0) {
          setSelectedAssignmentId(list[0]._id);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  useEffect(() => {
    if (!selectedAssignmentId) return;
    loadSubmissionDraft(selectedAssignmentId);
  }, [selectedAssignmentId]);

  async function loadSubmissionDraft(assignmentId) {
    try {
      const res = await submissionService.getOrCreateDraft(assignmentId);
      setSubmission(res.data.submission);
      setProducts(res.data.products || []);
      setBatchNotes(res.data.submission.notes || '');
    } catch (err) {
      console.error(err);
    }
  }

  function handleImagesSelect(e) {
    const pickedFiles = Array.from(e.target.files || []);
    if (pickedFiles.length === 0) return;

    const currentTask = assignments.find((a) => a._id === selectedAssignmentId);
    const defaultCategoryId = currentTask?.category?._id || categories[0]?._id || '';

    const newCards = pickedFiles.map((file, index) => ({
      tempId: `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      name: getDefaultNameFromFile(file.name),
      category: defaultCategoryId,
      trendContext: 'trending_now',
      estimatedPrice: '',
      suggestedQuantity: '',
      currency: 'INR',
      trendBasis: '',
      quantityReason: '',
      sourceName: '',
      sourceUrl: '',
      targetAudience: '',
      researchNotes: '',
      showMore: false,
    }));

    setSelectedCards((prev) => [...prev, ...newCards]);
    e.target.value = '';
  }

  function updateCardField(tempId, field, value) {
    setSelectedCards((prev) =>
      prev.map((card) => (card.tempId === tempId ? { ...card, [field]: value } : card))
    );
  }

  function removeSelectedCard(tempId) {
    setSelectedCards((prev) => {
      const target = prev.find((c) => c.tempId === tempId);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((c) => c.tempId !== tempId);
    });
  }

  async function saveSingleCard(card) {
    if (!submission) return false;

    if (!card.name.trim() || !card.category || !card.estimatedPrice || !card.suggestedQuantity) {
      toast.error(
        `Please fill Name, Category, Per Piece Price, and Quantity for "${
          card.name || 'selected earring'
        }".`
      );
      return false;
    }

    const formData = new FormData();
    formData.append('submissionId', submission._id);
    formData.append('name', card.name.trim());
    formData.append('category', card.category);
    formData.append('trendContext', card.trendContext);
    formData.append('estimatedPrice', card.estimatedPrice);
    formData.append('currency', card.currency);
    formData.append('suggestedQuantity', card.suggestedQuantity);
    formData.append('trendBasis', card.trendBasis);
    formData.append('quantityReason', card.quantityReason);
    formData.append('sourceName', card.sourceName);
    formData.append('sourceUrl', card.sourceUrl);
    formData.append('targetAudience', card.targetAudience);
    formData.append('researchNotes', card.researchNotes);
    formData.append('images', card.file);

    await productService.addProduct(formData);
    return true;
  }

  async function handleSaveOneCard(card) {
    setSavingAll(true);
    try {
      const ok = await saveSingleCard(card);
      if (ok) {
        removeSelectedCard(card.tempId);
        toast.success('Design saved to draft');
        await loadSubmissionDraft(selectedAssignmentId);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save design');
    } finally {
      setSavingAll(false);
    }
  }

  async function handleSaveAllCards() {
    if (selectedCards.length === 0) return;

    for (const card of selectedCards) {
      if (!card.name.trim() || !card.category || !card.estimatedPrice || !card.suggestedQuantity) {
        toast.error(
          `Please enter Name, Category, Expected Per Price, and Quantity for "${
            card.name || 'one of the earring cards'
          }".`
        );
        return;
      }
    }

    setSavingAll(true);
    try {
      for (const card of selectedCards) {
        await saveSingleCard(card);
        if (card.previewUrl) URL.revokeObjectURL(card.previewUrl);
      }
      setSelectedCards([]);
      toast.success('All selected designs saved to draft');
      await loadSubmissionDraft(selectedAssignmentId);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed while saving designs');
    } finally {
      setSavingAll(false);
    }
  }

  function openEditModal(product) {
    setEditingProduct(product);
    setEditForm({
      name: product.name || '',
      category: product.category?._id || product.category || '',
      trendContext: product.trendContext || 'trending_now',
      estimatedPrice: product.estimatedPrice ?? '',
      suggestedQuantity: product.suggestedQuantity ?? '',
      currency: product.currency || 'INR',
      trendBasis: product.trendBasis || '',
      quantityReason: product.quantityReason || '',
      sourceName: product.sourceName || '',
      sourceUrl: product.sourceUrl || '',
      targetAudience: product.targetAudience || '',
      researchNotes: product.researchNotes || '',
    });
    setEditFile(null);
    setEditPreviewUrl(product.images?.[0] ? getImageUrl(product.images[0].url) : '');
  }

  function handleEditImageChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setEditFile(file);
    setEditPreviewUrl(URL.createObjectURL(file));
  }

  async function handleUpdateProduct(e) {
    e.preventDefault();
    if (!editingProduct) return;

    setUpdatingProduct(true);
    try {
      const formData = new FormData();
      Object.entries(editForm).forEach(([key, val]) => {
        formData.append(key, val);
      });
      if (editFile) {
        formData.append('images', editFile);
      }

      await productService.updateProduct(editingProduct._id, formData);
      toast.success('Design updated');
      setEditingProduct(null);
      await loadSubmissionDraft(selectedAssignmentId);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update design');
    } finally {
      setUpdatingProduct(false);
    }
  }

  async function handleConfirmDeleteProduct() {
    if (!deleteTargetId) return;
    setDeletingProduct(true);
    try {
      await productService.deleteProduct(deleteTargetId);
      toast.success('Design deleted');
      setDeleteTargetId(null);
      await loadSubmissionDraft(selectedAssignmentId);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete design');
    } finally {
      setDeletingProduct(false);
    }
  }

  async function handleSubmitBatch() {
    if (!submission) return;
    setSubmittingBatch(true);
    try {
      await submissionService.submitResearch(submission._id, batchNotes);
      toast.success('Research batch submitted to admin for review!');
      navigate('/member/submissions');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    } finally {
      setSubmittingBatch(false);
    }
  }

  if (loading) return <Loader text="Loading research workspace..." />;

  const hasRejectedProducts = products.some((p) => p.reviewStatus === 'rejected');
  const isResubmitting =
    submission &&
    (['revision_requested', 'rejected'].includes(submission.status) || hasRejectedProducts);

  const isEditable =
    submission &&
    (['draft', 'revision_requested', 'rejected'].includes(submission.status) ||
      hasRejectedProducts);

  const selectedTotalQty = selectedCards.reduce(
    (sum, card) => sum + (Number(card.suggestedQuantity) || 0),
    0
  );
  const selectedTotalAmount = selectedCards.reduce(
    (sum, card) =>
      sum + (Number(card.estimatedPrice) || 0) * (Number(card.suggestedQuantity) || 0),
    0
  );

  const draftTotalQty = products.reduce((sum, p) => sum + (Number(p.suggestedQuantity) || 0), 0);
  const draftTotalAmount = products.reduce(
    (sum, p) => sum + (Number(p.estimatedPrice) || 0) * (Number(p.suggestedQuantity) || 0),
    0
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Submit Research"
        subtitle="Select earring images, enter per-piece price and quantity on each card, and submit your batch"
      />

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <Select
            label="Select Assignment"
            placeholder="Choose an assignment"
            options={assignments.map((a) => ({
              value: a._id,
              label: `${a.title} (Target: ${a.expectedDesigns})`,
            }))}
            value={selectedAssignmentId}
            onChange={(e) => setSelectedAssignmentId(e.target.value)}
          />
          {submission && (
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
              <span className="text-sm text-slate-600">
                Saved in Draft: <strong>{products.length}</strong> designs
              </span>
              <Badge status={submission.status} />
            </div>
          )}
        </div>

        {submission && ['rejected', 'revision_requested'].includes(submission.status) && (
          <div className="mt-4 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
            <strong>
              Admin {submission.status === 'rejected' ? 'Rejected' : 'Requested Revision'}:
            </strong>{' '}
            {submission.reviewComment || 'Please update your designs below and resubmit for approval.'}
          </div>
        )}
      </Card>

      {submission && isEditable ? (
        <>
          {/* Step 1: Select Earring Images -> Creates 1 Card per Earring */}
          <Card
            title="1. Select Earring Images"
            subtitle="Har selected image ka ek alag card banega jisme aap expected price aur quantity set kar sakte hain"
          >
            <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-300 rounded-xl p-6 cursor-pointer hover:bg-slate-50 transition">
              <Upload className="w-6 h-6 text-slate-500" />
              <span className="text-sm font-medium text-slate-700">
                Click to select earring images (1 ya multiple images choose karein)
              </span>
              <span className="text-xs text-slate-400">JPG, PNG or WEBP (Max 5MB each)</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleImagesSelect}
              />
            </label>

            {selectedCards.length > 0 && (
              <div className="mt-6 space-y-4">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {selectedCards.map((card, idx) => {
                    const unitPrice = Number(card.estimatedPrice) || 0;
                    const qty = Number(card.suggestedQuantity) || 0;
                    const rowTotal = unitPrice * qty;

                    return (
                      <div
                        key={card.tempId}
                        className="border border-slate-200 rounded-xl p-4 bg-slate-50/60 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <ImagePreview
                              src={card.previewUrl}
                              alt={card.name || `Earring ${idx + 1}`}
                              className="w-20 h-20 object-cover rounded-lg border border-slate-200 bg-white shrink-0"
                            />
                            <div>
                              <span className="text-xs font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                                Earring #{idx + 1}
                              </span>
                              <p className="text-xs text-slate-500 mt-1 truncate max-w-[180px]">
                                {card.file.name}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeSelectedCard(card.tempId)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                            title="Remove card"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </div>

                        <Input
                          label="Product / Design Name"
                          placeholder="e.g. Gold Plated Jhumka"
                          value={card.name}
                          onChange={(e) => updateCardField(card.tempId, 'name', e.target.value)}
                          required
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <Select
                            label="Category"
                            placeholder="Select category"
                            options={categories.map((c) => ({ value: c._id, label: c.name }))}
                            value={card.category}
                            onChange={(e) =>
                              updateCardField(card.tempId, 'category', e.target.value)
                            }
                            required
                          />
                          <Select
                            label="Trend Context"
                            options={TREND_OPTIONS}
                            value={card.trendContext}
                            onChange={(e) =>
                              updateCardField(card.tempId, 'trendContext', e.target.value)
                            }
                            required
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <Input
                            label="Expected Price (Per Piece ₹)"
                            type="number"
                            min="0"
                            placeholder="e.g. 10"
                            value={card.estimatedPrice}
                            onChange={(e) =>
                              updateCardField(card.tempId, 'estimatedPrice', e.target.value)
                            }
                            required
                          />
                          <Input
                            label="Suggested Quantity (Pieces)"
                            type="number"
                            min="1"
                            placeholder="e.g. 2"
                            value={card.suggestedQuantity}
                            onChange={(e) =>
                              updateCardField(card.tempId, 'suggestedQuantity', e.target.value)
                            }
                            required
                          />
                        </div>

                        {/* Live Per-Card Price Calculation */}
                        <div className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm">
                          <span className="text-emerald-900">
                            ₹{unitPrice} per piece × {qty} pcs
                          </span>
                          <span className="font-bold text-emerald-700">
                            Total: {formatPrice(rowTotal, card.currency)}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => updateCardField(card.tempId, 'showMore', !card.showMore)}
                          className="flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          {card.showMore ? (
                            <>
                              <ChevronUp className="w-4 h-4" />
                              <span>Hide optional details</span>
                            </>
                          ) : (
                            <>
                              <ChevronDown className="w-4 h-4" />
                              <span>Add source, trend basis &amp; notes (optional)</span>
                            </>
                          )}
                        </button>

                        {card.showMore && (
                          <div className="space-y-3 pt-2 border-t border-slate-200">
                            <Input
                              label="Trend Basis"
                              placeholder="Why is it trending?"
                              value={card.trendBasis}
                              onChange={(e) =>
                                updateCardField(card.tempId, 'trendBasis', e.target.value)
                              }
                            />
                            <Input
                              label="Quantity Reason"
                              placeholder="Why this quantity?"
                              value={card.quantityReason}
                              onChange={(e) =>
                                updateCardField(card.tempId, 'quantityReason', e.target.value)
                              }
                            />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <Input
                                label="Source Name"
                                placeholder="Meesho / Instagram / Market"
                                value={card.sourceName}
                                onChange={(e) =>
                                  updateCardField(card.tempId, 'sourceName', e.target.value)
                                }
                              />
                              <Input
                                label="Source URL"
                                placeholder="https://..."
                                value={card.sourceUrl}
                                onChange={(e) =>
                                  updateCardField(card.tempId, 'sourceUrl', e.target.value)
                                }
                              />
                            </div>
                            <Input
                              label="Target Audience"
                              placeholder="e.g. College students"
                              value={card.targetAudience}
                              onChange={(e) =>
                                updateCardField(card.tempId, 'targetAudience', e.target.value)
                              }
                            />
                            <Textarea
                              label="Research Notes"
                              rows={2}
                              placeholder="Quality or seller notes..."
                              value={card.researchNotes}
                              onChange={(e) =>
                                updateCardField(card.tempId, 'researchNotes', e.target.value)
                              }
                            />
                          </div>
                        )}

                        <div className="flex justify-end pt-1">
                          <Button
                            size="sm"
                            variant="outline"
                            loading={savingAll}
                            onClick={() => handleSaveOneCard(card)}
                          >
                            Save Only This Card
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Grand Summary Bar for Selected Cards */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-900 text-white">
                  <div className="flex flex-wrap gap-6 text-sm">
                    <span>
                      Selected Cards: <strong>{selectedCards.length}</strong>
                    </span>
                    <span>
                      Total Quantity: <strong>{selectedTotalQty} pcs</strong>
                    </span>
                    <span>
                      Grand Estimated Total:{' '}
                      <strong className="text-amber-400">
                        {formatPrice(selectedTotalAmount, 'INR')}
                      </strong>
                    </span>
                  </div>
                  <Button variant="warning" loading={savingAll} onClick={handleSaveAllCards}>
                    Save All {selectedCards.length} Cards to Draft
                  </Button>
                </div>
              </div>
            )}
          </Card>

          {/* Step 2: Saved Draft Designs & Final Submit */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <Card
                title={`2. Saved Draft Designs (${products.length})`}
                subtitle={`Total Qty: ${draftTotalQty} pcs • Total Cost: ${formatPrice(
                  draftTotalAmount,
                  'INR'
                )}`}
              >
                {products.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4">
                    No designs saved in draft yet. Select earring images above and save them.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {products.map((p) => {
                      const total =
                        p.totalEstimatedPrice ||
                        (Number(p.estimatedPrice) || 0) * (Number(p.suggestedQuantity) || 0);
                      return (
                        <div
                          key={p._id}
                          className="flex items-start justify-between gap-3 p-3 border border-slate-200 rounded-xl bg-white"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            {p.images?.[0] && (
                              <ImagePreview
                                src={getImageUrl(p.images[0].url)}
                                alt={p.name}
                                className="w-16 h-16 object-cover rounded-lg border shrink-0"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold text-sm text-slate-900 truncate">
                                {p.name}
                              </p>
                              <p className="text-xs text-slate-600 mt-0.5">
                                {formatPrice(p.estimatedPrice, p.currency)} / pc ×{' '}
                                {p.suggestedQuantity} pcs
                              </p>
                              <p className="text-xs font-bold text-emerald-700 mt-0.5">
                                Total: {formatPrice(total, p.currency)}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <Badge status={p.reviewStatus} />
                              </div>
                              {p.adminFeedback && (
                                <p className="text-[11px] text-rose-600 mt-1">
                                  Feedback: {p.adminFeedback}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEditModal(p)}
                              title="Edit design"
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => setDeleteTargetId(p._id)}
                              title="Delete design"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>

            <Card title="3. Submit Batch for Review">
              <div className="space-y-4">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1 text-slate-700">
                  <p>
                    Total Designs: <strong>{products.length}</strong>
                  </p>
                  <p>
                    Total Pieces: <strong>{draftTotalQty} pcs</strong>
                  </p>
                  <p>
                    Estimated Batch Total:{' '}
                    <strong className="text-emerald-700">
                      {formatPrice(draftTotalAmount, 'INR')}
                    </strong>
                  </p>
                </div>

                <Textarea
                  label="Batch Summary Notes"
                  placeholder="Optional overall notes for the admin..."
                  value={batchNotes}
                  onChange={(e) => setBatchNotes(e.target.value)}
                />
                <Button
                  variant="success"
                  className="w-full"
                  loading={submittingBatch}
                  disabled={products.length === 0}
                  onClick={handleSubmitBatch}
                >
                  {isResubmitting
                    ? `Resubmit Research Batch (${products.length} Designs)`
                    : `Submit Research Batch (${products.length} Designs)`}
                </Button>
              </div>
            </Card>
          </div>
        </>
      ) : (
        submission && (
          <Card>
            <p className="text-sm text-slate-600">
              This submission is currently <strong>{submission.status.replace('_', ' ')}</strong>{' '}
              and cannot be edited unless the admin requests a revision.
            </p>
          </Card>
        )
      )}

      {/* Edit Saved Draft Design Modal */}
      <Modal
        isOpen={Boolean(editingProduct)}
        onClose={() => setEditingProduct(null)}
        title={`Edit Design: ${editingProduct?.name || ''}`}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleUpdateProduct} className="space-y-4">
          <div className="flex items-center gap-4">
            {editPreviewUrl && (
              <ImagePreview
                src={editPreviewUrl}
                alt={editForm.name}
                className="w-20 h-20 object-cover rounded-lg border border-slate-200 shrink-0"
              />
            )}
            <label className="flex-1 flex items-center justify-center gap-2 border border-dashed border-slate-300 rounded-lg p-3 cursor-pointer hover:bg-slate-50 text-sm text-slate-600">
              <Upload className="w-4 h-4" />
              <span>{editFile ? editFile.name : 'Replace image (optional)'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleEditImageChange}
              />
            </label>
          </div>

          <Input
            label="Product / Design Name"
            value={editForm.name}
            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Category"
              options={categories.map((c) => ({ value: c._id, label: c.name }))}
              value={editForm.category}
              onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
              required
            />
            <Select
              label="Trend Context"
              options={TREND_OPTIONS}
              value={editForm.trendContext}
              onChange={(e) => setEditForm({ ...editForm, trendContext: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Expected Price (Per Piece ₹)"
              type="number"
              min="0"
              value={editForm.estimatedPrice}
              onChange={(e) => setEditForm({ ...editForm, estimatedPrice: e.target.value })}
              required
            />
            <Input
              label="Suggested Quantity (Pieces)"
              type="number"
              min="1"
              value={editForm.suggestedQuantity}
              onChange={(e) => setEditForm({ ...editForm, suggestedQuantity: e.target.value })}
              required
            />
          </div>

          <div className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm">
            <span className="text-emerald-900">
              ₹{Number(editForm.estimatedPrice) || 0} per piece ×{' '}
              {Number(editForm.suggestedQuantity) || 0} pcs
            </span>
            <span className="font-bold text-emerald-700">
              Total:{' '}
              {formatPrice(
                (Number(editForm.estimatedPrice) || 0) *
                  (Number(editForm.suggestedQuantity) || 0),
                editForm.currency
              )}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Source Name"
              value={editForm.sourceName}
              onChange={(e) => setEditForm({ ...editForm, sourceName: e.target.value })}
            />
            <Input
              label="Source URL"
              value={editForm.sourceUrl}
              onChange={(e) => setEditForm({ ...editForm, sourceUrl: e.target.value })}
            />
          </div>

          <Input
            label="Trend Basis"
            value={editForm.trendBasis}
            onChange={(e) => setEditForm({ ...editForm, trendBasis: e.target.value })}
          />

          <Textarea
            label="Research Notes"
            rows={2}
            value={editForm.researchNotes}
            onChange={(e) => setEditForm({ ...editForm, researchNotes: e.target.value })}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditingProduct(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={updatingProduct}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={handleConfirmDeleteProduct}
        title="Delete Earring Design"
        message="Are you sure you want to delete this earring design from your draft?"
        confirmText="Delete"
        loading={deletingProduct}
      />
    </div>
  );
}

export default ResearchEntryPage;
