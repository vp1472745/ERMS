import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    assignment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Assignment',
      required: true,
    },
    submission: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Submission',
      required: true,
    },
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Product / design name is required'],
      trim: true,
    },
    images: [
      {
        url: { type: String, required: true },
        publicId: { type: String, default: '' },
      },
    ],
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    trendContext: {
      type: String,
      enum: ['trending_now', 'seasonal', 'emerging', 'evergreen'],
      required: [true, 'Trend context is required'],
    },
    trendBasis: {
      type: String,
      default: '',
      trim: true,
    },
    estimatedPrice: {
      type: Number,
      required: [true, 'Estimated wholesale price is required'],
      min: [0, 'Price cannot be negative'],
    },
    currency: {
      type: String,
      default: 'INR',
      trim: true,
    },
    suggestedQuantity: {
      type: Number,
      required: [true, 'Suggested quantity is required'],
      min: [1, 'Quantity must be at least 1'],
    },
    totalEstimatedPrice: {
      type: Number,
      default: 0,
    },
    quantityReason: {
      type: String,
      default: '',
      trim: true,
    },
    sourceUrl: {
      type: String,
      default: '',
      trim: true,
    },
    sourceName: {
      type: String,
      default: '',
      trim: true,
    },
    researchDate: {
      type: Date,
      default: Date.now,
    },
    targetAudience: {
      type: String,
      default: '',
      trim: true,
    },
    researchNotes: {
      type: String,
      default: '',
      trim: true,
    },
    reviewStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'shortlisted'],
      default: 'pending',
    },
    adminFeedback: {
      type: String,
      default: '',
      trim: true,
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
  },
  { timestamps: true }
);

export default mongoose.model('Product', productSchema);
