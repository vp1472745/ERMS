import mongoose from 'mongoose';

const shortlistSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      unique: true,
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    plannedQuantity: {
      type: Number,
      required: [true, 'Planned purchase quantity is required'],
      min: [1, 'Planned quantity must be at least 1'],
    },
    targetCost: {
      type: Number,
      required: [true, 'Target cost is required'],
      min: [0, 'Target cost cannot be negative'],
    },
    currency: {
      type: String,
      default: 'INR',
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['shortlisted', 'ready_for_purchase', 'dropped'],
      default: 'shortlisted',
    },
  },
  { timestamps: true }
);

export default mongoose.model('Shortlist', shortlistSchema);
