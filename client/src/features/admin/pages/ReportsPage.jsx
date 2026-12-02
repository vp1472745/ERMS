import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { reportService } from '../../../services/reportService';
import { useToast } from '../../../context/ToastContext';
import { Button, Card, Input, Loader, PageHeader, Table } from '../../../components/common';

function ReportsPage() {
  const toast = useToast();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    loadSummary();
  }, []);

  async function loadSummary() {
    setLoading(true);
    try {
      const res = await reportService.getSummary({ startDate, endDate });
      setSummary(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleExportCsv() {
    try {
      const blob = await reportService.exportCsv();
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'erms-research-report.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      toast.error('Failed to export CSV');
    }
  }

  const memberColumns = [
    { header: 'Team Member', key: 'memberName' },
    { header: 'Total Designs', key: 'total' },
    { header: 'Approved', key: 'approved' },
    { header: 'Shortlisted', key: 'shortlisted' },
    { header: 'Rejected', key: 'rejected' },
    { header: 'Pending', key: 'pending' },
  ];

  const categoryColumns = [
    { header: 'Category', key: 'categoryName' },
    { header: 'Total Designs', key: 'total' },
    { header: 'Approved / Shortlisted', key: 'approved' },
  ];

  return (
    <div>
      <PageHeader
        title="Reports & Analytics"
        subtitle="Track research volume by team member and earring category"
        action={
          <Button variant="outline" onClick={handleExportCsv}>
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </Button>
        }
      />

      <Card className="mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <Input
            label="From Date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <Input
            label="To Date"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
          <Button onClick={loadSummary}>Filter Report</Button>
        </div>
      </Card>

      {loading ? (
        <Loader text="Generating report..." />
      ) : (
        <div className="space-y-6">
          <Card title="Performance by Team Member">
            <Table columns={memberColumns} data={summary?.byMember || []} />
          </Card>

          <Card title="Research Volume by Category">
            <Table columns={categoryColumns} data={summary?.byCategory || []} />
          </Card>
        </div>
      )}
    </div>
  );
}

export default ReportsPage;

