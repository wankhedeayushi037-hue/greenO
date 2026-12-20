/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo, ChangeEvent } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  HelpCircle,
  Info,
  Leaf,
  MessageCircle,
  Phone,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Upload,
  X,
} from 'lucide-react';
import { formatInr } from '../data/products';
import { AppRoute } from '../navigation/router';
import { CustomerOrderItem, CustomerOrderRecord } from '../types/orders';
import {
  AffectedItemSelection,
  SupportRequestRecord,
  SupportRequestStatus,
  SupportRequestType,
} from '../types/support';
import { readCustomerOrders } from '../utils/ordersStorage';
import {
  calculateRefundAmount,
  checkDuplicateActiveRequest,
  createSupportRequest,
  readSupportRequests,
} from '../utils/supportStorage';
import { ScrollableScreen } from './layout/MobileLayout';

interface OrderHelpPageProps {
  orderId: string;
  onBack: () => void;
  onNavigateToOrder: (orderId: string) => void;
  onNavigate: (route: Exclude<AppRoute, 'splash'>) => void;
}

type ModalType =
  | 'none'
  | 'missing_wrong'
  | 'quality_issue'
  | 'replacement'
  | 'refund'
  | 'track_requests'
  | 'call_us'
  | 'policy'
  | 'cancel_order'
  | 'delivery_assist';

