import React from 'react';
import { useAuth } from '../../context/AuthContext';

/**
 * Official school letterhead shown automatically at the top of every PDF / print page.
 */
export const PrintHeader = () => {
  const { user } = useAuth();
  const printedOn = new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <div className="hidden print:block mb-4 pb-3 border-b-2 border-slate-900 text-slate-900">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            src="/school-logo.png"
            alt="Vidyamandir Rajapur"
            className="w-14 h-14 object-contain shrink-0"
          />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
              क्रांतिवीर व्ही. एन. नाईक शिक्षण प्रसारक संस्था संचलित
            </p>
            <h1 className="text-lg font-black leading-tight text-slate-900">
              माध्यमिक व उच्च माध्यमिक विद्यामंदिर, राजापूर
            </h1>
            <p className="text-[11px] font-semibold text-slate-700">
              Secondary &amp; Higher Secondary Vidyamandir, Rajapur
            </p>
          </div>
        </div>

        <div className="text-right text-[10px] leading-snug text-slate-700 shrink-0">
          <p className="font-bold text-slate-900">शैक्षणिक वर्ष: 2026-2027</p>
          <p>दिनांक / Date: {printedOn}</p>
          {user?.name && <p>मुद्रक / By: {user.name}</p>}
        </div>
      </div>
    </div>
  );
};

/**
 * Official signature block shown automatically at the bottom of every PDF / print page.
 */
export const PrintFooter = () => {
  return (
    <div className="hidden print:block mt-8 pt-6 border-t border-slate-300 print-avoid-break text-slate-900">
      <div className="grid grid-cols-3 gap-8 text-center text-[11px] font-bold">
        <div className="pt-8">
          <div className="border-t border-slate-600 pt-1.5">तयार करणार (Prepared By)</div>
        </div>
        <div className="pt-8">
          <div className="border-t border-slate-600 pt-1.5">पर्यवेक्षक (Supervisor)</div>
        </div>
        <div className="pt-8">
          <div className="border-t border-slate-600 pt-1.5">प्राचार्य (Principal &amp; Stamp)</div>
        </div>
      </div>
      <p className="text-[9px] text-center text-slate-500 mt-4">
        Official School Report • Vidyamandir Rajapur Digital Management Portal
      </p>
    </div>
  );
};
