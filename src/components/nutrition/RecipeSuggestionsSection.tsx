import React, { useMemo, useState } from 'react';
import {
  Check,
  ChefHat,
  ChevronDown,
  ChevronUp,
  Clock,
  Plus,
  Search,
} from 'lucide-react';
import type {
  DietaryFilterTag,
  HealthyRecipeItem,
  MealType,
} from '../../types/fitness';
import type { AddMealLogInput } from '../../hooks/useNutritionData';
import {
  DIETARY_FILTER_META,
  filterRecipesByDietAndAllergy,
  HEALTHY_RECIPES_CATALOG,
} from '../../data/healthyRecipes';
import { MEAL_TYPES } from '../../utils/nutritionHelpers';
import { EmptyStateCard } from '../common/StateFeedback';

interface RecipeSuggestionsSectionProps {
  selectedDate: string;
  dietaryTags: DietaryFilterTag[];
  allergyNotes: string;
  saving: boolean;
  onAddMeal: (input: AddMealLogInput) => Promise<boolean>;
  onShowToast: (msg: string) => void;
}

export default function RecipeSuggestionsSection({
  selectedDate,
  dietaryTags,
  allergyNotes,
  saving,
  onAddMeal,
  onShowToast,
}: RecipeSuggestionsSectionProps) {
  const [mealFilter, setMealFilter] = useState<MealType | 'Tümü'>('Tümü');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [addedRecipeId, setAddedRecipeId] = useState<string | null>(null);

  const filteredRecipes = useMemo(() => {
    return filterRecipesByDietAndAllergy({
      recipes: HEALTHY_RECIPES_CATALOG,
      dietaryTags,
      allergyNotes,
      mealType: mealFilter,
      searchQuery,
    });
  }, [dietaryTags, allergyNotes, mealFilter, searchQuery]);

  const handleLogRecipe = async (recipe: HealthyRecipeItem) => {
    const ok = await onAddMeal({
      mealType: recipe.mealType,
      foodName: recipe.title,
      portionLabel: recipe.portionLabel,
      calories: recipe.calories,
      proteinG: recipe.proteinG,
      carbsG: recipe.carbsG,
      fatG: recipe.fatG,
      loggedDate: selectedDate,
      notes: 'Sporcu tarif kataloğundan eklendi.',
    });
    if (ok) {
      setAddedRecipeId(recipe.id);
      onShowToast(`"${recipe.title}" öğün günlüğüne eklendi.`);
      setTimeout(() => {
        setAddedRecipeId((prev) => (prev === recipe.id ? null : prev));
      }, 2000);
    }
  };

  return (
    <section className="space-y-5">
      <div className="bg-[#16191c] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#e2e8f0] flex items-center gap-2">
              <ChefHat className="w-4 h-4 text-[#00ff66]" />
              <span>Sporcu Tarif Önerileri</span>
            </h2>
            <p className="text-xs text-[#94a3b8] mt-0.5">
              Aktif diyet ve alerji filtrelerinize uygun {filteredRecipes.length} tarif listeleniyor.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tarif veya malzeme ara..."
                className="pl-8 pr-3 py-1.5 rounded-lg bg-[#121416] border border-white/10 text-xs text-[#e2e8f0] placeholder:text-[#64748b] focus:outline-none focus:border-[#00ff66] w-52"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#121416] border border-white/10">
              {(['Tümü', ...MEAL_TYPES] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setMealFilter(tab)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    mealFilter === tab
                      ? 'bg-[#00ff66] text-[#121416] font-semibold'
                      : 'text-[#94a3b8] hover:text-[#e2e8f0]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
        </div>

        {(dietaryTags.length > 0 || allergyNotes.trim()) && (
          <p className="text-xs text-[#94a3b8]">
            Aktif filtreler:{' '}
            <span className="text-[#00ff66] font-medium">
              {dietaryTags.map((tag) => DIETARY_FILTER_META[tag].label).join(', ') || 'Genel'}
            </span>
            {allergyNotes.trim() && (
              <>
                {' · '}Hariç tutulanlar:{' '}
                <span className="text-amber-300">{allergyNotes.trim()}</span>
              </>
            )}
          </p>
        )}
      </div>

      {filteredRecipes.length === 0 ? (
        <EmptyStateCard
          compact
          icon={ChefHat}
          title="Seçili filtrelere uygun tarif bulunamadı"
          description="Üstteki diyet/alerji filtresini veya arama kelimesini gevşeterek daha fazla tarif görebilirsiniz."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRecipes.map((recipe) => {
            const isExpanded = expandedId === recipe.id;
            const isAdded = addedRecipeId === recipe.id;

            return (
              <article
                key={recipe.id}
                className="bg-[#16191c] border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-[11px] text-[#94a3b8]">
                        <span className="font-semibold text-[#00ff66]">
                          {recipe.mealType}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3" />
                          {recipe.prepTimeMin} dk
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {recipe.dietaryTags
                            .slice(0, 2)
                            .map((t) => DIETARY_FILTER_META[t].label)
                            .join(' / ')}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-[#e2e8f0] mt-1">
                        {recipe.title}
                      </h3>
                    </div>
                    <span className="text-sm font-bold text-[#00ff66] tabular-nums shrink-0">
                      {recipe.calories} kcal
                    </span>
                  </div>

                  <p className="text-xs text-[#94a3b8] leading-relaxed">
                    {recipe.tip}
                  </p>

                  <div className="grid grid-cols-4 gap-2 py-2.5 border-y border-white/[0.07] text-center tabular-nums">
                    <div>
                      <p className="text-[10px] text-[#94a3b8]">Protein</p>
                      <p className="text-xs font-semibold text-[#00ff66]">
                        {recipe.proteinG} g
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#94a3b8]">Karb</p>
                      <p className="text-xs font-semibold text-cyan-300">
                        {recipe.carbsG} g
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#94a3b8]">Yağ</p>
                      <p className="text-xs font-semibold text-amber-300">
                        {recipe.fatG} g
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#94a3b8]">Porsiyon</p>
                      <p className="text-xs font-semibold text-[#e2e8f0] truncate">
                        {recipe.servings} pors.
                      </p>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="space-y-3 pt-1 text-xs">
                      <div>
                        <p className="font-semibold text-[#e2e8f0] mb-1">
                          Malzemeler
                        </p>
                        <ul className="list-disc pl-4 space-y-0.5 text-[#cbd5e1]">
                          {recipe.ingredients.map((ing, idx) => (
                            <li key={idx}>{ing}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold text-[#e2e8f0] mb-1">
                          Hazırlanışı
                        </p>
                        <ol className="list-decimal pl-4 space-y-1 text-[#94a3b8]">
                          {recipe.steps.map((step, idx) => (
                            <li key={idx}>{step}</li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId((prev) =>
                        prev === recipe.id ? null : recipe.id
                      )
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#94a3b8] hover:text-[#e2e8f0] transition-colors cursor-pointer"
                  >
                    {isExpanded ? (
                      <>
                        <ChevronUp className="w-4 h-4" />
                        <span>Tarifi Gizle</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-4 h-4" />
                        <span>Malzeme & Hazırlanış</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleLogRecipe(recipe)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      isAdded
                        ? 'bg-[#00ff66] text-[#121416]'
                        : 'bg-[#00ff66]/12 border border-[#00ff66]/35 text-[#00ff66] hover:bg-[#00ff66]/20'
                    }`}
                  >
                    {isAdded ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Eklendi</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Öğünüme Ekle</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
