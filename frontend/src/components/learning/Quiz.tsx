import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../../contexts/StoreContext';
import { CheckCircle2, XCircle, ArrowLeft, Award } from 'lucide-react';
import { QuizQuestion } from '../../types/learning';
import { Button } from '@/components/ui/button';

const Quiz: React.FC = () => {
  const dummyQuestions: QuizQuestion[] = [
    {
      question: "What does BMW Rules 2016 stand for in India?",
      options: [
        "Biohazardous Material Waste Rules",
        "Biomedical Waste Management Rules",
        "Business Medical Waste Rules",
        "Basic Medical Waste Regulations"
      ],
      answer: "Biomedical Waste Management Rules",
    },
    {
      question: "Which of the following is a key component of national HCWM planning?",
      options: ["IT infrastructure", "Public transport", "Waste categorization", "Film certification"],
      answer: "Waste categorization",
    },
    {
      question: "What is the first step in developing a national HCWM plan?",
      options: ["Waste disposal", "Policy evaluation", "Situation analysis", "Site cleaning"],
      answer: "Situation analysis",
    },
    {
      question: "Which waste category includes body parts and organs?",
      options: ["Sharps Waste", "Pharmaceutical Waste", "Pathological Waste", "Non-Hazardous Waste"],
      answer: "Pathological Waste",
    },
    {
      question: "Which of the following is an impact of improper healthcare waste disposal?",
      options: ["Improved air quality", "Increased biodiversity", "Disease transmission", "Economic growth"],
      answer: "Disease transmission",
    },
  ];

  const [currentQ, setCurrentQ] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const { updateQuizScore } = useStore();
  const navigate = useNavigate();

  const question = dummyQuestions[currentQ];

  const handleOptionClick = (option: string) => {
    if (!submitted) setSelected(option);
  };

  const handleNext = () => {
    if (submitted) {
      if (currentQ + 1 < dummyQuestions.length) {
        setCurrentQ(currentQ + 1);
        setSelected(null);
        setSubmitted(false);
      } else {
        const percentage = Math.round((score / dummyQuestions.length) * 100);
        updateQuizScore(percentage);
        alert(`Quiz Completed! Your score: ${percentage}%`);
        navigate('/learning/certificate');
      }
    } else {
      setSubmitted(true);
      if (selected === question.answer) {
        setScore(score + 1);
      }
    }
  };

  const progressPercentage = Math.round(((currentQ + 1) / dummyQuestions.length) * 100);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link
        to="/learning"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Learning Dashboard
      </Link>

      <div className="card-elevated p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Certification Quiz</h2>
              <p className="text-xs text-slate-500">
                Question {currentQ + 1} of {dummyQuestions.length}
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-teal-700 bg-teal-50 px-3 py-1 rounded-full tabular-nums">
            {progressPercentage}%
          </span>
        </div>

        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
          <div
            className="bg-gradient-to-r from-teal-500 to-emerald-500 h-full rounded-full transition-all duration-300"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-slate-900 leading-snug">
            {question.question}
          </h3>

          <div className="grid gap-3">
            {question.options.map((option, idx) => {
              const isCorrect = submitted && option === question.answer;
              const isWrong = submitted && selected === option && option !== question.answer;
              const isSelected = !submitted && selected === option;

              return (
                <button
                  key={idx}
                  onClick={() => handleOptionClick(option)}
                  disabled={submitted}
                  className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm font-medium transition-all flex items-center justify-between ${
                    isCorrect
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                      : isWrong
                      ? 'bg-rose-50 border-rose-400 text-rose-900'
                      : isSelected
                      ? 'border-teal-500 bg-teal-50/70 text-teal-900 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span>{option}</span>
                  {isCorrect && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
                  {isWrong && <XCircle className="w-5 h-5 text-rose-600 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button
            onClick={handleNext}
            disabled={selected === null && !submitted}
            className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold px-6"
          >
            {submitted
              ? currentQ + 1 < dummyQuestions.length
                ? "Next Question"
                : "Finish Quiz"
              : "Submit Answer"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Quiz;
