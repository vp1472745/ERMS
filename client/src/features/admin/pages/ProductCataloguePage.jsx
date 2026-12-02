import { useEffect, useState } from 'react';
import { productService } from '../../../services/productService';
import { categoryService } from '../../../services/categoryService';
import { shortlistService } from '../../../services/shortlistService';
import { useToast } from '../../../context/ToastContext';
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
  Textarea,
} from '../../../components/common';
import { PRODUCT_REVIEW_STATUSES, TREND_OPTIONS } from '../../../utils/constants';
import { formatPrice, getImageUrl } from '../../../utils/formatters';

function ProductCataloguePage() {
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    category: '',
    trendContext: '',
    reviewStatus: '',
  });

  const [shortlistProduct, setShortlistProduct] = useState(null);
  const [shortlistForm, setShortlistForm] = useState({
    plannedQuantity: 50,
    targetCost: 0,
    notes: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData(customFilters = filters) {
    setLoading(true);
    try {
      const cleanParams = {};
      Object.entries(customFilters).forEach(([k, v]) => {
        if (v) cleanParams[k] = v;
      });

      const [prodRes, catRes] = await Promise.all([
        productService.getProducts(cleanParams),
        categoryService.getCategories(),
      ]);
      setProducts(prodRes.data.products || []);
      setCategories(catRes.data.categories || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function handleFilterSubmit(e) {
    e.preventDefault();
    loadData(filters);
  }

  async function handleQuickReview(id, reviewStatus) {
    try {
      await productService.reviewProduct(id, { reviewStatus });
      toast.success(`Design marked as ${reviewStatus}`);
      loadData(filters);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  }

  async function handleShortlistSubmit(e) {
    e.preventDefault();
    try {
      await shortlistService.addToShortlist({
        productId: shortlistProduct._id,
        ...shortlistForm,
      });
      toast.success('Added to shortlist');
      setShortlistProduct(null);
      loadData(filters);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to shortlist');
    }
  }

  return (
    <div>
      <PageHeader
        title="Product Catalogue"
        subtitle="Search and filter all submitted earring designs across the team"
      />

      <Card className="mb-6">
        <form onSubmit={handleFilterSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <Input
            placeholder="Search design name..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
          <Select
            placeholder="All Categories"
            options={categories.map((c) => ({ value: c._id, label: c.name }))}
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          />
          <Select
            placeholder="All Trends"
            options={TREND_OPTIONS}
            value={filters.trendContext}
            onChange={(e) => setFilters({ ...filters, trendContext: e.target.value })}
          />
          <Select
            placeholder="All Review Statuses"
            options={PRODUCT_REVIEW_STATUSES}
            value={filters.reviewStatus}
            onChange={(e) => setFilters({ ...filters, reviewStatus: e.target.value })}
          />
          <Button type="submit">Apply Filters</Button>
        </form>
      </Card>

      {loading ? (
        <Loader text="Loading catalogue..." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((p) => (
            <Card key={p._id}>
              {p.images?.[0] && (
                <ImagePreview
                  src={getImageUrl(p.images[0].url)}
                  alt={p.name}
                  className="w-full h-48 object-cover rounded-lg border border-slate-200 mb-3"
                />
              )}
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-slate-900">{p.name}</h3>
                <Badge status={p.reviewStatus} />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {p.category?.name} • By {p.member?.name}
              </p>
              <p className="text-sm font-medium text-slate-800 mt-2">
                {formatPrice(p.estimatedPrice, p.currency)} / pc × {p.suggestedQuantity} pcs
              </p>
              <p className="text-xs font-semibold text-emerald-700 mt-0.5">
                Total:{' '}
                {formatPrice(
                  p.totalEstimatedPrice || p.estimatedPrice * p.suggestedQuantity,
                  p.currency
                )}
              </p>
              <p className="text-xs text-slate-500 mt-1 capitalize">
                Trend: {p.trendContext.replace('_', ' ')}
              </p>

              <div className="flex flex-wrap gap-2 mt-4">
                {p.reviewStatus !== 'approved' && p.reviewStatus !== 'shortlisted' && (
                  <Button
                    size="sm"
                    variant="success"
                    onClick={() => handleQuickReview(p._id, 'approved')}
                  >
                    Approve
                  </Button>
                )}
                {p.reviewStatus === 'approved' && (
                  <Button
                    size="sm"
                    variant="warning"
                    onClick={() => {
                      setShortlistProduct(p);
                      setShortlistForm({
                        plannedQuantity: p.suggestedQuantity || 50,
                        targetCost: p.estimatedPrice || 0,
                        notes: '',
                      });
                    }}
                  >
                    Shortlist
                  </Button>
                )}
                {p.reviewStatus !== 'rejected' && p.reviewStatus !== 'shortlisted' && (
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => handleQuickReview(p._id, 'rejected')}
                  >
                    Reject
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(shortlistProduct)}
        onClose={() => setShortlistProduct(null)}
        title={`Add to Shortlist: ${shortlistProduct?.name || ''}`}
      >
        <form onSubmit={handleShortlistSubmit} className="space-y-4">
          <Input
            label="Planned Quantity"
            type="number"
            min="1"
            value={shortlistForm.plannedQuantity}
            onChange={(e) => setShortlistForm({ ...shortlistForm, plannedQuantity: e.target.value })}
            required
          />
          <Input
            label="Target Cost"
            type="number"
            min="0"
            value={shortlistForm.targetCost}
            onChange={(e) => setShortlistForm({ ...shortlistForm, targetCost: e.target.value })}
            required
          />
          <Textarea
            label="Notes"
            value={shortlistForm.notes}
            onChange={(e) => setShortlistForm({ ...shortlistForm, notes: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShortlistProduct(null)}>
              Cancel
            </Button>
            <Button type="submit">Add to Shortlist</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default ProductCataloguePage;

