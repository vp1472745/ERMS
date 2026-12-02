import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { categoryService } from '../../../services/categoryService';
import { useToast } from '../../../context/ToastContext';
import { Badge, Button, Card, Input, Loader, Modal, PageHeader, Table, Textarea } from '../../../components/common';

function CategoriesPage() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });

  useEffect(() => {
    loadCategories();
  }, []);

  async function loadCategories() {
    try {
      const res = await categoryService.getCategories();
      setCategories(res.data.categories || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    try {
      await categoryService.createCategory(form);
      setModalOpen(false);
      setForm({ name: '', description: '' });
      toast.success('Category created');
      loadCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create category');
    }
  }

  async function handleToggle(cat) {
    try {
      await categoryService.updateCategory(cat._id, { isActive: !cat.isActive });
      toast.success('Category updated');
      loadCategories();
    } catch (err) {
      toast.error('Failed to update category');
    }
  }

  const columns = [
    { header: 'Category Name', key: 'name' },
    { header: 'Description', render: (row) => row.description || '-' },
    {
      header: 'Status',
      render: (row) => <Badge status={row.isActive ? 'active' : 'inactive'} />,
    },
    {
      header: 'Action',
      render: (row) => (
        <Button
          size="sm"
          variant={row.isActive ? 'danger' : 'success'}
          onClick={() => handleToggle(row)}
        >
          {row.isActive ? 'Disable' : 'Enable'}
        </Button>
      ),
    },
  ];

  if (loading) return <Loader text="Loading categories..." />;

  return (
    <div>
      <PageHeader
        title="Categories / Settings"
        subtitle="Manage earring research categories (Festival, Office Wear, Casual, etc.)"
        action={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" />
            <span>Add Category</span>
          </Button>
        }
      />

      <Card>
        <Table columns={columns} data={categories} />
      </Card>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Earring Category"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Category Name"
            placeholder="e.g. Oxidised Earrings"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <Textarea
            label="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Category</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default CategoriesPage;

