import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { assignmentService } from '../../../services/assignmentService';
import { categoryService } from '../../../services/categoryService';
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
  Select,
  Textarea,
} from '../../../components/common';
import { formatDate } from '../../../utils/formatters';

function AssignmentsPage() {
  const toast = useToast();
  const [assignments, setAssignments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    objective: '',
    category: '',
    instructions: '',
    expectedDesigns: 20,
    dueDate: '',
    assignedTo: [],
    status: 'published',
  });

  useEffect(() => {
    loadInitialData();
  }, []);

  async function loadInitialData() {
    try {
      const [assignRes, catRes, userRes] = await Promise.all([
        assignmentService.getAssignments(),
        categoryService.getCategories(true),
        userService.getAllMembers(),
      ]);
      setAssignments(assignRes.data.assignments || []);
      setCategories(catRes.data.categories || []);
      setMembers((userRes.data.members || []).filter((m) => m.isActive));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function handleMemberToggle(memberId) {
    setForm((prev) => {
      const exists = prev.assignedTo.includes(memberId);
      const updated = exists
        ? prev.assignedTo.filter((id) => id !== memberId)
        : [...prev.assignedTo, memberId];
      return { ...prev, assignedTo: updated };
    });
  }

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await assignmentService.createAssignment(form);
      setModalOpen(false);
      setForm({
        title: '',
        objective: '',
        category: '',
        instructions: '',
        expectedDesigns: 20,
        dueDate: '',
        assignedTo: [],
        status: 'published',
      });
      toast.success('Assignment created');
      loadInitialData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create assignment');
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(id, newStatus) {
    try {
      await assignmentService.updateStatus(id, newStatus);
      toast.success('Assignment status updated');
      loadInitialData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  }

  if (loading) return <Loader text="Loading assignments..." />;

  return (
    <div>
      <PageHeader
        title="Research Assignments"
        subtitle="Create research tasks and track each member's progress separately"
        action={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" />
            <span>New Assignment</span>
          </Button>
        }
      />

      <div className="space-y-4">
        {assignments.length === 0 && (
          <Card>
            <p className="text-sm text-slate-500 text-center py-6">
              No assignments created yet. Click &quot;New Assignment&quot; to begin.
            </p>
          </Card>
        )}

        {assignments.map((item) => (
          <Card
            key={item._id}
            title={item.title}
            subtitle={`${item.category?.name || 'Category'} • Target: ${item.expectedDesigns} designs • Due: ${formatDate(item.dueDate)}`}
            action={
              <div className="flex items-center gap-2">
                <Badge status={item.status} />
                {item.status === 'draft' && (
                  <Button size="sm" onClick={() => handleStatusChange(item._id, 'published')}>
                    Publish
                  </Button>
                )}
                {item.status !== 'completed' && item.status !== 'cancelled' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleStatusChange(item._id, 'completed')}
                  >
                    Mark Completed
                  </Button>
                )}
              </div>
            }
          >
            <p className="text-sm text-slate-600 mb-4">{item.instructions}</p>

            <h4 className="text-xs font-semibold uppercase text-slate-500 mb-2">
              Member Progress ({item.memberProgress?.length || 0} assigned)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(item.memberProgress || []).map((mp) => (
                <div
                  key={mp.memberId}
                  className="p-3 border border-slate-200 rounded-lg bg-slate-50 flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">{mp.memberName}</p>
                    <p className="text-xs text-slate-500">
                      Designs: {mp.productCount} / {mp.expectedDesigns}
                    </p>
                  </div>
                  <Badge status={mp.submissionStatus} />
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Research Assignment"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Assignment Title"
            placeholder="e.g. Diwali Festival Earring Research"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Category"
              placeholder="Select category"
              options={categories.map((c) => ({ value: c._id, label: c.name }))}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              required
            />
            <Input
              label="Expected Designs Per Member"
              type="number"
              min="1"
              value={form.expectedDesigns}
              onChange={(e) => setForm({ ...form, expectedDesigns: e.target.value })}
              required
            />
          </div>

          <Input
            label="Objective"
            placeholder="Short goal of this research"
            value={form.objective}
            onChange={(e) => setForm({ ...form, objective: e.target.value })}
          />

          <Textarea
            label="Detailed Instructions"
            placeholder="Describe what type of earrings, pricing details, and notes to include..."
            value={form.instructions}
            onChange={(e) => setForm({ ...form, instructions: e.target.value })}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Due Date"
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              required
            />
            <Select
              label="Initial Status"
              options={[
                { value: 'published', label: 'Publish Immediately' },
                { value: 'draft', label: 'Save as Draft' },
              ]}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Assign To Team Members
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto border border-slate-200 rounded-lg p-3">
              {members.map((m) => (
                <label key={m._id} className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.assignedTo.includes(m._id)}
                    onChange={() => handleMemberToggle(m._id)}
                  />
                  <span>{m.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Assignment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default AssignmentsPage;

