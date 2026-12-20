import { useEffect } from 'react';
import { Check, X } from 'lucide-react';
import {
  BulkFilterState,
  BulkMinQtyFilter,
  BulkPriceRangeFilter,
  BulkSortOption,
} from '../../types/bulkOrder';
import { ProductCategory } from '../../types/grocery';

export const DEFAULT_BULK_FILTERS: BulkFilterState = {
  priceRange: 'all',
  minQty: 'all',
  inStockOnly: false,
  packSize: 'all',
};

export const BULK_SORT_OPTIONS: Array<{ value: BulkSortOption; label: string }> = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'name-asc', label: 'Product Name (A–Z)' },
  { value: 'min-qty-asc', label: 'Minimum Order Quantity' },
];

const CATEGORIES: ProductCategory[] = ['All', 'Fruits', 'Vegetables', 'Flowers', 'Cut Veg'];

const PRICE_RANGES: Array<{ value: BulkPriceRangeFilter; label: string }> = [
  { value: 'all', label: 'All Prices' },
  { value: 'under-40', label: 'Under ₹40' },
  { value: '40-to-100', label: '₹40 – ₹100' },
  { value: 'above-100', label: 'Above ₹100' },
];

const MIN_QTY_OPTIONS: Array<{ value: BulkMinQtyFilter; label: string }> = [
  { value: 'all', label: 'Any Min. Qty' },
  { value: 'low', label: 'Up to 3 units' },
  { value: 'medium', label: '4 – 5 units' },
  { value: 'high', label: '6+ units' },
];

interface BulkFilterSheetProps {
  isOpen: boolean;
  activeCategory: ProductCategory;
  filters: BulkFilterState;
  packSizes: string[];
  onClose: () => void;
  onChangeCategory: (cat: ProductCategory) => void;
  onChangeFilters: (next: BulkFilterState) => void;
  onReset: () => void;
}

