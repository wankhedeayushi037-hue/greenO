import { ChangeEvent, useRef, useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CateringUploadedFile } from '../../types/catering';
import { validateRequirementFile } from '../../utils/cateringStorage';

export const REQUIREMENT_ACCEPT_ATTR =
  '.xlsx,.xls,.csv,.pdf,.jpg,.jpeg,.png,.webp,image/*,application/pdf,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export function RequirementFileIcon({ kind }: { kind: CateringUploadedFile['kind'] }) {
  if (kind === 'excel') {
    return <FileSpreadsheet className="w-4 h-4 text-[#2F7514] shrink-0" aria-hidden="true" />;
  }
  if (kind === 'image') {
    return <ImageIcon className="w-4 h-4 text-[#2F7514] shrink-0" aria-hidden="true" />;
  }
  return <FileText className="w-4 h-4 text-[#2F7514] shrink-0" aria-hidden="true" />;
}

interface AttachedRequirementCardProps {
  file: CateringUploadedFile;
  onReplace: () => void;
  onRemove: () => void;
}

export function AttachedRequirementCard({
  file,
  onReplace,
  onRemove,
}: AttachedRequirementCardProps) {
  return (
    <div className="rounded-xl bg-[#F3F9EB] border border-[#CBE0B3] px-3 py-2 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <RequirementFileIcon kind={file.kind} />
        <div className="min-w-0">
          <p className="text-[12px] font-bold text-[#141F0A] truncate">
            {file.name}
          </p>
          <p className="text-[10.5px] text-[#4E5E3D]">
            {file.sizeLabel} &bull; Selected locally for demo review
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onReplace}
          aria-label="Replace requirement file"
          className="h-7 px-2 rounded-full bg-white border border-[#C6DAB0] text-[10.5px] font-bold text-[#1D520A] inline-flex items-center gap-1 cursor-pointer hover:bg-[#EFF7E4]"
        >
          <RefreshCw className="w-3 h-3" aria-hidden="true" />
          <span>Replace</span>
        </button>
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove requirement file"
          className="w-7 h-7 rounded-full flex items-center justify-center text-[#758462] hover:text-[#B42318] hover:bg-[#FEE4E2] cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

interface CateringRequirementUploadModalProps {
  isOpen: boolean;
  currentFile: CateringUploadedFile | null;
  onSelectFile: (file: CateringUploadedFile | null) => void;
  onContinueToQuote: () => void;
  onContinueToSupply: () => void;
  onClose: () => void;
}

export function CateringRequirementUploadModal({
  isOpen,
  currentFile,
  onSelectFile,
  onContinueToQuote,
  onContinueToSupply,
  onClose,
}: CateringRequirementUploadModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = validateRequirementFile(file);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setErrorMsg(null);
    onSelectFile(res.metadata);
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-end bg-[#141F0A]/55"
      role="dialog"
      aria-modal="true"
      aria-label="Upload Requirement List"
      onClick={onClose}
    >
      <div
        className="w-full max-h-[85%] rounded-t-[22px] bg-white border-t border-[#DCE6D0] shadow-2xl flex flex-col overflow-hidden pb-[max(14px,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 pt-3.5 pb-3 border-b border-[#EEF3E7] flex items-center justify-between gap-2">
          <div>
            <h2 className="font-sans text-[15.5px] font-extrabold text-[#141F0A]">
              Upload Requirement List
            </h2>
            <p className="text-[11px] text-[#556347]">
              Select an Excel (.xlsx, .xls, .csv), PDF, or image file (max 10 MB)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload dialog"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#4D5E33] hover:bg-[#F0F6E7] cursor-pointer"
          >
            <X className="w-4.5 h-4.5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 space-y-3 overflow-y-auto">
          <input
            ref={inputRef}
            id="catering-main-file-input"
            type="file"
            accept={REQUIREMENT_ACCEPT_ATTR}
            onChange={handleFileChange}
            className="sr-only"
          />

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="w-full rounded-2xl border-2 border-dashed border-[#A6CE7E] bg-[#F7FBF1] hover:bg-[#EFF7E4] px-4 py-5 flex flex-col items-center gap-1.5 text-center cursor-pointer transition-colors"
          >
            <Upload className="w-6 h-6 text-[#2F7514]" aria-hidden="true" />
            <span className="text-[13px] font-bold text-[#164A09]">
              {currentFile ? 'Choose a different file' : 'Choose Excel, PDF or Image'}
            </span>
            <span className="text-[11px] text-[#556347]">
              Stored locally in browser preview only — no server upload occurs
            </span>
          </button>

          {errorMsg && (
            <p role="alert" className="text-[11.5px] font-medium text-[#A6281F]">
              {errorMsg}
            </p>
          )}

          {currentFile && (
            <AttachedRequirementCard
              file={currentFile}
              onReplace={() => inputRef.current?.click()}
              onRemove={() => {
                setErrorMsg(null);
                onSelectFile(null);
              }}
            />
          )}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onContinueToQuote}
              className="h-10 rounded-full bg-gradient-to-r from-[#509A1E] to-[#26650E] text-white text-[12px] font-bold cursor-pointer"
            >
              Use in Request Quote
            </button>
            <button
              type="button"
              onClick={onContinueToSupply}
              className="h-10 rounded-full bg-white border border-[#2F7514] text-[#1A4D09] text-[12px] font-bold cursor-pointer"
            >
              Use in Regular Supply
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
