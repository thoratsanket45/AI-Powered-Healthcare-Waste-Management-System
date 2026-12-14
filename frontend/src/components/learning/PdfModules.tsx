import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../contexts/StoreContext';
import { PdfModule } from '../../types/learning';
import { ArrowLeft, CheckCircle2, FileText, ExternalLink } from 'lucide-react';

const PdfModules: React.FC = () => {
  const {
    pdfModules,
    completePdf,
    getPdfProgress,
    initializePdfModules
  } = useStore();

  useEffect(() => {
    const modules: PdfModule[] = [
      { moduleNumber: 1, title: 'Definition, Sources and Characteristics of Healthcare Waste', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-1--definitions-sources-and-characteristics-of-hc-waste.pdf?sfvrsn=1086c03f_4' },
      { moduleNumber: 2, title: 'Health and Environmental Impacts of Healthcare Waste', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-2-health-and-environmental-impacts-of-hc-waste.pdf?sfvrsn=d0c6a7c9_4' },
      { moduleNumber: 3, title: 'International and National HCWM Laws – Legislative, Regulatory and Policy Aspects', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-3---international-and-national-hcwm-laws.pdf?sfvrsn=c2b58bab_4' },
      { moduleNumber: 4, title: 'National Healthcare Waste Management Planning', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-4---national-hcw-management-planning.pdf?sfvrsn=a4b3c48d_4' },
      { moduleNumber: 5, title: 'HCWM Planning in a Healthcare Facility', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-5---hcwm-planning-in-a-health-care-facility.pdf?sfvrsn=9761e19a_4' },
      { moduleNumber: 6, title: 'Occupational Health and Safety', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-6---occupational-health-and-safety.pdf?sfvrsn=aa8e8e44_4' },
      { moduleNumber: 7, title: 'Walkthrough of a Healthcare Facility', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-7---walkthrough-of-a-health-care-facility.pdf?sfvrsn=2796879d_4' },
      { moduleNumber: 8, title: 'Walkthrough of a Healthcare Waste Treatment Facility', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-8---walkthrough-of-a-health-care-waste-treatment-facility.pdf?sfvrsn=8b467a58_4' },
      { moduleNumber: 9, title: 'Classification of Healthcare Waste', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-9---classification-of-health-care-waste.pdf?sfvrsn=dd5e4e84_4' },
      { moduleNumber: 10, title: 'SEGREGATION OF HEALTHCARE WASTE', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-9-and-10---student-guide.pdf?sfvrsn=7574f4c6_4' },
      { moduleNumber: 11, title: 'Healthcare Waste Minimization', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-11---classification-of-health-care-waste.pdf?sfvrsn=ee9ab82d_5' },
      { moduleNumber: 12, title: 'Labeling, Handling and Collection of Healthcare Waste', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-12---labeling-handling-and-collection-of-health-care-waste.pdf?sfvrsn=d8183fcd_2' },
      { moduleNumber: 13, title: 'ON-SITE TRANSPORT AND STORAGE OF HEALTHCARE WASTES', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-13---instructor-s-guide---onsite-transport-and-storage-of-health-care-waste.pdf?sfvrsn=9432aaff_2' },
      { moduleNumber: 14, title: 'Off-site Transport and Storage of Healthcare Waste', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-14---off-site-transport-and-storage-of-health-care-waste.pdf?sfvrsn=db4f438a_2' },
      { moduleNumber: 15, title: 'Non-Incineration Treatment and Disposal of Healthcare Waste', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-15---non-incineration-treatment-and-disposal-of-health-care-waste.pdf?sfvrsn=7c7132d8_2' },
      { moduleNumber: 16, title: 'Incineration of Healthcare Waste and the Stockholm Convention Guidelines', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-16---incineration-of-health-care-waste-and-the-stockholm-convention-guidelines.pdf?sfvrsn=9e98d5c2_2' },
      { moduleNumber: 17, title: 'Management of Specific Infectious Wastes', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-18---management-of-chemical-cytotoxic-pharmaceutical-and-radioactive-wastes.pdf?sfvrsn=c2ac154f_2' },
      { moduleNumber: 18, title: 'Management of Chemical, Cytotoxic, Pharmaceutical and Radioactive Wastes', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-18---management-of-chemical-cytotoxic-pharmaceutical-and-radioactive-wastes.pdf?sfvrsn=c2ac154f_2' },
      { moduleNumber: 19, title: 'Rationale for Mercury-Free Health Care', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-19---rationale-for-mercury-free-health-care.pdf?sfvrsn=cfcc6b28_2' },
      { moduleNumber: 20, title: 'Management and Storage of Mercury Waste', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-20---management-and-storage-of-mercury-waste.pdf?sfvrsn=f1aeb810_2' },
      { moduleNumber: 21, title: 'Non-Mercury Alternatives', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-21---non-mercury-alternatives.pdf?sfvrsn=1c2426fb_2' },
      { moduleNumber: 22, title: 'Contingency Planning and Emergency Response to Healthcare Waste Spill', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-22---contingenca-planing-and-emergency-response-to-health-care-waste-spills.pdf?sfvrsn=2bf8e26_2' },
      { moduleNumber: 23, title: 'Sustainable Development Goals and Health', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-22---contingenca-planing-and-emergency-response-to-health-care-waste-spills.pdf?sfvrsn=2bf8e26_2' },
      { moduleNumber: 24, title: 'Institutionalization of HCWM – Organization, Training, Financing and Quality Improvement', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-24---institutionalization-of-hcwm---organizations-training-financing-and-quality-improvement.pdf?sfvrsn=8a412e94_2' },
      { moduleNumber: 25, title: 'Hospital Hygiene, Infection Control and Healthcare Waste Management', pdfUrl: 'https://cdn.who.int/media/docs/default-source/wash-documents/wash-in-hcf/training-modules-in-health-care-waste-management/module-25---hospital-hygiene-infection-control-and-health-care-waste-management.pdf?sfvrsn=fc978af7_2' },
    ];
    initializePdfModules(modules);
  }, [initializePdfModules]);

  const { completed, total, percentage } = getPdfProgress();

  const handleModuleClick = (index: number) => {
    window.open(pdfModules.modules[index].pdfUrl, '_blank');
    completePdf(index);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link
        to="/learning"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Learning Dashboard
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          WHO Training PDF Modules
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Open each WHO reference document to review and mark it as completed.
        </p>

        <div className="mt-5">
          <div className="flex justify-between items-center mb-1.5 text-xs font-semibold text-slate-600">
            <span>Completed {completed}/{total} modules</span>
            <span className="text-sky-700 tabular-nums">{percentage}%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-gradient-to-r from-sky-500 to-indigo-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {pdfModules.modules.map((mod, index) => {
          const isCompleted = !!pdfModules.completed[index];
          return (
            <div
              key={index}
              onClick={() => handleModuleClick(index)}
              className={`group flex items-center justify-between gap-4 p-4 rounded-xl border bg-white cursor-pointer transition-all hover:shadow-sm ${
                isCompleted ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200/80 hover:border-sky-300'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <div
                  className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isCompleted ? 'bg-emerald-100 text-emerald-700' : 'bg-sky-50 text-sky-600'
                  }`}
                >
                  {isCompleted ? <CheckCircle2 className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
                </div>
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Module {mod.moduleNumber}
                  </span>
                  <p className="text-sm sm:text-base font-semibold text-slate-800 group-hover:text-sky-700 transition-colors">
                    {mod.title}
                  </p>
                </div>
              </div>

              <ExternalLink className="h-4 w-4 text-slate-400 group-hover:text-sky-600 shrink-0" />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PdfModules;
