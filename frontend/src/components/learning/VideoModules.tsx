import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Play, ArrowLeft } from 'lucide-react';
import { useStore } from '../../contexts/StoreContext';
import { VideoModule } from '../../types/learning';

const VideoModules: React.FC = () => {
  const {
    videoModules,
    completeVideo,
    getVideoProgress,
    initializeVideoModules
  } = useStore();

  useEffect(() => {
    const videos: VideoModule[] = [
      { id: 'N1FeTxiXcgI', title: 'Introduction to Healthcare Waste Management' },
      { id: 'ywqMGf_9irI', title: 'Types of Healthcare Waste' },
      { id: 'VGYCNG-vanE', title: 'Segregation of Waste at Source' },
      { id: 'o8apda1gZOI', title: 'Storage and Transportation' },
      { id: 'j8Jc0WUHfrU', title: 'Waste Treatment Techniques' },
      { id: '1-GPE0kOqH4', title: 'Training & Awareness Summary' },
    ];
    initializeVideoModules(videos);
  }, [initializeVideoModules]);

  const { completed, total, percentage } = getVideoProgress();

  const handleVideoClick = (index: number) => {
    window.open(`https://www.youtube.com/watch?v=${videoModules.videos[index].id}`, '_blank');
    completeVideo(index);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <Link
        to="/learning"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Learning Dashboard
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Healthcare Waste Management Video Course
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Watch each module to mark it completed and advance toward certification.
        </p>

        <div className="mt-5">
          <div className="flex justify-between items-center mb-1.5 text-xs font-semibold text-slate-600">
            <span>Completed {completed} of {total} videos</span>
            <span className="text-teal-700 tabular-nums">{percentage}%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-gradient-to-r from-teal-500 to-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {videoModules.videos.map((video, index) => {
          const thumbnailUrl = `https://img.youtube.com/vi/${video.id}/mqdefault.jpg`;
          const isCompleted = !!videoModules.completed[index];

          return (
            <div
              key={video.id}
              onClick={() => handleVideoClick(index)}
              className={`group card-elevated overflow-hidden cursor-pointer hover:-translate-y-0.5 hover:shadow-md ${
                isCompleted ? 'border-emerald-300' : 'hover:border-teal-300'
              }`}
            >
              <div className="relative h-48 overflow-hidden bg-slate-900">
                <img
                  src={thumbnailUrl}
                  alt={video.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-95"
                />
                <div className="absolute inset-0 bg-slate-900/20 group-hover:bg-slate-900/35 transition-colors flex items-center justify-center">
                  <div className="h-12 w-12 rounded-full bg-white/95 text-teal-700 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                    <Play className="h-5 w-5 fill-current ml-0.5" />
                  </div>
                </div>
                {isCompleted && (
                  <div className="absolute top-3 left-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold rounded-full px-2.5 py-1 shadow-xs flex items-center gap-1">
                    <CheckCircle2 size={14} /> Completed
                  </div>
                )}
              </div>

              <div className="p-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Module {index + 1}
                </span>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-teal-700 mt-0.5 line-clamp-2">
                  {video.title}
                </h3>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default VideoModules;
