import mongoose from 'mongoose';

const foundReportSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User reference is required'],
  },
  title: {
    type: String,
    trim: true,
    default: '',
  },
  description: {
    type: String,
    trim: true,
    default: '',
  },
  category: {
    type: String,
    trim: true,
    default: '',
  },
  imageUrl: {
    type: String,
    trim: true,
    default: '',
  },
  location: {
    type: String,
    trim: true,
    default: '',
  },
  date: {
    type: Date,
    default: Date.now,
  },
  status: {
    type: String,
    enum: {
      values: ['active', 'resolved'],
      message: 'Status must be either active or resolved',
    },
    default: 'active',
  },
  custodyType: {
    type: String,
    enum: {
      values: ['finder', 'admin'],
      message: 'Custody type must be either finder or admin',
    },
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

foundReportSchema.index({ userId: 1, createdAt: -1 });

const FoundReport = mongoose.model('FoundReport', foundReportSchema, 'foundreports');
export default FoundReport;
