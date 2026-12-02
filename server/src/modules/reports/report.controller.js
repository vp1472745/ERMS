import User from '../users/user.model.js';
import Assignment from '../assignments/assignment.model.js';
import Submission from '../submissions/submission.model.js';
import Product from '../products/product.model.js';
import Shortlist from '../shortlists/shortlist.model.js';
import { sendSuccess } from '../../utils/apiResponse.js';

// GET /api/reports/dashboard (Admin overview stats)
export async function getDashboardStats(req, res, next) {
  try {
    const [
      totalMembers,
      totalAssignments,
      pendingAssignments,
      totalSubmissions,
      awaitingReview,
      approvedDesigns,
      shortlistedCount,
      recentSubmissions,
    ] = await Promise.all([
      User.countDocuments({ role: 'team_member', isActive: true }),
      Assignment.countDocuments({ status: { $ne: 'draft' } }),
      Assignment.countDocuments({ status: { $in: ['published', 'in_progress'] } }),
      Submission.countDocuments({ status: { $ne: 'draft' } }),
      Submission.countDocuments({ status: { $in: ['submitted', 'under_review'] } }),
      Product.countDocuments({ reviewStatus: { $in: ['approved', 'shortlisted'] } }),
      Shortlist.countDocuments(),
      Submission.find({ status: { $ne: 'draft' } })
        .populate('member', 'name')
        .populate('assignment', 'title')
        .sort({ updatedAt: -1 })
        .limit(5),
    ]);

    return sendSuccess(res, 200, 'Dashboard stats fetched', {
      stats: {
        totalMembers,
        totalAssignments,
        pendingAssignments,
        totalSubmissions,
        awaitingReview,
        approvedDesigns,
        shortlistedCount,
      },
      recentSubmissions,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/reports/summary (Research volume by member and category)
export async function getReportSummary(req, res, next) {
  try {
    const dateFilter = {};
    if (req.query.startDate || req.query.endDate) {
      dateFilter.createdAt = {};
      if (req.query.startDate) dateFilter.createdAt.$gte = new Date(req.query.startDate);
      if (req.query.endDate) dateFilter.createdAt.$lte = new Date(req.query.endDate);
    }

    const products = await Product.find(dateFilter)
      .populate('member', 'name email')
      .populate('category', 'name');

    const byMemberMap = {};
    const byCategoryMap = {};

    for (const p of products) {
      const memberName = p.member ? p.member.name : 'Unknown';
      const memberId = p.member ? p.member._id.toString() : 'unknown';

      if (!byMemberMap[memberId]) {
        byMemberMap[memberId] = {
          memberName,
          total: 0,
          approved: 0,
          rejected: 0,
          shortlisted: 0,
          pending: 0,
        };
      }
      byMemberMap[memberId].total += 1;
      byMemberMap[memberId][p.reviewStatus] = (byMemberMap[memberId][p.reviewStatus] || 0) + 1;

      const catName = p.category ? p.category.name : 'Uncategorized';
      if (!byCategoryMap[catName]) {
        byCategoryMap[catName] = { categoryName: catName, total: 0, approved: 0 };
      }
      byCategoryMap[catName].total += 1;
      if (p.reviewStatus === 'approved' || p.reviewStatus === 'shortlisted') {
        byCategoryMap[catName].approved += 1;
      }
    }

    return sendSuccess(res, 200, 'Report summary generated', {
      totalDesigns: products.length,
      byMember: Object.values(byMemberMap),
      byCategory: Object.values(byCategoryMap),
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/reports/export (Simple CSV export of researched products)
export async function exportProductsCsv(req, res, next) {
  try {
    const products = await Product.find()
      .populate('category', 'name')
      .populate('member', 'name email')
      .sort({ createdAt: -1 });

    const header = 'Name,Category,Researcher,EstimatedPrice,Currency,SuggestedQuantity,TrendContext,ReviewStatus,Source\n';
    const rows = products
      .map((p) => {
        const clean = (val) => `"${String(val || '').replace(/"/g, '""')}"`;
        return [
          clean(p.name),
          clean(p.category ? p.category.name : ''),
          clean(p.member ? p.member.name : ''),
          p.estimatedPrice,
          clean(p.currency),
          p.suggestedQuantity,
          clean(p.trendContext),
          clean(p.reviewStatus),
          clean(p.sourceName || p.sourceUrl),
        ].join(',');
      })
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="erms-research-report.csv"');
    return res.status(200).send(header + rows);
  } catch (error) {
    next(error);
  }
}
