import { QRCodeSVG } from 'qrcode.react';
import { Printer, X, MapPin, ShieldCheck } from 'lucide-react';
import type { MissingReport } from '../types';
import { SmartImage } from './SmartImage';

interface PosterModalProps {
  report: MissingReport;
  onClose: () => void;
}

export function PosterModal({ report, onClose }: PosterModalProps) {
  const shareUrl = `${window.location.origin}/?report=${encodeURIComponent(report.id)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#182124] border border-[#E5DFD5] dark:border-[#2A373B] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="no-print flex items-center justify-between px-6 py-4 border-b border-[#E5DFD5] dark:border-[#2A373B]">
          <div>
            <h3 className="text-base font-semibold text-[#182124] dark:text-[#F4F1EC]">
              Lost Pet Poster Generator
            </h3>
            <p className="text-xs text-[#5A6569] dark:text-[#A3B1B5]">
              Privacy-safe printable flyer with scannable QR link
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close poster"
            className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center hover:bg-[#FAF7F2] dark:hover:bg-[#222D31] text-[#182124] dark:text-[#F4F1EC] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Poster Surface */}
        <div className="p-6 bg-[#FAF7F2] text-[#182124]">
          <div className="rounded-2xl bg-white border-2 border-[#EA580C] overflow-hidden">
            <div className="bg-[#EA580C] text-white text-center py-4 px-5">
              <div className="text-xs font-semibold tracking-widest opacity-90">
                COMMUNITY PET ALERT · {report.id}
              </div>
              <h2 className="text-3xl font-bold mt-1 tracking-tight">
                Missing: {report.petName}
              </h2>
            </div>

            <div className="p-5 space-y-4">
              <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#EFEAE1]">
                <SmartImage src={report.photoUrl} alt={report.petName} />
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm border-b border-[#E5DFD5] pb-4">
                <div>
                  <div className="text-xs text-[#5A6569]">Species &amp; Breed</div>
                  <div className="font-semibold">{report.species} · {report.breed}</div>
                </div>
                <div>
                  <div className="text-xs text-[#5A6569]">Color &amp; Gender</div>
                  <div className="font-semibold">{report.color} · {report.gender}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-xs text-[#5A6569] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#EA580C]" /> Last Seen
                  </div>
                  <div className="font-semibold">
                    {report.lastSeenArea} · {report.lastSeenDate}
                  </div>
                </div>
              </div>

              <p className="text-sm text-[#394448] leading-relaxed">
                {report.identifyingMarks}
              </p>

              {report.reward && (
                <div className="text-sm font-semibold text-[#EA580C]">
                  {report.reward}
                </div>
              )}

              <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#E5DFD5]">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-[#0F766E] flex items-center gap-1">
                    <ShieldCheck className="w-4 h-4" /> Scan to submit a sighting
                  </div>
                  <div className="text-xs text-[#5A6569] leading-snug max-w-[230px]">
                    Contact is securely routed through PawAlert to protect owner privacy.
                  </div>
                  <div className="text-[11px] font-mono text-[#5A6569]">
                    Ref: {report.id}
                  </div>
                </div>
                <div className="p-2 bg-white rounded-xl border border-[#E5DFD5] shrink-0">
                  <QRCodeSVG value={shareUrl} size={76} fgColor="#182124" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="no-print flex items-center justify-end gap-3 px-6 py-4 border-t border-[#E5DFD5] dark:border-[#2A373B]">
          <button
            onClick={onClose}
            className="min-h-[42px] px-4 rounded-xl text-sm font-medium text-[#5A6569] dark:text-[#A3B1B5] hover:bg-[#FAF7F2] dark:hover:bg-[#222D31] cursor-pointer"
          >
            Close
          </button>
          <button
            onClick={() => window.print()}
            className="min-h-[42px] px-5 rounded-xl text-sm font-semibold bg-[#0F766E] hover:bg-[#0D625C] text-white inline-flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print or Save PDF
          </button>
        </div>
      </div>
    </div>
  );
}
