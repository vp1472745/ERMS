import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema(
  {
    assignment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Assignment',
      required: true,
    },
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: [
        'draft',
        'submitted',
        'under_review',
        'revision_requested',
        'approved',
        'rejected',
      ],
      default: 'draft',
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    reviewComment: {
      type: String,
      default: '',
    },
    reviewHistory: [
      {
        status: String,
        comment: String,
        reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        reviewedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

submissionSchema.index({ assignment: 1, member: 1 }, { unique: true });

export default mongoose.model('Submission', submissionSchema);
