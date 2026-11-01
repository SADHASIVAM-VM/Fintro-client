import React, { useState } from 'react';
import { useSnackbar } from 'notistack';
import {
  Tag,
  Utensils,
  ShoppingBag,
  Car,
  Zap,
  HeartPulse,
  Tv,
  Coffee,
  BookOpen,
  Sparkles,
  MoreHorizontal,
  Briefcase,
  Plus,
} from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useCategories, type CategoryData } from '@/hooks/useCategories';

interface AddCategoryDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onCategoryCreated?: (category: any) => void;
}

const PRESET_COLORS = [
  { label: 'Slate', value: '#64748B' },
  { label: 'Emerald', value: '#10B981' },
  { label: 'Blue', value: '#3B82F6' },
  { label: 'Indigo', value: '#6366F1' },
  { label: 'Purple', value: '#8B5CF6' },
  { label: 'Pink', value: '#EC4899' },
  { label: 'Red', value: '#EF4444' },
  { label: 'Orange', value: '#F97316' },
  { label: 'Amber', value: '#F59E0B' },
  { label: 'Cyan', value: '#06B6D4' },
];

const PRESET_ICONS = [
  { name: 'Tag', icon: Tag },
  { name: 'Utensils', icon: Utensils },
  { name: 'ShoppingBag', icon: ShoppingBag },
  { name: 'Car', icon: Car },
  { name: 'Zap', icon: Zap },
  { name: 'HeartPulse', icon: HeartPulse },
  { name: 'Tv', icon: Tv },
  { name: 'Coffee', icon: Coffee },
  { name: 'BookOpen', icon: BookOpen },
  { name: 'Sparkles', icon: Sparkles },
  { name: 'Briefcase', icon: Briefcase },
  { name: 'MoreHorizontal', icon: MoreHorizontal },
];

export const AddCategoryDialog: React.FC<AddCategoryDialogProps> = ({
  isOpen,
  onClose,
  onCategoryCreated,
}) => {
  const { enqueueSnackbar } = useSnackbar();
  const { createCategory, isCreating } = useCategories();

  const [name, setName] = useState('');
  const [color, setColor] = useState('#6366F1');
  const [icon, setIcon] = useState('Tag');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  const resetForm = () => {
    setName('');
    setColor('#6366F1');
    setIcon('Tag');
    setDescription('');
    setError('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Category name is required');
      return;
    }

    try {
      const payload: CategoryData = {
        name: name.trim(),
        color,
        icon,
        description: description.trim() || undefined,
      };

      const result = await createCategory(payload);
      enqueueSnackbar(`Category "${name.trim()}" created successfully!`, { variant: 'success' });
      
      if (onCategoryCreated && result) {
        onCategoryCreated(result);
      }

      handleClose();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to create category';
      enqueueSnackbar(msg, { variant: 'error' });
    }
  };

  return (
    <Dialog isOpen={isOpen} onClose={handleClose} title="Add Custom Category">
      <form onSubmit={handleSubmit} className="space-y-4 font-sans text-left">
        <div>
          <label className="text-xs font-bold text-foreground mb-1 block">Category Name *</label>
          <Input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g. Gym, Electronics, Education, Pets"
            autoFocus
            className="text-xs sm:text-sm"
          />
          {error && <p className="text-xs text-destructive mt-1 font-medium">{error}</p>}
        </div>

        {/* Color Palette */}
        <div>
          <label className="text-xs font-bold text-foreground mb-1.5 block">Select Color</label>
          <div className="flex flex-wrap gap-2">
            {PRESET_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setColor(c.value)}
                className={`w-7 h-7 rounded-full transition-transform cursor-pointer flex items-center justify-center border ${
                  color === c.value ? 'scale-110 ring-2 ring-offset-2 ring-primary border-transparent' : 'border-black/10 hover:scale-105'
                }`}
                style={{ backgroundColor: c.value }}
                title={c.label}
              />
            ))}
          </div>
        </div>

        {/* Icon Selection */}
        <div>
          <label className="text-xs font-bold text-foreground mb-1.5 block">Select Icon</label>
          <div className="grid grid-cols-6 gap-2">
            {PRESET_ICONS.map((item) => {
              const IconComp = item.icon;
              const isSelected = icon === item.name;
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => setIcon(item.name)}
                  className={`flex flex-col items-center justify-center p-2 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-primary bg-primary/10 text-primary shadow-xs'
                      : 'border-border bg-background hover:bg-muted text-muted-foreground'
                  }`}
                  title={item.name}
                >
                  <IconComp className="w-4 h-4" />
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-foreground mb-1 block">Description (Optional)</label>
          <Input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief description or notes..."
            className="text-xs sm:text-sm"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <Button type="button" variant="outline" onClick={handleClose} className="text-xs sm:text-sm">
            Cancel
          </Button>
          <Button type="submit" disabled={isCreating} className="cursor-pointer text-xs sm:text-sm flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5" />
            {isCreating ? 'Creating...' : 'Create Category'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
};
export default AddCategoryDialog;
