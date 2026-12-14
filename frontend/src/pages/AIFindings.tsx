import React, { useState } from 'react';
import Layout from '../components/Layout';
import api, { wasteRequestService } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useWaste } from '../contexts/WasteContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Sparkles,
  UploadCloud,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Send,
  FileImage,
  ShieldAlert,
} from 'lucide-react';

function mapAiLabelToSchemaType(label: string): 'biohazardous' | 'pharmaceutical' | 'chemical' | 'general' {
  const normalized = (label || '').toLowerCase().trim();

  switch (normalized) {
    case 'infectious waste':
    case 'sharps waste':
    case 'pathological waste':
    case 'metal medical instrument':
      return 'biohazardous';

    case 'pharmaceutical waste':
      return 'pharmaceutical';

    case 'chemical waste':
    case 'radioactive waste':
      return 'chemical';

    case 'glass waste':
    case 'metal waste':
    case 'organic waste':
    case 'plastic waste':
    case 'paper waste':
    case 'non-hazardous general waste':
    default:
      return 'general';
  }
}

interface ClassificationResponse {
  label: string;
  modelPrediction: string;
  classIndex: number;
  confidence: number;
  probabilities: Record<string, number>;
  treatment: string | string[];
  imageUrl: string;
}

interface WasteRequestForm {
  wasteType: string;
  specialInstructions: string;
  quantity: string;
  unit: string;
  department: string;
  urgency: string;
}

