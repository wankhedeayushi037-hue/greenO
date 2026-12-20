/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CustomerOrderRecord } from '../types/orders';
import {
  AffectedItemSelection,
  SupportRequestRecord,
  SupportRequestType,
} from '../types/support';

const SUPPORT_STORAGE_KEY = 'greeno_support_requests_v1';

const INITIAL_SUPPORT_REQUESTS: SupportRequestRecord[] = [
  {
    id: 'REQ-7841',
    orderId: 'GO1038',
    requestType: 'quality_issue',
    requestTypeLabel: 'Quality Issue',
    issueSubtype: 'Damaged produce',
    affectedItems: [
      {
        productId: 'cut-chopped-onion',
        name: 'Chopped Onion',
        variantLabel: '500 g',
        quantity: 1,
        maxQuantity: 1,
        unitPrice: 28,
      },
    ],
    description: 'The chopped onion container was slightly crushed during transit.',
    photos: [],
    submittedAt: 'Yesterday, 02:40 PM',
    status: 'Under Review',
    estimatedRefundAmount: 28,
  },
  {
    id: 'REQ-7102',
    orderId: 'GO1036',
    requestType: 'refund',
    requestTypeLabel: 'Refund',
    issueSubtype: 'Poor freshness',
    affectedItems: [
      {
        productId: 'veg-capsicum',
        name: 'Capsicum (Mix)',
        variantLabel: '500 g',
        quantity: 1,
        maxQuantity: 1,
        unitPrice: 34,
      },
    ],
    description: 'Capsicum skin was wrinkled and soft.',
    photos: [],
    submittedAt: '3 days ago',
    status: 'Refund Processed',
    estimatedRefundAmount: 34,
  },
];

export function readSupportRequests(orderId?: string): SupportRequestRecord[] {
  try {
    const raw = window.localStorage.getItem(SUPPORT_STORAGE_KEY);
    let list: SupportRequestRecord[] = [];
    if (!raw) {
      list = INITIAL_SUPPORT_REQUESTS;
    } else {
      const parsed = JSON.parse(raw) as SupportRequestRecord[];
      list = Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_SUPPORT_REQUESTS;
    }

    if (orderId) {
      return list.filter((r) => r.orderId.toLowerCase() === orderId.toLowerCase());
    }
    return list;
  } catch {
    return INITIAL_SUPPORT_REQUESTS;
  }
}

export function saveAllSupportRequests(requests: SupportRequestRecord[]): void {
  try {
    window.localStorage.setItem(SUPPORT_STORAGE_KEY, JSON.stringify(requests));
  } catch {
    // Ignore storage quota errors
  }
}

export function createSupportRequest(
  orderId: string,
  requestType: SupportRequestType,
  requestTypeLabel: string,
  affectedItems: AffectedItemSelection[],
  description: string,
  issueSubtype?: string,
  photos: string[] = [],
  estimatedRefundAmount?: number
): SupportRequestRecord {
  const existing = readSupportRequests();
  const nextNumber = 8000 + existing.length + Math.floor(Math.random() * 90);
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateStr = `Today, ${timeStr}`;

  const newRecord: SupportRequestRecord = {
    id: `REQ-${nextNumber}`,
    orderId,
    requestType,
    requestTypeLabel,
    issueSubtype,
    affectedItems,
    description,
    photos,
    submittedAt: dateStr,
    status: 'Submitted',
    estimatedRefundAmount,
  };

  const nextList = [newRecord, ...existing];
  saveAllSupportRequests(nextList);
  return newRecord;
}

export function calculateRefundAmount(items: AffectedItemSelection[]): number {
  return items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
}

export function checkDuplicateActiveRequest(
  orderId: string,
  requestType: SupportRequestType,
  productId: string
): boolean {
  const requests = readSupportRequests(orderId);
  return requests.some(
    (r) =>
      r.requestType === requestType &&
      (r.status === 'Submitted' || r.status === 'Under Review') &&
      r.affectedItems.some((i) => i.productId === productId)
  );
}
