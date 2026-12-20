/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type SupportRequestType = 'missing_wrong' | 'quality_issue' | 'replacement' | 'refund';

export type SupportRequestStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Approved'
  | 'Rejected'
  | 'Replacement Scheduled'
  | 'Refund Processed'
  | 'Resolved';

export interface AffectedItemSelection {
  productId: string;
  name: string;
  variantLabel: string;
  quantity: number;
  maxQuantity: number;
  unitPrice: number;
}

export interface SupportRequestRecord {
  id: string;
  orderId: string;
  requestType: SupportRequestType;
  requestTypeLabel: string;
  affectedItems: AffectedItemSelection[];
  issueSubtype?: string;
  description: string;
  photos: string[];
  submittedAt: string;
  status: SupportRequestStatus;
  estimatedRefundAmount?: number;
}