export function AIFindings() {
  const { user } = useAuth();
  const { addRequest } = useWaste();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [predictedType, setPredictedType] = useState('');
  const [confidence, setConfidence] = useState<number | null>(null);
  const [treatment, setTreatment] = useState<string | string[]>('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const [formData, setFormData] = useState<WasteRequestForm>({
    wasteType: '',
    specialInstructions: '',
    quantity: '',
    unit: 'kg',
    department: '',
    urgency: 'medium',
  });

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setPreviewUrl(URL.createObjectURL(selectedFile));
    setPredictedType('');
    setConfidence(null);
    setTreatment('');
    setMessage(null);
    setIsError(false);
  }

  async function classifyImage() {
    if (!file) return;

    setLoading(true);
    setMessage(null);
    setIsError(false);
    setPredictedType('');
    setConfidence(null);
    setTreatment('');

    try {
      if (localStorage.getItem('token') === 'demo-token') {
        const lowerName = file.name.toLowerCase();
        const demoLabel = lowerName.includes('syringe') || lowerName.includes('needle')
          ? 'Sharps Waste'
          : lowerName.includes('pharma') || lowerName.includes('pill')
          ? 'Pharmaceutical Waste'
          : 'Infectious Waste';
        const demoTreatment =
          demoLabel === 'Sharps Waste'
            ? ['Immediately place needles and sharps in an approved puncture-proof sharps container.']
            : demoLabel === 'Pharmaceutical Waste'
            ? ['Segregate expired or unused pharmaceuticals for high-temperature incineration.']
            : ['Segregate potentially infectious materials in the designated biohazard container.'];

        setPredictedType(demoLabel);
        setConfidence(0.942);
        setTreatment(demoTreatment);
        setFormData((prev) => ({
          ...prev,
          wasteType: mapAiLabelToSchemaType(demoLabel),
          department: prev.department || user?.department || 'ICU',
          specialInstructions: `Recommended:\n- ${demoTreatment.join('\n- ')}\n\n(AI detected: ${demoLabel})`,
        }));
        return;
      }

      const data = new FormData();
      data.append('image', file);

      const resp = await api.post<ClassificationResponse>('/classify', data);

      const {
        label,
        confidence: returnedConfidence,
        treatment: returnedTreatment,
      } = resp.data;

      setPredictedType(label);

      setConfidence(
        typeof returnedConfidence === 'number' &&
          Number.isFinite(returnedConfidence)
          ? returnedConfidence
          : null
      );

      setTreatment(returnedTreatment ?? '');

      const treatmentText = Array.isArray(returnedTreatment)
        ? returnedTreatment.join('\n- ')
        : returnedTreatment || 'No treatment recommendation available.';

      setFormData((prev) => ({
        ...prev,
        wasteType: mapAiLabelToSchemaType(label),
        specialInstructions: `Recommended:\n- ${treatmentText}\n\n(AI detected: ${label})`,
      }));
    } catch (err) {
      console.error('Image classification error:', err);
      setIsError(true);
      setMessage('Classification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function submitRequest() {
    if (
      !formData.wasteType ||
      !formData.quantity ||
      !formData.unit ||
      !formData.department
    ) {
      setIsError(true);
      setMessage(
        'Please fill in Waste Type, Quantity, Unit, and Department before submitting.'
      );
      return;
    }

    setSubmitting(true);
    setIsError(false);
    setMessage(null);

    try {
      if (localStorage.getItem('token') === 'demo-token') {
        await addRequest({
          type: formData.wasteType as 'biohazardous' | 'pharmaceutical' | 'chemical' | 'general',
          quantity: Number(formData.quantity),
          unit: formData.unit,
          department: formData.department,
          urgency: formData.urgency as 'low' | 'medium' | 'high' | 'critical',
          instructions: formData.specialInstructions,
          createdBy: user?.id || 'demo-medical-1',
        });

        setIsError(false);
        setMessage('Request submitted successfully in demo mode.');
        setFormData({
          wasteType: '',
          specialInstructions: '',
          quantity: '',
          unit: 'kg',
          department: '',
          urgency: 'medium',
        });
        setFile(null);
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setPreviewUrl('');
        setPredictedType('');
        setConfidence(null);
        setTreatment('');
        return;
      }

      const response = await wasteRequestService.createRequest({
        wasteType: formData.wasteType,
        quantity: Number(formData.quantity),
        unit: formData.unit,
        department: formData.department,
        urgency: formData.urgency,
        instructions: formData.specialInstructions,
      });

      if (response.success) {
        setIsError(false);
        setMessage(
          `Request submitted successfully. Request ID: ${response.requestId ?? ''}`
        );

        setFormData({
          wasteType: '',
          specialInstructions: '',
          quantity: '',
          unit: 'kg',
          department: '',
          urgency: 'medium',
        });

        setFile(null);
        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
        }
        setPreviewUrl('');
        setPredictedType('');
        setConfidence(null);
        setTreatment('');
      } else {
        throw new Error(response.message || 'Request failed');
      }
    } catch (err: unknown) {
      console.error('Submit request error:', err);
      setIsError(true);
      const axiosErr = err as { response?: { data?: { message?: string } } };
      const backendMessage = axiosErr?.response?.data?.message;
      setMessage(backendMessage || 'Failed to submit request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const confidencePercent =
    confidence !== null ? Math.round(confidence * 1000) / 10 : null;

  return (
    <Layout title="AI Waste Findings">
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold mb-2 border border-teal-200/70">
              <Sparkles className="h-3.5 w-3.5" />
              Computer Vision Triage
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              AI Waste Classification & Request
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Upload an image to automatically classify biomedical waste and pre-fill your disposal request.
            </p>
          </div>
        </div>

        {/* Alert Banner */}
        {message && (
          <div
            className={`flex items-center gap-3 p-4 rounded-xl border text-sm font-medium ${
              isError
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {isError ? (
              <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            )}
            <span>{message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column: Image Upload & AI Results */}
          <div className="card-elevated p-6 flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Waste Image Analysis</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Supported formats: JPG, PNG, WEBP
                </p>
              </div>

              {/* Upload Dropzone */}
              <label className="group block cursor-pointer">
                <div className="border-2 border-dashed border-slate-300 group-hover:border-teal-400 bg-slate-50/70 group-hover:bg-teal-50/30 rounded-2xl p-6 text-center transition-all">
                  {previewUrl ? (
                    <div className="space-y-3">
                      <img
                        src={previewUrl}
                        alt="Waste preview"
                        className="max-h-60 mx-auto rounded-xl object-contain border border-slate-200 bg-white shadow-xs"
                      />
                      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 bg-teal-50 px-3 py-1 rounded-full">
                        <FileImage className="h-3.5 w-3.5" />
                        {file?.name} — Click to replace
                      </div>
                    </div>
                  ) : (
                    <div className="py-6">
                      <div className="mx-auto h-12 w-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                        <UploadCloud className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-semibold text-slate-700">
                        Click to upload waste image
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Clear lighting improves classification confidence
                      </p>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={onFileChange}
                    className="hidden"
                  />
                </div>
              </label>

              <Button
                onClick={classifyImage}
                disabled={!file || loading}
                className="w-full h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold shadow-sm"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Analyzing Waste Image...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Analyze Waste Image
                  </>
                )}
              </Button>

              {/* Analysis Results */}
              {predictedType && (
                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                      Analysis Results
                    </h3>
                    <Badge className="bg-teal-100 text-teal-800 hover:bg-teal-100 border-0 font-semibold">
                      AI Verified
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-white p-3.5 rounded-xl border border-slate-200/70">
                      <p className="text-xs text-slate-500 font-medium">Detected Category</p>
                      <p className="text-base font-bold text-slate-900 mt-0.5">{predictedType}</p>
                    </div>

                    <div className="bg-white p-3.5 rounded-xl border border-slate-200/70">
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-slate-500 font-medium">Confidence</p>
                        <span className="text-sm font-bold text-teal-700 tabular-nums">
                          {confidencePercent !== null ? `${confidencePercent}%` : 'N/A'}
                        </span>
                      </div>
                      {confidencePercent !== null && (
                        <div className="mt-2 w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-teal-500 to-emerald-500 h-full rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(100, confidencePercent)}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-slate-200/70">
                    <div className="flex items-center gap-2 mb-2">
                      <ShieldAlert className="h-4 w-4 text-teal-600" />
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                        Recommended Treatment
                      </p>
                    </div>
                    {Array.isArray(treatment) ? (
                      <ul className="space-y-1.5 text-sm text-slate-700 list-disc list-inside">
                        {treatment.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {treatment || 'No treatment recommendation available.'}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Disposal Request Form */}
          <div className="card-elevated p-6">
            <div className="mb-5">
              <h2 className="text-lg font-bold text-slate-900">Disposal Request Details</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Review AI-populated fields and submit your disposal ticket
              </p>
            </div>

            <div className="space-y-5">
              <div className="space-y-1.5">
                <Label className="text-slate-700 font-medium">Waste Type *</Label>
                <select
                  value={formData.wasteType}
                  onChange={(e) =>
                    setFormData({ ...formData, wasteType: e.target.value })
                  }
                  className="w-full h-11 px-3.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                >
                  <option value="">Select waste type</option>
                  <option value="biohazardous">
                    Biohazardous (infectious / sharps / pathological)
                  </option>
                  <option value="pharmaceutical">Pharmaceutical</option>
                  <option value="chemical">Chemical (incl. radioactive)</option>
                  <option value="general">General (non-hazardous)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-slate-700 font-medium">Quantity *</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.1"
                    value={formData.quantity}
                    onChange={(e) =>
                      setFormData({ ...formData, quantity: e.target.value })
                    }
                    className="h-11 rounded-xl border-slate-200 focus-visible:ring-teal-500"
                    placeholder="e.g. 5"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-slate-700 font-medium">Unit *</Label>
                  <select
                    value={formData.unit}
                    onChange={(e) =>
                      setFormData({ ...formData, unit: e.target.value })
                    }
                    className="w-full h-11 px-3.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                  >
                    <option value="kg">kg</option>
                    <option value="liters">liters</option>
                    <option value="units">units</option>
                    <option value="bags">bags</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-slate-700 font-medium">Department *</Label>
                  <Input
                    type="text"
                    value={formData.department}
                    onChange={(e) =>
                      setFormData({ ...formData, department: e.target.value })
                    }
                    className="h-11 rounded-xl border-slate-200 focus-visible:ring-teal-500"
                    placeholder="e.g. ICU"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-slate-700 font-medium">Urgency</Label>
                  <select
                    value={formData.urgency}
                    onChange={(e) =>
                      setFormData({ ...formData, urgency: e.target.value })
                    }
                    className="w-full h-11 px-3.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-slate-700 font-medium">Special Instructions</Label>
                <Textarea
                  rows={6}
                  value={formData.specialInstructions}
                  onChange={(e) =>
                    setFormData({ ...formData, specialInstructions: e.target.value })
                  }
                  className="rounded-xl border-slate-200 focus-visible:ring-teal-500"
                  placeholder="Enter special handling instructions, safety precautions, or additional details about the waste..."
                />
                <p className="text-xs text-slate-400">
                  Include relevant details about quantity, storage conditions, or specific hazards.
                </p>
              </div>

              <Button
                onClick={submitRequest}
                disabled={submitting}
                className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-sm"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Submitting Request...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Submit Disposal Request
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
