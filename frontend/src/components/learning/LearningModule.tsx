import React from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import Layout from '../Layout';
import VideoModules from './VideoModules';
import PdfModules from './PdfModules';
import Quiz from './Quiz';
import Certificate from './Certificate';
import { useStore } from '../../contexts/StoreContext';
import { Video, FileText, Award, ArrowRight, GraduationCap, CheckCircle2 } from 'lucide-react';

const LearningModule: React.FC = () => {
  const { getVideoProgress, getPdfProgress, getOverallProgress, quizScore } = useStore();

  const videoProgress = getVideoProgress();
  const pdfProgress = getPdfProgress();
  const overallProgress = getOverallProgress();

  const modules = [
    {
      title: 'Video Modules',
      description: `Completed ${videoProgress.completed} of ${videoProgress.total} videos`,
      path: '/learning/videos',
      icon: Video,
      percentage: videoProgress.percentage,
      accent: 'text-teal-600 bg-teal-50 border-teal-100',
      barColor: 'from-teal-500 to-emerald-500',
    },
    {
      title: 'WHO PDF Modules',
      description: `Completed ${pdfProgress.completed} of ${pdfProgress.total} PDFs`,
      path: '/learning/pdfs',
      icon: FileText,
      percentage: pdfProgress.percentage,
      accent: 'text-sky-600 bg-sky-50 border-sky-100',
      barColor: 'from-sky-500 to-indigo-500',
    },
  ];

  return (
    <Layout title="Training & Certification">
      <Routes>
        <Route
          path="/"
          element={
            <div className="max-w-5xl mx-auto space-y-8">
              {/* Header */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold mb-2 border border-teal-200/70">
                    <GraduationCap className="h-3.5 w-3.5" />
                    WHO & BMW Compliance Curriculum
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                    Learning Dashboard
                  </h1>
                  <p className="text-sm text-slate-500 mt-1">
                    Complete all video and PDF modules, then pass the final quiz to earn your certificate.
                  </p>
                </div>
              </div>

              {/* Overall Progress */}
              <div className="card-elevated p-6">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Overall Course Progress</h2>
                    <p className="text-xs text-slate-500">
                      Completed {overallProgress.completed} of {overallProgress.total} modules
                    </p>
                  </div>
                  <span className="text-2xl font-bold text-teal-600 tabular-nums">
                    {overallProgress.percentage}%
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-teal-500 to-emerald-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${overallProgress.percentage}%` }}
                  />
                </div>
              </div>

              {/* Module Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {modules.map((module, idx) => {
                  const Icon = module.icon;
                  return (
                    <Link
                      key={idx}
                      to={module.path}
                      className="card-elevated p-6 hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md group flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <div className={`h-12 w-12 rounded-xl border flex items-center justify-center ${module.accent}`}>
                            <Icon className="h-6 w-6" />
                          </div>
                          <ArrowRight className="h-5 w-5 text-slate-400 group-hover:text-teal-600 group-hover:translate-x-0.5 transition-all" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900">{module.title}</h3>
                        <p className="text-sm text-slate-500 mt-1">{module.description}</p>
                      </div>

                      <div className="mt-6">
                        <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1.5">
                          <span>Progress</span>
                          <span className="tabular-nums">{module.percentage}%</span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                          <div
                            className={`bg-gradient-to-r ${module.barColor} h-full rounded-full transition-all duration-500`}
                            style={{ width: `${module.percentage}%` }}
                          />
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* Certificate & Final Quiz Unlock (strictly requires ALL videos AND ALL PDFs) */}
              {videoProgress.total > 0 &&
                videoProgress.completed >= videoProgress.total &&
                pdfProgress.total > 0 &&
                pdfProgress.completed >= pdfProgress.total && (
                <div className="space-y-4">
                  <div className="card-elevated p-6 border-emerald-200 bg-emerald-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="h-12 w-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="h-6 w-6" />
                      </div>
                      <div>
                        <h2 className="text-lg font-bold text-slate-900">Course Completion Certificate Unlocked!</h2>
                        <p className="text-sm text-slate-600 mt-0.5">
                          You have completed all video and PDF modules. Generate and download your certificate now.
                        </p>
                      </div>
                    </div>
                    <Link
                      to="/learning/certificate"
                      className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm shrink-0"
                    >
                      Generate Certificate
                      <ArrowRight className="h-4 w-4 ml-1.5" />
                    </Link>
                  </div>

                  <div className="card-elevated p-6 border-teal-200 bg-teal-50/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="h-12 w-12 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                        <Award className="h-6 w-6" />
                      </div>
                      <div>
                        <h2 className="text-lg font-bold text-slate-900">Final Assessment Quiz</h2>
                        <p className="text-sm text-slate-600 mt-0.5">
                          {quizScore > 0
                            ? `Your latest quiz score: ${quizScore}%`
                            : 'Test your knowledge with the optional final assessment quiz.'}
                        </p>
                      </div>
                    </div>
                    <Link
                      to="/learning/quiz"
                      className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm shrink-0"
                    >
                      {quizScore > 0 ? 'Retake Quiz' : 'Start Quiz'}
                      <ArrowRight className="h-4 w-4 ml-1.5" />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          }
        />
        <Route path="/videos" element={<VideoModules />} />
        <Route path="/pdfs" element={<PdfModules />} />
        <Route path="/quiz" element={<Quiz />} />
        <Route path="/certificate" element={<Certificate />} />
      </Routes>
    </Layout>
  );
};

export default LearningModule;
