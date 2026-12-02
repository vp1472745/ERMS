import { useEffect, useState } from 'react';
import { shortlistService } from '../../../services/shortlistService';
import { useToast } from '../../../context/ToastContext';
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  ImagePreview,
  Loader,
  PageHeader,
  Table,
} from '../../../components/common';
import { formatPrice, getImageUrl } from '../../../utils/formatters';

function ShortlistPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removeTargetId, setRemoveTargetId] = useState(null);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    loadShortlist();
  }, []);

  async function loadShortlist() {
    try {
      const res = await shortlistService.getShortlist();
      setItems(res.data.items || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusUpdate(id, status) {
    try {
      await shortlistService.updateItem(id, { status });
      toast.success('Shortlist status updated');
      loadShortlist();
    } catch (err) {
      toast.error('Failed to update status');
    }
  }

  async function handleConfirmRemove() {
    if (!removeTargetId) return;
    setRemoving(true);
    try {
      await shortlistService.removeItem(removeTargetId);
      toast.success('Removed from shortlist');
      setRemoveTargetId(null);
      loadShortlist();
    } catch (err) {
      toast.error('Failed to remove item');
    } finally {
      setRemoving(false);
    }
  }

  const columns = [
    {
      header: 'Design',
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.product?.images?.[0] && (
            <ImagePreview
              src={getImageUrl(row.product.images[0].url)}
              alt={row.product.name}
              className="w-12 h-12 object-cover rounded-lg border"
            />
          )}
          <div>
            <p className="font-medium text-slate-900">{row.product?.name}</p>
            <p className="text-xs text-slate-500">{row.product?.category?.name}</p>
          </div>
        </div>
      ),
    },
    { header: 'Researcher', render: (row) => row.product?.member?.name || '-' },
    { header: 'Planned Qty', key: 'plannedQuantity' },
    { header: 'Target Cost', render: (row) => formatPrice(row.targetCost, row.currency) },
    { header: 'Notes', render: (row) => row.notes || '-' },
    { header: 'Status', render: (row) => <Badge status={row.status} /> },
    {
      header: 'Actions',
      render: (row) => (
        <div className="flex gap-2">
          {row.status !== 'ready_for_purchase' && (
            <Button
              size="sm"
              variant="success"
              onClick={() => handleStatusUpdate(row._id, 'ready_for_purchase')}
            >
              Ready to Buy
            </Button>
          )}
          <Button size="sm" variant="danger" onClick={() => setRemoveTargetId(row._id)}>
            Remove
          </Button>
        </div>
      ),
    },
  ];

  if (loading) return <Loader text="Loading shortlist..." />;

  return (
    <div>
      <PageHeader
        title="Product Shortlist"
        subtitle="Approved earring designs shortlisted for purchasing decisions"
      />
      <Card>
        <Table columns={columns} data={items} emptyMessage="No products shortlisted yet." />
      </Card>

      <ConfirmModal
        isOpen={Boolean(removeTargetId)}
        onClose={() => setRemoveTargetId(null)}
        onConfirm={handleConfirmRemove}
        title="Remove from Shortlist"
        message="Are you sure you want to remove this design from the shortlist?"
        confirmText="Remove"
        loading={removing}
      />
    </div>
  );
}

export default ShortlistPage;
