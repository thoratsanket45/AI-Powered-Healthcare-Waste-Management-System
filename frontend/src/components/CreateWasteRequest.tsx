import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useWaste } from '../contexts/WasteContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { X, Loader2, PlusCircle } from 'lucide-react';

interface CreateWasteRequestProps {
  onClose: () => void;
  onSuccess: () => void;
}

const CreateWasteRequest: React.FC<CreateWasteRequestProps> = ({ onClose, onSuccess }) => {
  const { user } = useAuth();
  const { addRequest } = useWaste();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    type: null as 'biohazardous' | 'pharmaceutical' | 'chemical' | 'general' | null,
    quantity: '',
    unit: '',
    department: user?.department || '',
    urgency: null as 'low' | 'medium' | 'high' | 'critical' | null,
    instructions: ''
  });

  const wasteTypes = [
    { value: 'biohazardous', label: 'Biohazardous', color: 'text-rose-600' },
    { value: 'pharmaceutical', label: 'Pharmaceutical', color: 'text-indigo-600' },
    { value: 'chemical', label: 'Chemical', color: 'text-purple-600' },
    { value: 'general', label: 'General Medical', color: 'text-slate-600' }
  ];

  const urgencyLevels = [
    { value: 'low', label: 'Low', color: 'text-slate-600' },
    { value: 'medium', label: 'Medium', color: 'text-amber-600' },
    { value: 'high', label: 'High', color: 'text-orange-600' },
    { value: 'critical', label: 'Critical', color: 'text-rose-600' }
  ];

  const units = ['kg', 'lbs', 'liters', 'gallons', 'boxes', 'bags', 'containers'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.type || !formData.quantity || !formData.unit || !formData.department.trim() || !formData.urgency) {
      toast({
        title: "Missing information",
        description: "Please fill in all required fields including department.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await addRequest({
        type: formData.type,
        quantity: parseFloat(formData.quantity),
        unit: formData.unit,
        department: formData.department.trim(),
        urgency: formData.urgency,
        instructions: formData.instructions,
        createdBy: user?.id || ''
      });

      toast({
        title: "Request created",
        description: "Your waste disposal request has been submitted successfully.",
      });

      onSuccess();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to create request. Please try again.";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <PlusCircle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Create Waste Disposal Request</h2>
              <p className="text-xs text-slate-500">Fill out the details for your waste disposal pickup</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} className="rounded-lg text-slate-400 hover:text-slate-600">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="p-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="type" className="text-slate-700 font-medium">Waste Type *</Label>
                <Select
                  value={formData.type || ''}
                  onValueChange={(value: 'biohazardous' | 'pharmaceutical' | 'chemical' | 'general') =>
                    setFormData(prev => ({ ...prev, type: value }))
                  }
                >
                  <SelectTrigger className="h-11 rounded-xl border-slate-200">
                    <SelectValue placeholder="Select waste type" />
                  </SelectTrigger>
                  <SelectContent>
                    {wasteTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        <span className={`font-medium ${type.color}`}>{type.label}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="urgency" className="text-slate-700 font-medium">Urgency Level *</Label>
                <Select
                  value={formData.urgency || ''}
                  onValueChange={(value: 'low' | 'medium' | 'high' | 'critical') =>
                    setFormData(prev => ({ ...prev, urgency: value }))
                  }
                >
                  <SelectTrigger className="h-11 rounded-xl border-slate-200">
                    <SelectValue placeholder="Select urgency" />
                  </SelectTrigger>
                  <SelectContent>
                    {urgencyLevels.map((level) => (
                      <SelectItem key={level.value} value={level.value}>
                        <span className={`font-medium ${level.color}`}>{level.label}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="quantity" className="text-slate-700 font-medium">Quantity *</Label>
                <Input
                  id="quantity"
                  type="number"
                  value={formData.quantity}
                  onChange={(e) => setFormData(prev => ({ ...prev, quantity: e.target.value }))}
                  placeholder="Enter quantity"
                  step="0.1"
                  min="0"
                  className="h-11 rounded-xl border-slate-200"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="unit" className="text-slate-700 font-medium">Unit *</Label>
                <Select
                  value={formData.unit}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, unit: value }))}
                >
                  <SelectTrigger className="h-11 rounded-xl border-slate-200">
                    <SelectValue placeholder="Select unit" />
                  </SelectTrigger>
                  <SelectContent>
                    {units.map((unit) => (
                      <SelectItem key={unit} value={unit}>
                        {unit}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="department" className="text-slate-700 font-medium">Department</Label>
              <Input
                id="department"
                value={formData.department}
                onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value }))}
                placeholder="Enter department"
                className="h-11 rounded-xl border-slate-200"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="instructions" className="text-slate-700 font-medium">Special Instructions</Label>
              <Textarea
                id="instructions"
                value={formData.instructions}
                onChange={(e) => setFormData(prev => ({ ...prev, instructions: e.target.value }))}
                placeholder="Any special handling instructions or notes..."
                rows={3}
                className="rounded-xl border-slate-200"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={onClose} className="rounded-xl">
                Cancel
              </Button>
              <Button
                type="submit"
                className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create Request'
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateWasteRequest;
