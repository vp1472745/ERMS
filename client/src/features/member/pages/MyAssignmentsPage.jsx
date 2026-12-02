import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { assignmentService } from '../../../services/assignmentService';
import { Badge, Button, Card, Loader, PageHeader } from '../../../components/common';
import { formatDate } from '../../../utils/formatters';

function MyAssignmentsPage() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAssignments() {
      try {
        const res = await assignmentService.getAssignments();
        setAssignments(res.data.assignments || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadAssignments();
  }, []);

  if (loading) return <Loader text="Loading your assignments..." />;

  return (
    <div>
      <PageHeader
        title="My Assignments"
        subtitle="View instructions, required design count, and deadlines for tasks assigned to you"
      />

      {assignments.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-500 text-center py-8">
            You do not have any assigned research tasks right now.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {assignments.map((task) => (
            <Card
              key={task._id}
              title={task.title}
              subtitle={`${task.category?.name || 'Category'} • Due: ${formatDate(task.dueDate)}`}
              action={<Badge status={task.mySubmission?.status || task.status} />}
            >
              <p className="text-sm text-slate-600 mb-3">{task.instructions}</p>

              <div className="flex items-center justify-between text-xs text-slate-500 bg-slate-50 p-3 rounded-lg mb-4">
                <span>Required Designs: {task.expectedDesigns}</span>
                <span>Your Progress: {task.myProductCount || 0} added</span>
              </div>

              <Link to={`/member/research-entry?assignmentId=${task._id}`}>
                <Button className="w-full">
                  {task.mySubmission?.status === 'revision_requested'
                    ? 'Update & Resubmit Research'
                    : 'Add / View Designs'}
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default MyAssignmentsPage;