export function OrderHelpPage({
  orderId,
  onBack,
  onNavigateToOrder,
  onNavigate,
}: OrderHelpPageProps) {
  const [orders] = useState<CustomerOrderRecord[]>(() => readCustomerOrders());
  const order = useMemo(
    () => orders.find((o) => o.id === orderId || o.orderNumber === orderId) ?? orders[0],
    [orders, orderId]
  );

  const [activeModal, setActiveModal] = useState<ModalType>('none');
  const [supportRequests, setSupportRequests] = useState<SupportRequestRecord[]>(() =>
    readSupportRequests(order?.id)
  );
  const [submissionNotice, setSubmissionNotice] = useState<string | null>(null);

  // Form states for support modal
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [selectedQuantity, setSelectedQuantity] = useState<number>(1);
  const [issueSubtype, setIssueSubtype] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [attachedPhotoNames, setAttachedPhotoNames] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const totalItemCount = useMemo(
    () => (order ? order.items.reduce((s, i) => s + i.quantity, 0) : 0),
    [order]
  );

  const isDelivered = order?.status === 'delivered';
  const isCancelled = order?.status === 'cancelled';
  const isActive = !isDelivered && !isCancelled;

  const currentSelectedItem = useMemo(() => {
    if (!order || !selectedProductId) return order?.items[0] ?? null;
    return order.items.find((i) => i.productId === selectedProductId) ?? order.items[0];
  }, [order, selectedProductId]);

  const resetFormState = () => {
    setSelectedProductId(order?.items[0]?.productId ?? '');
    setSelectedQuantity(1);
    setIssueSubtype('');
    setDescription('');
    setAttachedPhotoNames([]);
    setFormError(null);
  };

  const openModal = (type: ModalType) => {
    resetFormState();
    if (type === 'missing_wrong') {
      setIssueSubtype('Missing Item');
    } else if (type === 'quality_issue') {
      setIssueSubtype('Damaged produce');
    } else if (type === 'replacement') {
      setIssueSubtype('Defective or spoiled');
    } else if (type === 'refund') {
      setIssueSubtype('Damaged upon delivery');
    }
    setActiveModal(type);
  };

  const closeModal = () => {
    setActiveModal('none');
    resetFormState();
  };

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const names = Array.from(files).map((f) => f.name);
    setAttachedPhotoNames((prev) => [...prev, ...names].slice(0, 3));
  };

  const handleSubmitRequest = (requestType: SupportRequestType, typeLabel: string) => {
    if (!order) return;
    if (!currentSelectedItem) {
      setFormError('Please select a product from your order.');
      return;
    }

    if (checkDuplicateActiveRequest(order.id, requestType, currentSelectedItem.productId)) {
      setFormError(`An active ${typeLabel} request is already under review for this item.`);
      return;
    }

    const unitPrice = currentSelectedItem.lineTotal / Math.max(1, currentSelectedItem.quantity);
    const affected: AffectedItemSelection[] = [
      {
        productId: currentSelectedItem.productId,
        name: currentSelectedItem.name,
        variantLabel: currentSelectedItem.variantLabel,
        quantity: Math.min(selectedQuantity, currentSelectedItem.quantity),
        maxQuantity: currentSelectedItem.quantity,
        unitPrice,
      },
    ];

    const estimatedRefund =
      requestType === 'refund' || requestType === 'missing_wrong'
        ? calculateRefundAmount(affected)
        : undefined;

    const newRecord = createSupportRequest(
      order.id,
      requestType,
      typeLabel,
      affected,
      description.trim() || 'No additional notes provided.',
      issueSubtype,
      attachedPhotoNames,
      estimatedRefund
    );

    setSupportRequests(readSupportRequests(order.id));
    closeModal();
    setSubmissionNotice(
      `Support request #${newRecord.id} for "${currentSelectedItem.name}" submitted successfully for manual review.`
    );
    window.setTimeout(() => setSubmissionNotice(null), 5000);
  };

  const handleWhatsApp = () => {
    const text = encodeURIComponent(
      `Hi greenO! I need assistance with Order #${order?.orderNumber ?? ''}.`
    );
    window.open(`https://wa.me/917030429119?text=${text}`, '_blank');
  };

  if (!order) {
    return (
      <div className="relative w-full h-full flex flex-col items-center justify-center p-6 bg-white text-center">
        <p className="text-sm font-bold text-[#141F0A]">Order not found</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-3 px-4 py-2 rounded-full bg-[#2F7514] text-white text-xs font-semibold cursor-pointer"
        >
          Back to Orders
        </button>
      </div>
    );
  }

  return (
    <div
      id="order-help-screen"
      className="relative w-full h-full flex flex-col bg-[#F9FBF6] overflow-hidden"
      aria-label="Order Help"
    >
      {/* Top Header */}
      <header className="shrink-0 bg-white border-b border-[#EEF3E7] px-3 pt-[max(10px,env(safe-area-inset-top))] pb-2.5 flex items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2 min-w-0">
          <button
            id="order-help-back-btn"
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="w-8 h-8 -ml-1 rounded-full flex items-center justify-center text-[#141F0A] hover:bg-[#F0F6E7] active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <h1 className="font-sans text-[18px] min-[390px]:text-[20px] font-extrabold text-[#141F0A] tracking-[-0.02em] truncate">
            Order Help
          </h1>
        </div>
      </header>

      {/* Submission Success Notice Toast */}
      {submissionNotice && (
        <div className="mx-3 mt-2.5 p-3 rounded-xl bg-[#EAF5DE] border border-[#CBE2B2] text-[#1D520A] text-xs font-semibold flex items-center justify-between gap-2 shadow-sm animate-screen-enter z-30">
          <span>{submissionNotice}</span>
          <button
            type="button"
            onClick={() => openModal('track_requests')}
            className="shrink-0 underline text-[11px] font-bold cursor-pointer"
          >
            Track
          </button>
        </div>
      )}

      {/* Main Content */}
      <ScrollableScreen
        ariaLabel="Order Help Content"
        className="bg-[#F9FBF6] text-[#141F0A]"
        mainClassName="px-3 py-3 space-y-4 pb-12"
      >
        {/* Order Summary Banner */}
        <section
          aria-label="Order summary"
          className="relative rounded-[20px] bg-gradient-to-r from-[#EAF5DE] via-[#E4F3D6] to-[#DCF0CC] border border-[#CFE7BA] p-3.5 flex items-center justify-between gap-2 overflow-hidden shadow-[0_2px_8px_rgba(47,117,20,0.06)]"
        >
          <div className="relative z-10 flex flex-col items-start min-w-0 flex-1 pr-1">
            <div className="flex items-center gap-1.5 min-w-0">
              {isDelivered ? (
                <div className="w-5 h-5 rounded-full bg-[#2F7514] text-white flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />
                </div>
              ) : isCancelled ? (
                <div className="w-5 h-5 rounded-full bg-[#D93829] text-white flex items-center justify-center shrink-0">
                  <X className="w-3 h-3 stroke-[3]" aria-hidden="true" />
                </div>
              ) : (
                <span className="w-2.5 h-2.5 rounded-full bg-[#2F7514] animate-pulse shrink-0" />
              )}
              <h2 className="font-sans text-[15px] min-[390px]:text-[16px] font-extrabold text-[#141F0A] truncate">
                <span className="text-[#1D520A]">{order.statusLabel}</span> &bull;{' '}
                <span className="text-[#141F0A]">{order.placedAt}</span>
              </h2>
            </div>

            <p className="text-[11.5px] font-semibold text-[#48573B] mt-1 tabular-nums truncate">
              #{order.orderNumber} &bull; {totalItemCount} item{totalItemCount > 1 ? 's' : ''} &bull;{' '}
              {formatInr(order.total)}
            </p>

            <button
              id="order-help-view-order-btn"
              type="button"
              onClick={() => onNavigateToOrder(order.id)}
              className="mt-2.5 h-[28px] px-3 rounded-full bg-white border border-[#2F7514] text-[#1E520A] text-xs font-bold inline-flex items-center gap-1 hover:bg-[#F2F8EA] active:scale-95 transition-all cursor-pointer shadow-sm"
            >
              <span>View order</span>
              <ChevronRight className="w-3.5 h-3.5 text-[#2F7514]" aria-hidden="true" />
            </button>
          </div>

          <div className="relative z-10 w-[110px] min-[390px]:w-[125px] shrink-0 flex items-center justify-end select-none">
            <img
              src="/assets/aistudio/greeno_order_help_bag.png"
              alt="greenO fresh produce bag"
              className="w-full h-auto max-h-[82px] object-contain drop-shadow-sm"
              loading="eager"
            />
          </div>
        </section>

        {/* Section: How can we help? */}
        <section aria-label="Support issue options" className="space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-4.5 rounded-full bg-[#2F7514]" aria-hidden="true" />
            <h2 className="font-sans text-[15.5px] min-[390px]:text-[16.5px] font-extrabold text-[#141F0A]">
              How can we help?
            </h2>
          </div>

          {/* Delivered Orders: 4 standard cards */}
          {isDelivered && (
            <div className="grid grid-cols-2 gap-2.5">
              {/* Missing / wrong card */}
              <button
                id="help-card-missing-wrong"
                type="button"
                onClick={() => openModal('missing_wrong')}
                className="bg-white rounded-[16px] border border-[#E3EBD7] p-3 text-left hover:bg-[#F8FAF4] active:scale-[0.98] transition-all cursor-pointer flex items-center justify-between shadow-[0_1px_3px_rgba(20,31,10,0.03)]"
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-1">
                  <div className="w-9 h-9 rounded-full bg-[#EAF5DE] text-[#2F7514] flex items-center justify-center shrink-0">
                    <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-sans text-[13px] font-extrabold text-[#141F0A] leading-tight truncate">
                      Missing / wrong
                    </p>
                    <p className="text-[10.5px] text-[#5A684C] mt-0.5 truncate">
                      Review order items
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#8C9C7B] shrink-0" aria-hidden="true" />
              </button>

              {/* Quality issue card */}
              <button
                id="help-card-quality-issue"
                type="button"
                onClick={() => openModal('quality_issue')}
                className="bg-white rounded-[16px] border border-[#E3EBD7] p-3 text-left hover:bg-[#F8FAF4] active:scale-[0.98] transition-all cursor-pointer flex items-center justify-between shadow-[0_1px_3px_rgba(20,31,10,0.03)]"
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-1">
                  <div className="w-9 h-9 rounded-full bg-[#EAF5DE] text-[#2F7514] flex items-center justify-center shrink-0">
                    <Leaf className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-sans text-[13px] font-extrabold text-[#141F0A] leading-tight truncate">
                      Quality issue
                    </p>
                    <p className="text-[10.5px] text-[#5A684C] mt-0.5 truncate">
                      Damaged produce
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#8C9C7B] shrink-0" aria-hidden="true" />
              </button>

              {/* Replacement card */}
              <button
                id="help-card-replacement"
                type="button"
                onClick={() => openModal('replacement')}
                className="bg-white rounded-[16px] border border-[#E3EBD7] p-3 text-left hover:bg-[#F8FAF4] active:scale-[0.98] transition-all cursor-pointer flex items-center justify-between shadow-[0_1px_3px_rgba(20,31,10,0.03)]"
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-1">
                  <div className="w-9 h-9 rounded-full bg-[#EAF5DE] text-[#2F7514] flex items-center justify-center shrink-0">
                    <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-sans text-[13px] font-extrabold text-[#141F0A] leading-tight truncate">
                      Replacement
                    </p>
                    <p className="text-[10.5px] text-[#5A684C] mt-0.5 truncate">
                      Replace eligible items
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#8C9C7B] shrink-0" aria-hidden="true" />
              </button>

              {/* Refund card */}
              <button
                id="help-card-refund"
                type="button"
                onClick={() => openModal('refund')}
                className="bg-white rounded-[16px] border border-[#E3EBD7] p-3 text-left hover:bg-[#F8FAF4] active:scale-[0.98] transition-all cursor-pointer flex items-center justify-between shadow-[0_1px_3px_rgba(20,31,10,0.03)]"
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-1">
                  <div className="w-9 h-9 rounded-full bg-[#EAF5DE] text-[#2F7514] flex items-center justify-center shrink-0">
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-sans text-[13px] font-extrabold text-[#141F0A] leading-tight truncate">
                      Refund
                    </p>
                    <p className="text-[10.5px] text-[#5A684C] mt-0.5 truncate">
                      Check eligibility
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#8C9C7B] shrink-0" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Active Orders Assistance */}
          {isActive && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => openModal('cancel_order')}
                className="bg-white rounded-[16px] border border-[#E3EBD7] p-3 text-left hover:bg-[#F8FAF4] active:scale-[0.98] transition-all cursor-pointer flex items-center justify-between shadow-[0_1px_3px_rgba(20,31,10,0.03)]"
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-1">
                  <div className="w-9 h-9 rounded-full bg-[#FDEAE8] text-[#D93829] flex items-center justify-center shrink-0">
                    <X className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-sans text-[13px] font-extrabold text-[#141F0A] leading-tight truncate">
                      Cancel order
                    </p>
                    <p className="text-[10.5px] text-[#5A684C] mt-0.5 truncate">
                      Before dispatch
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#8C9C7B] shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => openModal('delivery_assist')}
                className="bg-white rounded-[16px] border border-[#E3EBD7] p-3 text-left hover:bg-[#F8FAF4] active:scale-[0.98] transition-all cursor-pointer flex items-center justify-between shadow-[0_1px_3px_rgba(20,31,10,0.03)]"
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-1">
                  <div className="w-9 h-9 rounded-full bg-[#EAF5DE] text-[#2F7514] flex items-center justify-center shrink-0">
                    <HelpCircle className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-sans text-[13px] font-extrabold text-[#141F0A] leading-tight truncate">
                      Delivery assist
                    </p>
                    <p className="text-[10.5px] text-[#5A684C] mt-0.5 truncate">
                      Instructions &amp; slot
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#8C9C7B] shrink-0" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Cancelled Orders Assistance */}
          {isCancelled && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => openModal('refund')}
                className="bg-white rounded-[16px] border border-[#E3EBD7] p-3 text-left hover:bg-[#F8FAF4] active:scale-[0.98] transition-all cursor-pointer flex items-center justify-between shadow-[0_1px_3px_rgba(20,31,10,0.03)]"
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-1">
                  <div className="w-9 h-9 rounded-full bg-[#EAF5DE] text-[#2F7514] flex items-center justify-center shrink-0">
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-sans text-[13px] font-extrabold text-[#141F0A] leading-tight truncate">
                      Refund status
                    </p>
                    <p className="text-[10.5px] text-[#5A684C] mt-0.5 truncate">
                      Check reimbursement
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#8C9C7B] shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('categories')}
                className="bg-white rounded-[16px] border border-[#E3EBD7] p-3 text-left hover:bg-[#F8FAF4] active:scale-[0.98] transition-all cursor-pointer flex items-center justify-between shadow-[0_1px_3px_rgba(20,31,10,0.03)]"
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-1">
                  <div className="w-9 h-9 rounded-full bg-[#EAF5DE] text-[#2F7514] flex items-center justify-center shrink-0">
                    <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-sans text-[13px] font-extrabold text-[#141F0A] leading-tight truncate">
                      Reorder items
                    </p>
                    <p className="text-[10.5px] text-[#5A684C] mt-0.5 truncate">
                      Explore fresh produce
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#8C9C7B] shrink-0" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>

        {/* Section: Your requests */}
        <section aria-label="Your tracked requests" className="space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-4.5 rounded-full bg-[#2F7514]" aria-hidden="true" />
            <h2 className="font-sans text-[15.5px] min-[390px]:text-[16.5px] font-extrabold text-[#141F0A]">
              Your requests
            </h2>
          </div>

          <button
            id="help-card-track-requests"
            type="button"
            onClick={() => openModal('track_requests')}
            className="w-full bg-white rounded-[16px] border border-[#E3EBD7] p-3.5 flex items-center justify-between text-left hover:bg-[#F8FAF4] active:scale-[0.99] transition-all cursor-pointer shadow-[0_1px_3px_rgba(20,31,10,0.03)]"
          >
            <div className="flex items-center gap-3 min-w-0 pr-2">
              <div className="w-9 h-9 rounded-full bg-[#EAF5DE] text-[#2F7514] flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="font-sans text-[13.5px] font-extrabold text-[#141F0A] leading-tight truncate">
                  Track your requests
                </p>
                <p className="text-[11px] text-[#5A684C] mt-0.5 truncate">
                  {supportRequests.length > 0
                    ? `${supportRequests.length} request(s) on file \u2022 Check status`
                    : 'Check refund or replacement status'}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#8C9C7B] shrink-0" aria-hidden="true" />
          </button>
        </section>

        {/* Customer Support Banner: Need a little more help? */}
        <section
          aria-label="Customer support banner"
          className="relative rounded-[20px] bg-gradient-to-r from-[#EAF5DE] via-[#E3F2D5] to-[#DCF0CC] border border-[#CFE7BA] p-3.5 flex items-center justify-between gap-2 overflow-hidden shadow-[0_2px_8px_rgba(47,117,20,0.06)]"
        >
          <div className="relative z-10 flex flex-col items-start min-w-0 flex-1 pr-1">
            <h2 className="font-sans text-[15px] min-[390px]:text-[16px] font-extrabold text-[#141F0A] leading-tight">
              Need a little more help?
            </h2>

            <div className="mt-3 flex items-center gap-2">
              <button
                id="help-btn-whatsapp"
                type="button"
                onClick={handleWhatsApp}
                className="h-[34px] px-3.5 rounded-full bg-white border border-[#2F7514] text-[#1E520A] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#F2F8EA] active:scale-95 transition-all cursor-pointer shadow-sm"
              >
                <MessageCircle className="w-4 h-4 text-[#2F7514]" aria-hidden="true" />
                <span>WhatsApp</span>
              </button>

              <button
                id="help-btn-call-us"
                type="button"
                onClick={() => openModal('call_us')}
                className="h-[34px] px-3.5 rounded-full bg-white border border-[#2F7514] text-[#1E520A] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#F2F8EA] active:scale-95 transition-all cursor-pointer shadow-sm"
              >
                <Phone className="w-3.5 h-3.5 text-[#2F7514]" aria-hidden="true" />
                <span>Call us</span>
              </button>
            </div>
          </div>

          <div className="relative z-10 w-[110px] min-[390px]:w-[125px] shrink-0 flex items-center justify-end select-none">
            <img
              src="/assets/aistudio/greeno_support_rep.png"
              alt="greenO customer support representative"
              className="w-full h-auto max-h-[88px] object-contain drop-shadow-sm"
              loading="eager"
            />
          </div>
        </section>

        {/* Policy Link */}
        <div className="pt-1">
          <button
            id="help-link-policy"
            type="button"
            onClick={() => openModal('policy')}
            className="text-left cursor-pointer group"
          >
            <p className="font-sans text-xs font-bold text-[#2F7514] group-hover:underline inline-flex items-center gap-1">
              <span>Refund &amp; replacement policy</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </p>
            <p className="text-[11px] text-[#637352] mt-0.5">Eligibility varies by order.</p>
          </button>
        </div>
      </ScrollableScreen>

      {/* MODAL 1: Missing / Wrong Item Bottom Sheet */}
      {activeModal === 'missing_wrong' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Report Missing or Wrong Item"
          className="absolute inset-0 z-50 bg-[#18210B]/55 flex items-end justify-center animate-screen-enter"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-[480px] bg-white rounded-t-[24px] p-4 space-y-4 max-h-[88vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#EEF3E7]">
              <div>
                <h3 className="font-sans text-base font-extrabold text-[#141F0A]">
                  Missing or Wrong Item
                </h3>
                <p className="text-xs text-[#5B674F]">Order #{order.orderNumber}</p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="w-8 h-8 rounded-full bg-[#F5F9EE] flex items-center justify-center text-[#445236] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {formError && (
              <div className="p-2.5 rounded-xl bg-[#FDEAE8] text-[#D93829] text-xs font-semibold flex items-center gap-1.5">
                <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            {/* Select product */}
            <div>
              <label className="block text-xs font-bold text-[#455139] mb-1.5">
                Select affected product
              </label>
              <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                {order.items.map((item) => {
                  const isSelected = (currentSelectedItem?.productId ?? '') === item.productId;
                  return (
                    <button
                      key={item.productId}
                      type="button"
                      onClick={() => {
                        setSelectedProductId(item.productId);
                        setSelectedQuantity(1);
                        setFormError(null);
                      }}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#EAF5DE] border-[#2F7514] font-bold text-[#141F0A]'
                          : 'bg-[#FAFDF8] border-[#E5EFE0] text-[#334227]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-7 h-7 object-contain rounded"
                          />
                        ) : (
                          <Leaf className="w-4 h-4 text-[#2F7514]" />
                        )}
                        <span className="truncate">
                          {item.name} ({item.variantLabel}) &times; {item.quantity}
                        </span>
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-[#2F7514] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Subtype radio: Missing vs Wrong */}
            <div>
              <label className="block text-xs font-bold text-[#455139] mb-1.5">
                Issue classification
              </label>
              <div className="grid grid-cols-2 gap-2">
                {['Missing Item', 'Wrong Item Delivered'].map((type) => {
                  const sel = issueSubtype === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setIssueSubtype(type)}
                      className={`h-[36px] px-3 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                        sel
                          ? 'bg-[#2F7514] border-[#2F7514] text-white'
                          : 'bg-[#F5F9EE] border-[#DCE6D0] text-[#141F0A]'
                      }`}
                    >
                      {type}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Affected quantity */}
            {currentSelectedItem && (
              <div>
                <label className="block text-xs font-bold text-[#455139] mb-1">
                  Quantity affected (max: {currentSelectedItem.quantity})
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedQuantity((q) => Math.max(1, q - 1))}
                    disabled={selectedQuantity <= 1}
                    className="w-8 h-8 rounded-lg bg-[#F2F6ED] border border-[#DCE6D0] font-bold text-[#141F0A] disabled:opacity-40 cursor-pointer flex items-center justify-center"
                  >
                    -
                  </button>
                  <span className="text-xs font-extrabold tabular-nums">
                    {selectedQuantity} {currentSelectedItem.variantLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedQuantity((q) =>
                        Math.min(currentSelectedItem.quantity, q + 1)
                      )
                    }
                    disabled={selectedQuantity >= currentSelectedItem.quantity}
                    className="w-8 h-8 rounded-lg bg-[#F2F6ED] border border-[#DCE6D0] font-bold text-[#141F0A] disabled:opacity-40 cursor-pointer flex items-center justify-center"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {/* Notes */}
            <div>
              <label className="block text-xs font-bold text-[#455139] mb-1">
                Description / Notes (Optional)
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what was missing or incorrect..."
                rows={2}
                className="w-full bg-[#F7FAEC] border border-[#DCE7CC] rounded-xl p-2.5 text-xs text-[#141F0A] placeholder:text-[#7A886B] focus:outline-none focus:border-[#2F7514]"
              />
            </div>

            {/* Photo Attachment (Local selection) */}
            <div>
              <label className="block text-xs font-bold text-[#455139] mb-1">
                Attach photo (Optional)
              </label>
              <label className="min-h-[38px] px-3 rounded-xl border border-dashed border-[#B8CCA6] bg-[#FAFDF8] hover:bg-[#F2F8EA] flex items-center justify-center gap-2 text-xs font-semibold text-[#2F7514] cursor-pointer">
                <Camera className="w-4 h-4" aria-hidden="true" />
                <span>Upload picture of delivered box / items</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
              {attachedPhotoNames.length > 0 && (
                <p className="text-[11px] text-[#2F7514] mt-1 font-medium">
                  Attached: {attachedPhotoNames.join(', ')}
                </p>
              )}
            </div>

            <div className="p-2.5 rounded-xl bg-[#F3F8EC] text-[11px] text-[#455139] flex items-start gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#2F7514] shrink-0 mt-0.5" />
              <span>
                Support requests are logged for review by our operations team. No automatic
                refund is triggered without verification.
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleSubmitRequest('missing_wrong', 'Missing / Wrong Item')}
              className="w-full h-[42px] rounded-xl bg-[#2F7514] hover:bg-[#255E0F] text-white text-xs font-bold cursor-pointer shadow-sm transition-all"
            >
              Submit Support Request
            </button>
          </div>
        </div>
      )}

      {/* MODAL 2: Quality Issue Bottom Sheet */}
      {activeModal === 'quality_issue' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Report Quality Issue"
          className="absolute inset-0 z-50 bg-[#18210B]/55 flex items-end justify-center animate-screen-enter"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-[480px] bg-white rounded-t-[24px] p-4 space-y-4 max-h-[88vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#EEF3E7]">
              <div>
                <h3 className="font-sans text-base font-extrabold text-[#141F0A]">
                  Quality Issue
                </h3>
                <p className="text-xs text-[#5B674F]">Order #{order.orderNumber}</p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="w-8 h-8 rounded-full bg-[#F5F9EE] flex items-center justify-center text-[#445236] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {formError && (
              <div className="p-2.5 rounded-xl bg-[#FDEAE8] text-[#D93829] text-xs font-semibold flex items-center gap-1.5">
                <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            {/* Select product */}
            <div>
              <label className="block text-xs font-bold text-[#455139] mb-1.5">
                Select affected produce
              </label>
              <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                {order.items.map((item) => {
                  const isSelected = (currentSelectedItem?.productId ?? '') === item.productId;
                  return (
                    <button
                      key={item.productId}
                      type="button"
                      onClick={() => {
                        setSelectedProductId(item.productId);
                        setSelectedQuantity(1);
                        setFormError(null);
                      }}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#EAF5DE] border-[#2F7514] font-bold text-[#141F0A]'
                          : 'bg-[#FAFDF8] border-[#E5EFE0] text-[#334227]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-7 h-7 object-contain rounded"
                          />
                        ) : (
                          <Leaf className="w-4 h-4 text-[#2F7514]" />
                        )}
                        <span className="truncate">
                          {item.name} ({item.variantLabel})
                        </span>
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-[#2F7514] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quality reason options */}
            <div>
              <label className="block text-xs font-bold text-[#455139] mb-1.5">
                Issue reason
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  'Damaged produce',
                  'Spoiled produce',
                  'Poor freshness',
                  'Incorrect product quality',
                  'Packaging damage',
                  'Other issue',
                ].map((reason) => {
                  const sel = issueSubtype === reason;
                  return (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => setIssueSubtype(reason)}
                      className={`h-[34px] px-2.5 rounded-xl border text-[11px] font-bold text-left truncate cursor-pointer transition-colors ${
                        sel
                          ? 'bg-[#2F7514] border-[#2F7514] text-white'
                          : 'bg-[#F5F9EE] border-[#DCE6D0] text-[#141F0A]'
                      }`}
                    >
                      {reason}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-bold text-[#455139] mb-1">
                Describe the quality problem
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Please describe freshness, texture, or damage..."
                rows={2}
                className="w-full bg-[#F7FAEC] border border-[#DCE7CC] rounded-xl p-2.5 text-xs text-[#141F0A] placeholder:text-[#7A886B] focus:outline-none focus:border-[#2F7514]"
              />
            </div>

            {/* Photo Attachment */}
            <div>
              <label className="block text-xs font-bold text-[#455139] mb-1">
                Attach produce photo (Optional)
              </label>
              <label className="min-h-[38px] px-3 rounded-xl border border-dashed border-[#B8CCA6] bg-[#FAFDF8] hover:bg-[#F2F8EA] flex items-center justify-center gap-2 text-xs font-semibold text-[#2F7514] cursor-pointer">
                <Camera className="w-4 h-4" aria-hidden="true" />
                <span>Select photo from device</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
              {attachedPhotoNames.length > 0 && (
                <p className="text-[11px] text-[#2F7514] mt-1 font-medium">
                  Attached: {attachedPhotoNames.join(', ')}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleSubmitRequest('quality_issue', 'Quality Issue')}
              className="w-full h-[42px] rounded-xl bg-[#2F7514] hover:bg-[#255E0F] text-white text-xs font-bold cursor-pointer shadow-sm transition-all"
            >
              Submit Quality Report
            </button>
          </div>
        </div>
      )}

      {/* MODAL 3: Replacement Bottom Sheet */}
      {activeModal === 'replacement' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Request Replacement"
          className="absolute inset-0 z-50 bg-[#18210B]/55 flex items-end justify-center animate-screen-enter"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-[480px] bg-white rounded-t-[24px] p-4 space-y-4 max-h-[88vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#EEF3E7]">
              <div>
                <h3 className="font-sans text-base font-extrabold text-[#141F0A]">
                  Request Replacement
                </h3>
                <p className="text-xs text-[#5B674F]">Order #{order.orderNumber}</p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="w-8 h-8 rounded-full bg-[#F5F9EE] flex items-center justify-center text-[#445236] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {formError && (
              <div className="p-2.5 rounded-xl bg-[#FDEAE8] text-[#D93829] text-xs font-semibold flex items-center gap-1.5">
                <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#455139] mb-1.5">
                Select item to replace
              </label>
              <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                {order.items.map((item) => {
                  const isSelected = (currentSelectedItem?.productId ?? '') === item.productId;
                  return (
                    <button
                      key={item.productId}
                      type="button"
                      onClick={() => {
                        setSelectedProductId(item.productId);
                        setSelectedQuantity(1);
                        setFormError(null);
                      }}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#EAF5DE] border-[#2F7514] font-bold text-[#141F0A]'
                          : 'bg-[#FAFDF8] border-[#E5EFE0] text-[#334227]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-7 h-7 object-contain rounded"
                          />
                        ) : (
                          <Leaf className="w-4 h-4 text-[#2F7514]" />
                        )}
                        <span className="truncate">
                          {item.name} ({item.variantLabel})
                        </span>
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-[#2F7514] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {currentSelectedItem && (
              <div>
                <label className="block text-xs font-bold text-[#455139] mb-1">
                  Replacement quantity (max: {currentSelectedItem.quantity})
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedQuantity((q) => Math.max(1, q - 1))}
                    disabled={selectedQuantity <= 1}
                    className="w-8 h-8 rounded-lg bg-[#F2F6ED] border border-[#DCE6D0] font-bold text-[#141F0A] disabled:opacity-40 cursor-pointer flex items-center justify-center"
                  >
                    -
                  </button>
                  <span className="text-xs font-extrabold tabular-nums">
                    {selectedQuantity} {currentSelectedItem.variantLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedQuantity((q) =>
                        Math.min(currentSelectedItem.quantity, q + 1)
                      )
                    }
                    disabled={selectedQuantity >= currentSelectedItem.quantity}
                    className="w-8 h-8 rounded-lg bg-[#F2F6ED] border border-[#DCE6D0] font-bold text-[#141F0A] disabled:opacity-40 cursor-pointer flex items-center justify-center"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {/* Replacement Eligibility Rules Box */}
            <div className="p-3 rounded-xl bg-[#F4FAED] border border-[#D3E8BC] text-[11px] text-[#2C4F13] space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#2F7514]" />
                <span>greenO Replacement Policy</span>
              </p>
              <p className="leading-relaxed">
                Replacement requests submitted within 24 hours of delivery are reviewed by our
                Nagpur dispatch team. Replacement delivery is subject to produce harvest stock.
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleSubmitRequest('replacement', 'Replacement Request')}
              className="w-full h-[42px] rounded-xl bg-[#2F7514] hover:bg-[#255E0F] text-white text-xs font-bold cursor-pointer shadow-sm transition-all"
            >
              Submit Replacement for Review
            </button>
          </div>
        </div>
      )}

      {/* MODAL 4: Refund Bottom Sheet */}
      {activeModal === 'refund' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Request a Refund"
          className="absolute inset-0 z-50 bg-[#18210B]/55 flex items-end justify-center animate-screen-enter"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-[480px] bg-white rounded-t-[24px] p-4 space-y-4 max-h-[88vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#EEF3E7]">
              <div>
                <h3 className="font-sans text-base font-extrabold text-[#141F0A]">
                  Request Refund
                </h3>
                <p className="text-xs text-[#5B674F]">Order #{order.orderNumber}</p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="w-8 h-8 rounded-full bg-[#F5F9EE] flex items-center justify-center text-[#445236] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {formError && (
              <div className="p-2.5 rounded-xl bg-[#FDEAE8] text-[#D93829] text-xs font-semibold flex items-center gap-1.5">
                <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#455139] mb-1.5">
                Select item for refund
              </label>
              <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                {order.items.map((item) => {
                  const isSelected = (currentSelectedItem?.productId ?? '') === item.productId;
                  return (
                    <button
                      key={item.productId}
                      type="button"
                      onClick={() => {
                        setSelectedProductId(item.productId);
                        setSelectedQuantity(1);
                        setFormError(null);
                      }}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#EAF5DE] border-[#2F7514] font-bold text-[#141F0A]'
                          : 'bg-[#FAFDF8] border-[#E5EFE0] text-[#334227]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-7 h-7 object-contain rounded"
                          />
                        ) : (
                          <Leaf className="w-4 h-4 text-[#2F7514]" />
                        )}
                        <span className="truncate">
                          {item.name} ({item.variantLabel})
                        </span>
                      </div>
                      <span className="text-xs font-extrabold text-[#141F0A] tabular-nums shrink-0">
                        {formatInr(item.lineTotal)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Refund reason */}
            <div>
              <label className="block text-xs font-bold text-[#455139] mb-1.5">
                Refund reason
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  'Damaged upon delivery',
                  'Missing from box',
                  'Spoiled or stale',
                  'Incorrect item delivered',
                ].map((reason) => {
                  const sel = issueSubtype === reason;
                  return (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => setIssueSubtype(reason)}
                      className={`h-[34px] px-2.5 rounded-xl border text-[11px] font-bold text-left truncate cursor-pointer transition-colors ${
                        sel
                          ? 'bg-[#2F7514] border-[#2F7514] text-white'
                          : 'bg-[#F5F9EE] border-[#DCE6D0] text-[#141F0A]'
                      }`}
                    >
                      {reason}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity and Potential Refund Calculation */}
            {currentSelectedItem && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#455139]">
                    Quantity (max: {currentSelectedItem.quantity})
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedQuantity((q) => Math.max(1, q - 1))}
                      disabled={selectedQuantity <= 1}
                      className="w-7 h-7 rounded-lg bg-[#F2F6ED] border border-[#DCE6D0] font-bold text-[#141F0A] disabled:opacity-40 cursor-pointer flex items-center justify-center text-xs"
                    >
                      -
                    </button>
                    <span className="text-xs font-extrabold tabular-nums">
                      {selectedQuantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedQuantity((q) =>
                          Math.min(currentSelectedItem.quantity, q + 1)
                        )
                      }
                      disabled={selectedQuantity >= currentSelectedItem.quantity}
                      className="w-7 h-7 rounded-lg bg-[#F2F6ED] border border-[#DCE6D0] font-bold text-[#141F0A] disabled:opacity-40 cursor-pointer flex items-center justify-center text-xs"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Calculation box */}
                <div className="p-3 rounded-xl bg-[#EAF5DE] border border-[#C5DCAB] flex items-center justify-between">
                  <div>
                    <p className="text-[11.5px] font-bold text-[#184607]">
                      Estimated Refund Amount
                    </p>
                    <p className="text-[10px] text-[#486333]">
                      Based on purchase unit price ({formatInr(currentSelectedItem.lineTotal / currentSelectedItem.quantity)}/unit)
                    </p>
                  </div>
                  <span className="text-[15px] font-extrabold text-[#113C04] tabular-nums">
                    {formatInr(
                      (currentSelectedItem.lineTotal / currentSelectedItem.quantity) *
                        selectedQuantity
                    )}
                  </span>
                </div>
              </div>
            )}

            <div className="p-2.5 rounded-xl bg-[#F3F8EC] text-[11px] text-[#455139] leading-relaxed">
              Approved refunds are credited back to your original payment method (
              {order.paymentMethod}) within 3–5 business days. No money transfer occurs in demo
              mode.
            </div>

            <button
              type="button"
              onClick={() => handleSubmitRequest('refund', 'Refund Request')}
              className="w-full h-[42px] rounded-xl bg-[#2F7514] hover:bg-[#255E0F] text-white text-xs font-bold cursor-pointer shadow-sm transition-all"
            >
              Submit Refund Request for Review
            </button>
          </div>
        </div>
      )}

      {/* MODAL 5: Track Your Requests Bottom Sheet */}
      {activeModal === 'track_requests' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Track Your Requests"
          className="absolute inset-0 z-50 bg-[#18210B]/55 flex items-end justify-center animate-screen-enter"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-[480px] bg-white rounded-t-[24px] p-4 space-y-3.5 max-h-[85vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#EEF3E7]">
              <div>
                <h3 className="font-sans text-base font-extrabold text-[#141F0A]">
                  Track Requests
                </h3>
                <p className="text-xs text-[#5B674F]">Order #{order.orderNumber}</p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="w-8 h-8 rounded-full bg-[#F5F9EE] flex items-center justify-center text-[#445236] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Development Notice Tag */}
            <div className="p-2 rounded-lg bg-[#F7F9EE] border border-[#DEE7CE] text-[10.5px] font-semibold text-[#5B6B49] flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-[#2F7514] shrink-0" />
              <span>Simulated customer request log for development testing.</span>
            </div>

            {supportRequests.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#6E7D5D]">
                <Clock className="w-8 h-8 text-[#A0B091] mx-auto mb-2" />
                <p className="font-bold text-[#141F0A]">No requests logged yet</p>
                <p className="mt-1">
                  You have not submitted any missing, quality, or refund requests for this order.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {supportRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-3 rounded-xl bg-[#FAFDF8] border border-[#E3EDD6] space-y-1.5 shadow-[0_1px_2px_rgba(20,31,10,0.02)]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#141F0A]">
                        {req.id} &bull; {req.requestTypeLabel}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          req.status === 'Approved' || req.status === 'Refund Processed'
                            ? 'bg-[#D7EFC5] text-[#1B4E08]'
                            : req.status === 'Rejected'
                            ? 'bg-[#FCE8E6] text-[#D93829]'
                            : 'bg-[#FFF3D6] text-[#A66100]'
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>

                    <p className="text-[11px] font-medium text-[#4B5A3C]">
                      {req.affectedItems.map((i) => `${i.name} (${i.quantity} ${i.variantLabel})`).join(', ')}
                    </p>

                    {req.issueSubtype && (
                      <p className="text-[10.5px] text-[#556348]">
                        Reason: {req.issueSubtype}
                      </p>
                    )}

                    {req.description && (
                      <p className="text-[10.5px] text-[#697858] italic">
                        &ldquo;{req.description}&rdquo;
                      </p>
                    )}

                    <div className="flex items-center justify-between text-[10px] text-[#7A8A6A] pt-1 border-t border-[#EEF4E8]">
                      <span>{req.submittedAt}</span>
                      {req.estimatedRefundAmount && (
                        <span className="font-bold text-[#1B4E08]">
                          Est. Refund: {formatInr(req.estimatedRefundAmount)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 6: Call Us Bottom Sheet */}
      {activeModal === 'call_us' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Call greenO Support"
          className="absolute inset-0 z-50 bg-[#18210B]/55 flex items-end justify-center animate-screen-enter"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-[480px] bg-white rounded-t-[24px] p-4 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#EEF3E7]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#EAF5DE] text-[#2F7514] flex items-center justify-center">
                  <Phone className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-sans text-base font-extrabold text-[#141F0A]">
                    greenO Customer Care
                  </h3>
                  <p className="text-xs text-[#5B674F]">Nagpur Support Desk</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="w-8 h-8 rounded-full bg-[#F5F9EE] flex items-center justify-center text-[#445236] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F9FCF4] border border-[#DEE7CE] space-y-1.5">
              <p className="text-xs font-bold text-[#141F0A]">Direct Support Helpline</p>
              <p className="text-base font-extrabold text-[#2F7514] tracking-wide">
                +91 70304 29119
              </p>
              <p className="text-[11px] text-[#556348]">
                Operating Hours: 8:00 AM &ndash; 9:00 PM (Monday &ndash; Sunday)
              </p>
            </div>

            <a
              href="tel:+917030429119"
              className="w-full h-[42px] rounded-xl bg-[#2F7514] hover:bg-[#255E0F] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all"
            >
              <Phone className="w-4 h-4" />
              <span>Call Now</span>
            </a>
          </div>
        </div>
      )}

      {/* MODAL 7: Policy Modal */}
      {activeModal === 'policy' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Refund & Replacement Policy"
          className="absolute inset-0 z-50 bg-[#18210B]/55 flex items-end justify-center animate-screen-enter"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-[480px] bg-white rounded-t-[24px] p-4 space-y-3.5 max-h-[85vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#EEF3E7]">
              <div>
                <h3 className="font-sans text-base font-extrabold text-[#141F0A]">
                  Refund &amp; Replacement Policy
                </h3>
                <p className="text-xs text-[#5B674F]">greenO Quality Promise</p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="w-8 h-8 rounded-full bg-[#F5F9EE] flex items-center justify-center text-[#445236] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-[#334227] leading-relaxed">
              <div className="p-3 rounded-xl bg-[#F4FAED] border border-[#D5E8BC]">
                <p className="font-bold text-[#164906] mb-1">
                  100% Farm Fresh Guarantee
                </p>
                <p>
                  Every piece of produce is quality-inspected before dispatch. If something is
                  not right, report it through the Order Help center within the eligible window.
                </p>
              </div>

              <div>
                <h4 className="font-bold text-[#141F0A] mb-0.5">
                  1. Fresh Produce (Fruits &amp; Vegetables)
                </h4>
                <p className="text-[#556348]">
                  Report any freshness, spoilage, or weight discrepancies within 24 hours of delivery.
                  Photo verification helps our farm sourcing team improve quality.
                </p>
              </div>

              <div>
                <h4 className="font-bold text-[#141F0A] mb-0.5">
                  2. Ready-to-Cook (Cut Vegetables)
                </h4>
                <p className="text-[#556348]">
                  Cleaned and cut fresh daily without preservatives. Report packaging or freshness
                  concerns on the day of delivery.
                </p>
              </div>

              <div>
                <h4 className="font-bold text-[#141F0A] mb-0.5">
                  3. Fresh Floriculture &amp; Pooja Flowers
                </h4>
                <p className="text-[#556348]">
                  Dawn-harvested stems. Report issues within 12 hours of delivery for prompt replacement
                  or credit.
                </p>
              </div>

              <div>
                <h4 className="font-bold text-[#141F0A] mb-0.5">
                  4. Refunds &amp; Store Credit Timeline
                </h4>
                <p className="text-[#556348]">
                  Approved refunds are processed to your original payment method within 3–5 business
                  days. For Cash on Delivery orders, refunds are issued via UPI transfer.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={closeModal}
              className="w-full h-[40px] rounded-xl bg-[#2F7514] text-white text-xs font-bold cursor-pointer shadow-sm mt-2"
            >
              Close Policy
            </button>
          </div>
        </div>
      )}

      {/* MODAL 8: Active Order Cancellation */}
      {activeModal === 'cancel_order' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cancel Order"
          className="absolute inset-0 z-50 bg-[#18210B]/55 flex items-end justify-center animate-screen-enter"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-[480px] bg-white rounded-t-[24px] p-4 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#EEF3E7]">
              <div>
                <h3 className="font-sans text-base font-extrabold text-[#141F0A]">
                  Cancel Order #{order.orderNumber}
                </h3>
                <p className="text-xs text-[#5B674F]">Active Order Assistance</p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="w-8 h-8 rounded-full bg-[#F5F9EE] flex items-center justify-center text-[#445236] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[#FDEAE8] text-[#D93829] text-xs leading-relaxed space-y-1">
              <p className="font-bold">Cancellation Policy</p>
              <p>
                Orders can only be cancelled before they leave our local fulfilment centre. Once
                our delivery partner is out for delivery, cancellations are subject to manager review.
              </p>
            </div>

            <p className="text-xs text-[#455139]">
              To cancel this order immediately, please contact our support desk via WhatsApp or phone.
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleWhatsApp}
                className="flex-1 h-[42px] rounded-xl bg-[#2F7514] text-white text-xs font-bold cursor-pointer"
              >
                Chat on WhatsApp
              </button>
              <button
                type="button"
                onClick={() => openModal('call_us')}
                className="flex-1 h-[42px] rounded-xl border border-[#DCE6D0] bg-white text-[#141F0A] text-xs font-bold cursor-pointer"
              >
                Call Support
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 9: Delivery Assistance */}
      {activeModal === 'delivery_assist' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Delivery Assistance"
          className="absolute inset-0 z-50 bg-[#18210B]/55 flex items-end justify-center animate-screen-enter"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-[480px] bg-white rounded-t-[24px] p-4 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#EEF3E7]">
              <div>
                <h3 className="font-sans text-base font-extrabold text-[#141F0A]">
                  Delivery Assistance
                </h3>
                <p className="text-xs text-[#5B674F]">Order #{order.orderNumber}</p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="w-8 h-8 rounded-full bg-[#F5F9EE] flex items-center justify-center text-[#445236] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[#F4FAED] border border-[#D6E8C0] text-xs text-[#2B4B15] space-y-1">
              <p className="font-bold">Delivery Location &amp; Instructions</p>
              <p>{order.deliveryAddress}</p>
              <p className="font-semibold text-[#183B08] pt-1">
                Window: {order.deliveryWindow}
              </p>
            </div>

            <p className="text-xs text-[#455139]">
              Need to add gate instructions or update arrival time? Contact our delivery
              coordinator directly via WhatsApp.
            </p>

            <button
              type="button"
              onClick={handleWhatsApp}
              className="w-full h-[42px] rounded-xl bg-[#2F7514] text-white text-xs font-bold cursor-pointer"
            >
              Send Delivery Instructions on WhatsApp
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
