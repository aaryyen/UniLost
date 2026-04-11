import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: [
        'Electronics',
        'Clothing',
        'Accessories',
        'Books',
        'Books & Notes',
        'ID / Cards',
        'Keys',
        'Bags',
        'Wallet / Bag',
        'Sports',
        'Other',
      ],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
    },
    imageUrl: {
      type: String,
      default: null,
    },
    ai_caption: {
      type: String,
      default: '',
    },
    ai_embedding: {
      type: Array,
      default: [],
    },
    type: {
      type: String,
      required: [true, 'Item type is required'],
      enum: ['lost', 'found'],
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // AI embedding vector — for future semantic similarity matching
    embedding: {
      type: [Number],
      default: [],
      select: false, // don't return embeddings in normal queries
    },
    status: {
      type: String,
      enum: ['open', 'matched', 'claimed', 'returned'],
      default: 'open',
    },
  },
  { timestamps: true }
);

// Index on type and status for fast filtered queries
itemSchema.index({ type: 1, status: 1 });

const Item = mongoose.model('Item', itemSchema);
export default Item;
