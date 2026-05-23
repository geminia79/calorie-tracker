"use client";

import { useState, useRef, useCallback } from "react";
import type { Food } from "@/app/lib/db";
import type { MealCategory } from "@/app/lib/constants";
import type { NutritionItem, NutritionResponse } from "@/app/lib/gemini";
import AIResultsModal from "./AIResultsModal";

type Tab = "quick" | "text" | "image";

interface Props {
  foods: Food[];
  onSelect: (food: Food) => void;
  onLogItems: (items: NutritionItem[], mealCategory: MealCategory) => Promise<void>;
}

export default function FoodSearch({ foods, onSelect, onLogItems }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>("quick");

  // Quick Add
  const [query, setQuery] = useState("");

  // Describe It tab
  const [textQuery, setTextQuery] = useState("");
  const [textLoading, setTextLoading] = useState(false);
  const [textError, setTextError] = useState<string | null>(null);

  // Photo tab
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  // Shared AI result modal
  const [aiResult, setAiResult] = useState<NutritionResponse | null>(null);
  const [aiImagePreview, setAiImagePreview] = useState<string | null>(null);

  // --- Text analysis ---
  async function handleTextAnalyze() {
    if (!textQuery.trim()) return;
    setTextLoading(true);
    setTextError(null);
    try {
      const res = await fetch("/api/ai/text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: textQuery }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? `Request failed (${res.status})`);
      }
      const data: NutritionResponse = await res.json();
      setAiResult(data);
      setAiImagePreview(null);
    } catch (e) {
      setTextError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setTextLoading(false);
    }
  }

  // --- Image handling ---
  const applyFile = useCallback((file: File) => {
    setImageFile(file);
    setImageError(null);
    const reader = new FileReader();
    reader.onload = (e) => setImagePreview(e.target?.result as string);
    reader.readAsDataURL(file);
  }, []);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) applyFile(file);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) applyFile(file);
  }

  function clearImage() {
    setImageFile(null);
    setImagePreview(null);
    setImageError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleImageAnalyze() {
    if (!imageFile) return;
    setImageLoading(true);
    setImageError(null);
    try {
      const formData = new FormData();
      formData.append("image", imageFile);
      const res = await fetch("/api/ai/image", { method: "POST", body: formData });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? `Request failed (${res.status})`);
      }
      const data: NutritionResponse = await res.json();
      setAiResult(data);
      setAiImagePreview(imagePreview);
    } catch (e) {
      setImageError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setImageLoading(false);
    }
  }

  // --- Filtered foods for Quick Add ---
  const filtered = query.trim()
    ? foods.filter((f) => f.name.toLowerCase().includes(query.toLowerCase()))
    : foods;

  const TABS: { id: Tab; label: string }[] = [
    { id: "quick", label: "Quick Add" },
    { id: "text", label: "Describe It" },
    { id: "image", label: "Photo" },
  ];

  return (
    <div className="px-4 py-5">
      <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
        Add Food
      </h2>

      {/* Tab switcher */}
      <div className="flex border-b border-gray-200 mb-4">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
              activeTab === id
                ? "border-emerald-600 text-emerald-700"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Quick Add */}
      {activeTab === "quick" && (
        <>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search foods…"
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent mb-4"
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {filtered.map((food) => (
              <button
                key={food.id}
                onClick={() => onSelect(food)}
                className="text-left bg-white border border-gray-200 rounded-lg px-3 py-2.5 hover:border-emerald-400 hover:bg-emerald-50 transition-colors group"
              >
                <p className="text-sm font-medium text-gray-800 group-hover:text-emerald-700 truncate">
                  {food.name}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {food.calories} kcal · {food.serving_size} {food.serving_unit}
                </p>
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="col-span-full text-sm text-gray-400 py-4 text-center">
                No foods match &quot;{query}&quot;
              </p>
            )}
          </div>
        </>
      )}

      {/* Describe It */}
      {activeTab === "text" && (
        <div className="space-y-3">
          <textarea
            value={textQuery}
            onChange={(e) => setTextQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleTextAnalyze();
            }}
            placeholder="e.g. grilled chicken with brown rice and steamed broccoli…"
            rows={3}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none"
          />
          {textError && <ErrorBox message={textError} />}
          <button
            onClick={handleTextAnalyze}
            disabled={!textQuery.trim() || textLoading}
            className="w-full bg-emerald-600 text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {textLoading ? (
              <>
                <Spinner />
                Analyzing…
              </>
            ) : (
              "Analyze with AI"
            )}
          </button>
          <p className="text-xs text-gray-400 text-center">
            Tip: Ctrl+Enter to analyze
          </p>
        </div>
      )}

      {/* Photo */}
      {activeTab === "image" && (
        <div className="space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleFileChange}
          />

          {!imagePreview ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                dragging
                  ? "border-emerald-400 bg-emerald-50"
                  : "border-gray-300 hover:border-emerald-400 hover:bg-emerald-50"
              }`}
            >
              <CameraIcon className="mx-auto mb-3 text-gray-400" />
              <p className="text-sm font-medium text-gray-600">Click or drag a photo here</p>
              <p className="text-xs text-gray-400 mt-1">JPEG, PNG, WebP · max 10 MB</p>
            </div>
          ) : (
            <div className="space-y-3">
              <img
                src={imagePreview}
                alt="Meal preview"
                className="w-full max-h-48 object-cover rounded-xl border border-gray-200"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleImageAnalyze}
                  disabled={imageLoading}
                  className="flex-1 bg-emerald-600 text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {imageLoading ? (
                    <>
                      <Spinner />
                      Analyzing…
                    </>
                  ) : (
                    "Analyze Photo"
                  )}
                </button>
                <button
                  onClick={clearImage}
                  disabled={imageLoading}
                  className="px-4 py-2.5 text-sm text-gray-500 border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {imageError && <ErrorBox message={imageError} />}
        </div>
      )}

      {/* AI Results Modal (shared between text + image tabs) */}
      <AIResultsModal
        result={aiResult}
        imagePreview={aiImagePreview}
        onClose={() => setAiResult(null)}
        onLog={async (items, mealCategory) => {
          await onLogItems(items, mealCategory);
          setAiResult(null);
          if (activeTab === "text") setTextQuery("");
          if (activeTab === "image") clearImage();
        }}
      />
    </div>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-4 py-3 text-sm">
      {message}
    </div>
  );
}

function Spinner() {
  return (
    <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
  );
}

function CameraIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className={`w-10 h-10 ${className}`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z"
      />
    </svg>
  );
}