export function BulkFilterSheet({
  isOpen,
  activeCategory,
  filters,
  packSizes,
  onClose,
  onChangeCategory,
  onChangeFilters,
  onReset,
}: BulkFilterSheetProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="absolute inset-0 z-50 flex items-end bg-[#141F0A]/50 animate-screen-enter"
      role="dialog"
      aria-modal="true"
      aria-label="Filter bulk products"
      onClick={onClose}
    >
      <div
        className="w-full max-h-[82%] rounded-t-[22px] bg-white shadow-2xl flex flex-col overflow-hidden pb-[max(14px,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 pt-3 pb-2.5 border-b border-[#E7EEE0] flex items-center justify-between">
          <h2 className="text-[16px] font-bold text-[#141F0A]">Filter Products</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#4D5E33] hover:bg-[#F0F6E7] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-4">
          {/* Category */}
          <div>
            <p className="text-[12px] font-bold text-[#141F0A] mb-2">Category</p>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onChangeCategory(cat)}
                  className={`h-8 px-3 rounded-full text-[12px] font-semibold border transition-colors cursor-pointer ${
                    activeCategory === cat
                      ? 'bg-[#2F7514] text-white border-[#2F7514]'
                      : 'bg-white text-[#2A3A1B] border-[#DCE5D2]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Price Range */}
          <div>
            <p className="text-[12px] font-bold text-[#141F0A] mb-2">
              Unit Price Range
            </p>
            <div className="flex flex-wrap gap-2">
              {PRICE_RANGES.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    onChangeFilters({ ...filters, priceRange: opt.value })
                  }
                  className={`h-8 px-3 rounded-full text-[12px] font-semibold border transition-colors cursor-pointer ${
                    filters.priceRange === opt.value
                      ? 'bg-[#2F7514] text-white border-[#2F7514]'
                      : 'bg-white text-[#2A3A1B] border-[#DCE5D2]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Minimum Order Quantity */}
          <div>
            <p className="text-[12px] font-bold text-[#141F0A] mb-2">
              Minimum Order Quantity
            </p>
            <div className="flex flex-wrap gap-2">
              {MIN_QTY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, minQty: opt.value })}
                  className={`h-8 px-3 rounded-full text-[12px] font-semibold border transition-colors cursor-pointer ${
                    filters.minQty === opt.value
                      ? 'bg-[#2F7514] text-white border-[#2F7514]'
                      : 'bg-white text-[#2A3A1B] border-[#DCE5D2]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Pack Size */}
          <div>
            <p className="text-[12px] font-bold text-[#141F0A] mb-2">
              Bulk Pack Format
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onChangeFilters({ ...filters, packSize: 'all' })}
                className={`h-8 px-3 rounded-full text-[11.5px] font-semibold border transition-colors cursor-pointer ${
                  filters.packSize === 'all'
                    ? 'bg-[#2F7514] text-white border-[#2F7514]'
                    : 'bg-white text-[#2A3A1B] border-[#DCE5D2]'
                }`}
              >
                All Formats
              </button>
              {packSizes.map((pack) => (
                <button
                  key={pack}
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, packSize: pack })}
                  className={`h-8 px-3 rounded-full text-[11.5px] font-semibold border transition-colors cursor-pointer ${
                    filters.packSize === pack
                      ? 'bg-[#2F7514] text-white border-[#2F7514]'
                      : 'bg-white text-[#2A3A1B] border-[#DCE5D2]'
                  }`}
                >
                  {pack}
                </button>
              ))}
            </div>
          </div>

          {/* Stock Toggle */}
          <label className="flex items-center justify-between rounded-xl border border-[#E0E9D5] bg-[#F8FBF4] px-3 py-2.5 cursor-pointer">
            <span className="text-[12.5px] font-semibold text-[#141F0A]">
              In Stock Only
            </span>
            <input
              type="checkbox"
              checked={filters.inStockOnly}
              onChange={(e) =>
                onChangeFilters({ ...filters, inStockOnly: e.target.checked })
              }
              className="w-4 h-4 accent-[#2F7514]"
            />
          </label>
        </div>

        <div className="px-4 pt-3 border-t border-[#E7EEE0] flex items-center gap-2.5">
          <button
            type="button"
            onClick={onReset}
            className="flex-1 h-11 rounded-full border border-[#C9DEC0] bg-white text-[13px] font-bold text-[#2F7514] cursor-pointer"
          >
            Reset All
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-[1.5] h-11 rounded-full bg-gradient-to-r from-[#509A1E] to-[#26650E] text-[13px] font-bold text-white cursor-pointer"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </div>
  );
}

interface BulkSortSheetProps {
  isOpen: boolean;
  sortBy: BulkSortOption;
  hasMixedUnits: boolean;
  onClose: () => void;
  onSelectSort: (sort: BulkSortOption) => void;
}

export function BulkSortSheet({
  isOpen,
  sortBy,
  hasMixedUnits,
  onClose,
  onSelectSort,
}: BulkSortSheetProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="absolute inset-0 z-50 flex items-end bg-[#141F0A]/50 animate-screen-enter"
      role="dialog"
      aria-modal="true"
      aria-label="Sort bulk products"
      onClick={onClose}
    >
      <div
        className="w-full rounded-t-[22px] bg-white shadow-2xl overflow-hidden pb-[max(14px,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 pt-3 pb-2.5 border-b border-[#E7EEE0] flex items-center justify-between">
          <h2 className="text-[16px] font-bold text-[#141F0A]">Sort By</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sort options"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#4D5E33] hover:bg-[#F0F6E7] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-3 space-y-1">
          {BULK_SORT_OPTIONS.map((opt) => {
            const active = sortBy === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onSelectSort(opt.value);
                  onClose();
                }}
                className={`w-full h-11 px-3.5 rounded-xl flex items-center justify-between text-[13.5px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EEF7E2] text-[#1A4D09] font-bold'
                    : 'bg-white text-[#233116] font-medium hover:bg-[#F7FAF2]'
                }`}
              >
                <span>{opt.label}</span>
                {active && <Check className="w-4 h-4 text-[#2F7514]" aria-hidden="true" />}
              </button>
            );
          })}
          {hasMixedUnits &&
            (sortBy === 'price-asc' ||
              sortBy === 'price-desc' ||
              sortBy === 'min-qty-asc') && (
              <p className="px-3.5 pt-2 pb-1 text-[10.5px] text-[#5B684B] leading-snug">
                Mixed units active — items are grouped by unit (kg, pack, dozen, bunch,
                bouquet, pc) before comparing prices or minimum quantities.
              </p>
            )}
        </div>
      </div>
    </div>
  );
}
