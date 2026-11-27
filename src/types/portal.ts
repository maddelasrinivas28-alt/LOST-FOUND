export type ItemType = 'lost' | 'found';

export type ItemCategory =
  | 'Electronics'
  | 'Bags & Wallets'
  | 'Keys & IDs'
  | 'Accessories'
  | 'Documents'
  | 'Other';

export type ItemStatus = 'open' | 'claim_pending' | 'resolved';

export type ClaimStatus = 'pending' | 'approved' | 'rejected' | 'returned';

export type FeedbackCategory =
  | 'Recovery Speed'
  | 'Ease of Use'
  | 'Claim Verification'
  | 'General Experience';

export interface LostFoundItem {
  id: string;
  referenceCode: string;
  type: ItemType;
  title: string;
  category: ItemCategory;
  description: string;
  location: string;
  dateOccurred: string;
  contactName: string;
  contactEmail: string;
  imageUrl: string | null;
  status: ItemStatus;
  createdAt: string;
  claimCount?: number;
}

export interface ClaimRecord {
  id: string;
  itemId: string;
  itemTitle: string;
  itemReferenceCode: string;
  itemType: ItemType;
  itemImageUrl: string | null;
  claimantName: string;
  claimantEmail: string;
  claimantPhone: string;
  proofDetails: string;
  status: ClaimStatus;
  reviewerNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface FeedbackEntry {
  id: string;
  authorName: string;
  authorRole: string;
  rating: number;
  category: FeedbackCategory;
  comment: string;
  itemReference: string;
  helpfulCount: number;
  createdAt: string;
}

export interface RatingDistributionBucket {
  star: number;
  count: number;
  percentage: number;
}

export interface CategoryRatingSummary {
  category: FeedbackCategory;
  averageRating: number;
  count: number;
}

export interface FeedbackSummary {
  totalFeedback: number;
  averageRating: number;
  positivePercentage: number;
  helpfulTotal: number;
  distribution: RatingDistributionBucket[];
  byCategory: CategoryRatingSummary[];
}

export interface PortalStats {
  totalItems: number;
  lostItems: number;
  foundItems: number;
  resolvedItems: number;
  pendingClaims: number;
  totalClaims: number;
  averageRating: number;
  totalFeedback: number;
}
