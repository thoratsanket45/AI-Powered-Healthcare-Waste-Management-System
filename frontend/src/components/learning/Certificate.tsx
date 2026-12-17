import React, { useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../contexts/StoreContext';
import { useAuth } from '../../contexts/AuthContext';
import { Download, ArrowLeft, Award, Lock } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { Button } from '@/components/ui/button';
import certificateBg from '../../../public/certificate.jpg';

const Certificate: React.FC = () => {
  const { getOverallProgress, getVideoProgress, getPdfProgress, quizScore } = useStore();
  const { user } = useAuth();
  const overallProgress = getOverallProgress();
  const videoProgress = getVideoProgress();
  const pdfProgress = getPdfProgress();

  const allVideosCompleted = videoProgress.total > 0 && videoProgress.completed >= videoProgress.total;
  const allPdfsCompleted = pdfProgress.total > 0 && pdfProgress.completed >= pdfProgress.total;
  const unlocked = allVideosCompleted && allPdfsCompleted;

  const [downloadAttempted, setDownloadAttempted] = React.useState(false);

  const handleDownloadCertificate = useCallback(() => {
    if (!unlocked) return;
    const fullName = user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '';
    const userName = fullName || "Healthcare Professional";
    const imgUrl = certificateBg;

    const img = new Image();
    img.src = imgUrl;

    img.onload = () => {
      const doc = new jsPDF({
        orientation: "landscape",
        unit: "px",
        format: [img.width, img.height],
      });

      doc.addImage(img, "JPEG", 0, 0, img.width, img.height);

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(32);
      doc.setTextColor("#4a2f1f");

      doc.text(userName, img.width / 2, 440, { align: "center" });

      doc.save("certificate.pdf");
    };
  }, [user, unlocked]);

  useEffect(() => {
    if (unlocked && !downloadAttempted) {
      handleDownloadCertificate();
      setDownloadAttempted(true);
    }
  }, [unlocked, downloadAttempted, handleDownloadCertificate]);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link
        to="/learning"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Learning Dashboard
      </Link>

      <div className="card-elevated p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Certification Status</h1>
          <p className="text-sm text-slate-500 mt-1">
            Videos: {videoProgress.completed}/{videoProgress.total} • PDFs: {pdfProgress.completed}/{pdfProgress.total} • Overall: {overallProgress.completed}/{overallProgress.total} ({overallProgress.percentage}%) • Quiz Score: {quizScore}%
          </p>
        </div>

        <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
          <div
            className="bg-gradient-to-r from-teal-500 to-emerald-500 h-full rounded-full transition-all duration-500"
            style={{ width: `${overallProgress.percentage}%` }}
          />
        </div>

        <div
          className={`border rounded-2xl p-6 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            unlocked
              ? 'border-emerald-200 bg-emerald-50/50'
              : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-4">
            <div
              className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 ${
                unlocked
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-slate-200 text-slate-500'
              }`}
            >
              {unlocked ? <Award className="h-6 w-6" /> : <Lock className="h-6 w-6" />}
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Course Completion Certificate</h3>
              <p className="text-sm text-slate-600 mt-0.5">
                {unlocked
                  ? 'Congratulations! You have completed all video and PDF modules. Your certificate is ready.'
                  : `Complete all video and PDF modules (100%) to unlock your certificate.`}
              </p>
            </div>
          </div>

          <Button
            onClick={handleDownloadCertificate}
            disabled={!unlocked}
            className={`rounded-xl font-semibold shrink-0 ${
              unlocked
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : ''
            }`}
          >
            <Download className="h-4 w-4 mr-2" />
            Download PDF
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Certificate;
