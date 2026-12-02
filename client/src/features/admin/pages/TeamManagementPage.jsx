import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { userService } from '../../../services/userService';
import { useToast } from '../../../context/ToastContext';
import {
  Badge,
  Button,
  Card,
  Input,
  Loader,
  Modal,
  PageHeader,
  Table,
} from '../../../components/common';

function TeamManagementPage() {
  const toast = useToast();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
  });

  useEffect(() => {
    fetchMembers();
  }, []);

  async function fetchMembers() {
    try {
      const res = await userService.getAllMembers();
      setMembers(res.data.members || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function openCreateModal() {
    setEditingMember(null);
    setForm({ name: '', email: '', password: '', phone: '' });
    setModalOpen(true);
  }

  function openEditModal(member) {
    setEditingMember(member);
    setForm({
      name: member.name,
      email: member.email,
      password: '',
      phone: member.phone || '',
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingMember) {
        await userService.updateMember(editingMember._id, form);
      } else {
        await userService.createMember(form);
      }
      setModalOpen(false);
      toast.success(editingMember ? 'Member updated' : 'Member created');
      fetchMembers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save member');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(id) {
    try {
      await userService.toggleMemberStatus(id);
      toast.success('Member status updated');
      fetchMembers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  }

  const columns = [
    { header: 'Name', key: 'name' },
    { header: 'Email', key: 'email' },
    { header: 'Phone', render: (row) => row.phone || '-' },
    {
      header: 'Assigned / Submitted / Designs',
      render: (row) =>
        `${row.stats?.assignedCount || 0} / ${row.stats?.submissionCount || 0} / ${
          row.stats?.productCount || 0
        }`,
    },
    {
      header: 'Status',
      render: (row) => <Badge status={row.isActive ? 'active' : 'inactive'} />,
    },
    {
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => openEditModal(row)}>
            Edit
          </Button>
          <Button
            size="sm"
            variant={row.isActive ? 'danger' : 'success'}
            onClick={() => handleToggleStatus(row._id)}
          >
            {row.isActive ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      ),
    },
  ];

  if (loading) return <Loader text="Loading team members..." />;

  return (
    <div>
      <PageHeader
        title="Team Management"
        subtitle="Create, edit, and manage researcher accounts"
        action={
          <Button onClick={openCreateModal}>
            <Plus className="w-4 h-4" />
            <span>Add Member</span>
          </Button>
        }
      />

      <Card>
        <Table columns={columns} data={members} emptyMessage="No team members added yet." />
      </Card>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingMember ? 'Edit Team Member' : 'Add New Team Member'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Full Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <Input
            label="Email Address"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <Input
            label={editingMember ? 'New Password (optional)' : 'Password'}
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required={!editingMember}
          />
          <Input
            label="Phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Member
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default TeamManagementPage;

