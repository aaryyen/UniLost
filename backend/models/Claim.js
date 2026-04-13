import mongoose from 'mongoose';

const CLAIM_STATUSES = ['pending', 'accepted', 'rejected', 'completed'];
const CUSTODY_TYPES = ['finder', 'admin'];

const claimSchema = new mongoose.Schema(
  {
    lostReportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LostReport',
      required: [true, 'Lost report reference is required'],
    },
    foundReportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoundReport',
      required: [true, 'Found report reference is required'],
    },
    claimerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Claimer reference is required'],
    },
    finderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Finder reference is required'],
    },
    status: {
      type: String,
      enum: {
        values: CLAIM_STATUSES,
        message: 'Status must be one of: pending, accepted, rejected, completed',
      },
      default: 'pending',
    },
    proofText: {
      type: String,
      required: [true, 'Proof text is required'],
      trim: true,
      minlength: [10, 'Proof text must be at least 10 characters'],
      maxlength: [2000, 'Proof text cannot exceed 2000 characters'],
    },
    custodyType: {
      type: String,
      enum: {
        values: CUSTODY_TYPES,
        message: 'Custody type must be either finder or admin',
      },
      required: [true, 'Custody type is required'],
      default: 'finder',
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
    lastActivityAt: {
      type: Date,
      default: Date.now,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    contactShared: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

claimSchema.methods.canTransitionTo = function (nextStatus) {
  const allowed = {
    pending: ['accepted', 'rejected'],
    accepted: ['completed'],
    rejected: [],
    completed: [],
  };

  return Boolean(allowed[this.status]?.includes(nextStatus));
};

claimSchema.set('toJSON', {
  transform: (doc, ret) => {
    if (ret && ret._id) ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

claimSchema.index(
  { lostReportId: 1, foundReportId: 1, claimerId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      lostReportId: { $exists: true },
      foundReportId: { $exists: true },
      claimerId: { $exists: true },
    },
  }
);
claimSchema.index({ status: 1, submittedAt: -1 });
claimSchema.index({ claimerId: 1 });
claimSchema.index({ finderId: 1 });

const Claim = mongoose.model('Claim', claimSchema);

export { CLAIM_STATUSES, CUSTODY_TYPES };
export default Claim;
