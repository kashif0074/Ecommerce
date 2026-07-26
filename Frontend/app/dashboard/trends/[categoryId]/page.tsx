"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ArrowLeft,
  Calendar,
  DollarSign,
  Package,
  Lightbulb,
} from "lucide-react";
import Link from "next/link";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { useParams } from "next/navigation";
import dynamic from "next/dynamic";
import { getClientCache, setClientCache } from "@/lib/client-cache";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";

const ReportGenerator = dynamic(
  () =>
    import("@/components/dashboard/report-generator").then(
      (m) => m.ReportGenerator,
    ),
  { ssr: false },
);

const categoryData: Record<string, any> = {
  "t-shirts": {
    emoji: "👕",
    name: "T-Shirts",
    tag: "Seasonal hero",
    tagColor: "bg-muted/50 text-foreground border-border",
    description:
      "Graphic tees and limited drops spike ahead of summer and holiday campaigns.",
    trendData: [
      { month: "Jan", sales: 4200, units: 850 },
      { month: "Feb", sales: 3800, units: 760 },
      { month: "Mar", sales: 5200, units: 1040 },
      { month: "Apr", sales: 6800, units: 1360 },
      { month: "May", sales: 8500, units: 1700 },
      { month: "Jun", sales: 9200, units: 1840 },
    ],
  },
  jeans: {
    emoji: "👖",
    name: "Jeans",
    tag: "Baseline anchor",
    tagColor: "bg-muted/50 text-foreground border-border",
    description:
      "Denim provides steady revenue with modest growth driven by fit refreshes.",
    trendData: [
      { month: "Jan", sales: 7200, units: 720 },
      { month: "Feb", sales: 6900, units: 690 },
      { month: "Mar", sales: 7400, units: 740 },
      { month: "Apr", sales: 7100, units: 710 },
      { month: "May", sales: 7600, units: 760 },
      { month: "Jun", sales: 7800, units: 780 },
    ],
  },
  shoes: {
    emoji: "👟",
    name: "Shoes",
    tag: "Momentum driver",
    tagColor: "bg-muted/50 text-foreground border-border",
    description:
      "Footwear experiences strong momentum during back-to-school and festival seasons.",
    trendData: [
      { month: "Jan", sales: 5800, units: 580 },
      { month: "Feb", sales: 5200, units: 520 },
      { month: "Mar", sales: 6200, units: 620 },
      { month: "Apr", sales: 7400, units: 740 },
      { month: "May", sales: 8900, units: 890 },
      { month: "Jun", sales: 9600, units: 960 },
    ],
  },
  socks: {
    emoji: "🧦",
    name: "Socks",
    tag: "Steady performer",
    tagColor: "bg-muted/50 text-foreground border-border",
    description:
      "Essential replenishment category with dependable baseline volume.",
    trendData: [
      { month: "Jan", sales: 2800, units: 2800 },
      { month: "Feb", sales: 2700, units: 2700 },
      { month: "Mar", sales: 2900, units: 2900 },
      { month: "Apr", sales: 2850, units: 2850 },
      { month: "May", sales: 3000, units: 3000 },
      { month: "Jun", sales: 3100, units: 3100 },
    ],
  },
  shorts: {
    emoji: "🩳",
    name: "Shorts",
    tag: "Warm-weather spike",
    tagColor: "bg-muted/50 text-foreground border-border",
    description:
      "Shorts peak sharply in spring/summer with strong regional variance.",
    trendData: [
      { month: "Jan", sales: 1200, units: 240 },
      { month: "Feb", sales: 1800, units: 360 },
      { month: "Mar", sales: 4200, units: 840 },
      { month: "Apr", sales: 6800, units: 1360 },
      { month: "May", sales: 9200, units: 1840 },
      { month: "Jun", sales: 10500, units: 2100 },
    ],
  },
};

// Map URL slug → model category value
const slugToCategory: Record<string, string> = {
  "t-shirts": "T-Shirt",
  jeans: "Jeans",
  shoes: "Shoes",
  socks: "Socks",
  shorts: "Shorts",
};

// Predefined options for dropdown selection
const OPTIONS = {
  month: [
    { label: "January", value: "Jan" },
    { label: "February", value: "Feb" },
    { label: "March", value: "Mar" },
    { label: "April", value: "Apr" },
    { label: "May", value: "May" },
    { label: "June", value: "Jun" },
    { label: "July", value: "Jul" },
    { label: "August", value: "Aug" },
    { label: "September", value: "Sep" },
    { label: "October", value: "Oct" },
    { label: "November", value: "Nov" },
    { label: "December", value: "Dec" },
  ],
  city: [
    { label: "Karachi", value: "Karachi" },
    { label: "Lahore", value: "Lahore" },
    { label: "Islamabad", value: "Islamabad" },
    { label: "Rawalpindi", value: "Rawalpindi" },
    { label: "Multan", value: "Multan" },
    { label: "Peshawar", value: "Peshawar" },
  ],
  gender: [
    { label: "Male", value: "Male" },
    { label: "Female", value: "Female" },
    { label: "Unisex", value: "Unisex" },
  ],
  color: [
    { label: "Black", value: "Black" },
    { label: "White", value: "White" },
    { label: "Blue", value: "Blue" },
    { label: "Grey", value: "Grey" },
    { label: "Red", value: "Red" },
    { label: "Navy", value: "Navy" },
  ],
  sleeveType: [
    { label: "Half", value: "Half Sleeve" },
    { label: "Full", value: "Full Sleeve" },
    { label: "Sleeveless", value: "Sleeveless" },
  ],
  material: {
    "T-Shirt": ["Cotton", "Polyester", "Cotton Blend", "Jersey", "Linen"],
    Jeans: ["Denim", "Stretch Denim", "Slim Denim", "Cotton Denim"],
    Shoes: ["Leather", "Synthetic", "Canvas", "Mesh", "Suede"],
    Socks: ["Cotton", "Wool", "Polyester", "Nylon", "Spandex"],
    Shorts: ["Cotton", "Polyester", "Nylon", "Denim", "Linen"],
  },
} as const;

interface PredictionFormData {
  productName: string;
  category: string;
  price: string;
  discountPct: string;
  reviews: string;
  avgRating: string;
  sellerRating: string;
  productAgeDays: string;
  isFlashSale: boolean;
  gender: string;
  color: string;
  sleeveType: string;
  material: string;
  isCombo: boolean;
  month: string;
  city: string;
}

interface SinglePredictionResult {
  productName: string;
  category: string;
  predictedSales: number;
  salesPotentialScore: number;
  salesPotentialCategory: string;
  discountedPrice: number;
  productAgeStage: string;
  priceCategory: string;
}

interface CategoryTrendResponse {
  category: string;
  chartData: Array<{
    label: string;
    currentSales: number;
    predictedSales: number;
    products: number;
  }>;
  insights?: string[];
  summary: {
    totalSales: number;
    totalPredictedSales: number;
    totalProducts: number;
    avgPrice: number;
    avgRating: number;
    growthPct: number;
  };
}

function monthlyPredictionsFromApi(data: Record<string, unknown>): Array<{
  month: string;
  prediction: SinglePredictionResult;
}> {
  if (Array.isArray(data.monthlyPredictions)) {
    return data.monthlyPredictions as Array<{
      month: string;
      prediction: SinglePredictionResult;
    }>;
  }
  const nested = data.prediction as Record<string, unknown> | undefined;
  if (nested && Array.isArray(nested.monthlyPredictions)) {
    return nested.monthlyPredictions as Array<{
      month: string;
      prediction: SinglePredictionResult;
    }>;
  }
  return [];
}

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  "T-Shirt": ["tshirt", "t-shirt", "tee", "polo", "shirt", "v-neck", "crewneck", "roundneck", "top", "jersey"],
  "Jeans": ["jean", "denim", "pant", "trouser"],
  "Shoes": ["shoe", "sneaker", "boot", "loafer", "sandal", "slipper", "jogger", "footwear", "heel", "chappal", "sole"],
  "Socks": ["sock", "stocking"],
  "Shorts": ["short"]
};

function validateCategoryMatch(productName: string, category: string): { isValid: boolean; error?: string } {
  const nameLower = productName.toLowerCase();
  
  const matchedCategories: string[] = [];
  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const word of keywords) {
      if (nameLower.includes(word)) {
        matchedCategories.push(cat);
        break;
      }
    }
  }

  if (matchedCategories.length > 0) {
    if (!matchedCategories.includes(category)) {
      return {
        isValid: false,
        error: `Product name matches category "${matchedCategories.join(" or ")}", which does not match the selected category "${category}".`
      };
    }
  } else {
    const examples = CATEGORY_KEYWORDS[category].slice(0, 3).join(", ");
    return {
      isValid: false,
      error: `Product name does not appear to be a "${category}". Please include keywords like: ${examples}.`
    };
  }

  return { isValid: true };
}

function pickPredictionForMonth(
  monthly: Array<{ month: string; prediction: SinglePredictionResult }>,
  selectedMonth: string,
  rootPrediction: unknown,
): SinglePredictionResult | null {
  const key = selectedMonth.trim();
  const byMonth = monthly.find(
    (p) => (p.month ?? "").trim() === key,
  )?.prediction;
  if (
    byMonth &&
    typeof byMonth.predictedSales === "number" &&
    Number.isFinite(byMonth.predictedSales)
  ) {
    return byMonth;
  }
  const first = monthly[0]?.prediction;
  if (
    first &&
    typeof first.predictedSales === "number" &&
    Number.isFinite(first.predictedSales)
  ) {
    return first;
  }
  const root = rootPrediction as SinglePredictionResult | undefined;
  if (
    root &&
    typeof root.predictedSales === "number" &&
    Number.isFinite(root.predictedSales)
  ) {
    return root;
  }
  return null;
}

export default function CategoryDetailPage() {
  const { user } = useAuth();
  const params = useParams();
  const categoryId = params.categoryId as string;
  const category = categoryData[categoryId];
  const modelCategory = slugToCategory[categoryId] ?? "T-Shirt";

  const [predicting, setPredicting] = useState(false);
  const [predictionError, setPredictionError] = useState("");
  const [predictionResult, setPredictionResult] =
    useState<SinglePredictionResult | null>(null);
  const [monthlyTrendData, setMonthlyTrendData] = useState<
    Array<{ label: string; predictedSales: number }>
  >([]);
  const [categoryTrends, setCategoryTrends] =
    useState<CategoryTrendResponse | null>(null);
  const [categoryLoading, setCategoryLoading] = useState(true);
  const [historyItems, setHistoryItems] = useState<
    Array<{
      createdAt?: string;
      role?: string;
      source?: string;
      input?: Record<string, unknown>;
      output?: Record<string, unknown>;
    }>
  >([]);
  const [predictionForm, setPredictionForm] = useState<PredictionFormData>({
    productName: "",
    category: modelCategory,
    price: "",
    discountPct: "",
    reviews: "0",
    avgRating: "4.0",
    sellerRating: "3.5",
    productAgeDays: "90",
    isFlashSale: false,
    gender: "Unisex",
    color: "Black",
    sleeveType: "Half Sleeve",
    material: "Cotton",
    isCombo: false,
    month: "Jun",
    city: "Karachi",
  });

  const chartTooltipStyle = {
    backgroundColor: "var(--card)",
    border: "1px solid var(--border)",
    borderRadius: "10px",
    color: "var(--card-foreground)",
    fontSize: "12px",
    boxShadow: "0 12px 32px rgba(0, 0, 0, 0.2)",
  };

  useEffect(() => {
    setPredictionResult(null);
    setMonthlyTrendData([]);
    setPredictionError("");
    const categoryMaterial: Record<string, string> = {
      "T-Shirt": "Cotton",
      Jeans: "Denim",
      Shoes: "Leather",
      Socks: "Cotton",
      Shorts: "Cotton",
    };
    setPredictionForm((prev) => ({
      ...prev,
      category: modelCategory,
      productName: "",
      price: "",
      discountPct: "",
      sleeveType: modelCategory === "T-Shirt" ? "Half Sleeve" : "Not Specified",
      material: categoryMaterial[modelCategory] ?? "Cotton",
    }));
  }, [modelCategory]);

  useEffect(() => {
    const fetchCategoryTrends = async () => {
      const cacheKey = `category_trends_${categoryId}`;
      const cached = getClientCache<CategoryTrendResponse>(cacheKey);
      if (cached) {
        setCategoryTrends(cached);
        setCategoryLoading(false);
      } else {
        setCategoryTrends(null);
      }
      try {
        const response = await fetch(`/api/trends/${categoryId}`);
        if (!response.ok) {
          return;
        }
        const payload = (await response.json()) as CategoryTrendResponse;
        setCategoryTrends(payload);
        setClientCache(cacheKey, payload, 60_000);
      } catch (error) {
        console.error("Failed to fetch category trends", error);
      } finally {
        setCategoryLoading(false);
      }
    };

    fetchCategoryTrends();
  }, [categoryId]);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const response = await fetch("/api/trends/predict/history?limit=15", {
          credentials: "include",
        });
        if (!response.ok) return;
        const payload = await response.json();
        setHistoryItems(Array.isArray(payload?.items) ? payload.items : []);
      } catch (error) {
        console.error("Failed to load prediction history", error);
      }
    };
    loadHistory();
  }, [predictionResult]);

  const metrics = useMemo(() => {
    if (!categoryTrends) {
      return {
        totalSales: 0,
        totalProducts: 0,
        salesGrowthPct: 0,
        avgPrice: 0,
        avgRating: 0,
      };
    }
    return {
      totalSales: categoryTrends.summary.totalSales,
      totalProducts: categoryTrends.summary.totalProducts,
      salesGrowthPct: categoryTrends.summary.growthPct,
      avgPrice: categoryTrends.summary.avgPrice,
      avgRating: categoryTrends.summary.avgRating,
    };
  }, [categoryTrends]);

  const handlePredictionFieldChange = (
    field: keyof PredictionFormData,
    value: string | boolean,
  ) => {
    setPredictionForm((prev) => ({ ...prev, [field]: value }));
  };

  const OptionDropdown = ({
    options,
    value,
    onChange,
    label,
    id,
  }: {
    options: readonly { label: string; value: string }[];
    value: string;
    onChange: (v: string) => void;
    label: string;
    id: string;
  }) => (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="text-xs font-medium text-muted-foreground block"
      >
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-9 rounded-md border border-border bg-card px-3 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );

  const handlePredictSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPredictionError("");
    const price = Number.parseFloat(predictionForm.price);
    const discount = Number.parseFloat(predictionForm.discountPct);
    if (!predictionForm.productName.trim()) {
      setPredictionError("Product name is required.");
      return;
    }
    const validation = validateCategoryMatch(predictionForm.productName, modelCategory);
    if (!validation.isValid) {
      setPredictionError(validation.error || "Category validation failed.");
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setPredictionError("Price must be greater than 0.");
      return;
    }
    if (!Number.isFinite(discount) || discount < 0 || discount > 100) {
      setPredictionError("Discount must be between 0 and 100.");
      return;
    }
    try {
      setPredicting(true);
      setMonthlyTrendData([]);

      const months = OPTIONS.month.map((m) => m.value);
      const predictionCacheKey = `prediction_${modelCategory}_${JSON.stringify({
        ...predictionForm,
        category: modelCategory,
        months,
      })}`;
      const cachedPrediction = getClientCache<{
        prediction: SinglePredictionResult;
        monthlyPredictions: Array<{
          month: string;
          prediction: SinglePredictionResult;
        }>;
      }>(predictionCacheKey);
      if (cachedPrediction) {
        const monthlyFromCache =
          Array.isArray(cachedPrediction.monthlyPredictions) &&
          cachedPrediction.monthlyPredictions.length > 0
            ? cachedPrediction.monthlyPredictions
            : monthlyPredictionsFromApi({
                prediction: cachedPrediction.prediction as Record<
                  string,
                  unknown
                >,
              });
        const selectedFromCache = pickPredictionForMonth(
          monthlyFromCache,
          predictionForm.month,
          cachedPrediction.prediction,
        );
        if (selectedFromCache) {
          setPredictionResult(selectedFromCache);
          setMonthlyTrendData(
            monthlyFromCache.map((p) => ({
              label: p.month,
              predictedSales: Math.round(p.prediction.predictedSales),
            })),
          );
          toast.success(
            "Prediction generated successfully. Now you can download report.",
          );
          setPredicting(false);
          return;
        }
      }
      const res = await fetch("/api/trends/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...predictionForm,
          category: modelCategory,
          months,
        }),
      });
      const data = (await res.json()) as Record<string, unknown>;
      if (!res.ok) throw new Error(String(data?.error || "Prediction failed"));

      const monthlyPredictions = monthlyPredictionsFromApi(data);
      const rootPrediction = data.prediction;
      const selectedPrediction = pickPredictionForMonth(
        monthlyPredictions,
        predictionForm.month,
        rootPrediction,
      );
      if (!selectedPrediction) {
        throw new Error("Could not read prediction results. Please try again.");
      }
      setClientCache(
        predictionCacheKey,
        {
          prediction: rootPrediction,
          monthlyPredictions,
        },
        60_000,
      );

      setPredictionResult(selectedPrediction);
      setMonthlyTrendData(
        monthlyPredictions.map((p) => ({
          label: p.month,
          predictedSales: Math.round(p.prediction.predictedSales),
        })),
      );
      toast.success(
        "Prediction generated successfully. Now you can download report.",
      );
      try {
        const response = await fetch("/api/trends/predict/history?limit=15", {
          credentials: "include",
        });
        if (response.ok) {
          const payload = await response.json();
          setHistoryItems(Array.isArray(payload?.items) ? payload.items : []);
        }
      } catch {
        // Best-effort refresh only.
      }
    } catch (error) {
      setPredictionError(
        error instanceof Error ? error.message : "Prediction failed",
      );
    } finally {
      setPredicting(false);
    }
  };

  if (!category) {
    return <div>Category not found</div>;
  }

  return (
    <div className="min-h-full">
      {/* Back Button */}
      <div className="mb-4 md:mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <Link href="/dashboard/trends">
          <Button variant="ghost" className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back to Categories
          </Button>
        </Link>
        <ReportGenerator
          className="h-10 bg-foreground text-background"
          getReportData={() => ({
            reportTitle: `${category.name} Category Report`,
            filePrefix: `${categoryId}-category`,
            category: {
              name: category.name,
              tag: category.tag,
              description: category.description,
            },
            summary: categoryTrends
              ? {
                  totalSales: categoryTrends.summary.totalSales,
                  totalPredictedSales:
                    categoryTrends.summary.totalPredictedSales,
                  totalProducts: categoryTrends.summary.totalProducts,
                  avgPrice: categoryTrends.summary.avgPrice,
                  avgRating: categoryTrends.summary.avgRating,
                  growthPct: categoryTrends.summary.growthPct,
                }
              : undefined,
            insights: categoryTrends?.insights,
            chartData: categoryTrends?.chartData,
            prediction: predictionResult
              ? {
                  productName: predictionResult.productName,
                  category: predictionResult.category,
                  predictedSales: predictionResult.predictedSales,
                  salesPotentialScore: predictionResult.salesPotentialScore,
                  salesPotentialCategory:
                    predictionResult.salesPotentialCategory,
                  discountedPrice: predictionResult.discountedPrice,
                  productAgeStage: predictionResult.productAgeStage,
                  priceCategory: predictionResult.priceCategory,
                }
              : undefined,
            seasonalTrend:
              monthlyTrendData.length > 0 ? monthlyTrendData : undefined,
            predictionInputs:
              predictionResult && Object.keys(predictionForm).length > 0
                ? {
                    "Product Name": predictionForm.productName,
                    Price: predictionForm.price,
                    Discount: predictionForm.discountPct,
                    Month: predictionForm.month,
                    City: predictionForm.city,
                    Gender: predictionForm.gender,
                    Color: predictionForm.color,
                    Material: predictionForm.material,
                    Combo: predictionForm.isCombo,
                    "Flash Sale": predictionForm.isFlashSale,
                  }
                : undefined,
          })}
        />
      </div>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 md:mb-8"
      >
        <div className="flex items-center gap-3 md:gap-4 mb-4">
          <div className="text-4xl md:text-6xl">{category.emoji}</div>
          <div>
            <h1 className="text-2xl md:text-4xl font-bold text-foreground mb-2">
              {category.name}
            </h1>
            <span
              className={`inline-block px-2 md:px-3 py-1 text-xs md:text-sm font-semibold rounded-full border ${category.tagColor}`}
            >
              {category.tag}
            </span>
          </div>
        </div>
        <p className="text-muted-foreground text-base md:text-lg">
          {category.description}
        </p>
      </motion.div>

      {/* Stats Cards */}
      {categoryLoading && (
        <div className="mb-6 md:mb-8 grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
          <div className="h-28 rounded-xl border border-slate-200 bg-white animate-pulse" />
          <div className="h-28 rounded-xl border border-slate-200 bg-white animate-pulse" />
          <div className="h-28 rounded-xl border border-slate-200 bg-white animate-pulse" />
        </div>
      )}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4 mb-6 md:mb-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="p-4 md:p-6 border-2 border-border bg-card/80">
            <div className="flex items-center gap-2 md:gap-3 mb-2">
              <DollarSign className="w-4 h-4 md:w-5 md:h-5 text-foreground" />
              <span className="text-xs md:text-sm text-muted-foreground">
                Total Sales
              </span>
            </div>
            <p className="text-xl md:text-2xl font-bold text-foreground">
              PKR {Math.round(metrics.totalSales).toLocaleString()}
            </p>
            <p className="text-[10px] md:text-xs text-muted-foreground mt-1">
              {metrics.salesGrowthPct >= 0 ? "+" : ""}
              {metrics.salesGrowthPct.toFixed(1)}% from first to last month
            </p>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="p-4 md:p-6 border-2 border-border bg-card/80">
            <div className="flex items-center gap-2 md:gap-3 mb-2">
              <Package className="w-4 h-4 md:w-5 md:h-5 text-foreground" />
              <span className="text-xs md:text-sm text-muted-foreground">
                Products
              </span>
            </div>
            <p className="text-xl md:text-2xl font-bold text-foreground">
              {Math.round(metrics.totalProducts).toLocaleString()}
            </p>
            <p className="text-[10px] md:text-xs text-muted-foreground mt-1">
              Records in this category
            </p>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="p-4 md:p-6 border-2 border-border bg-card/80">
            <div className="flex items-center gap-2 md:gap-3 mb-2">
              <Calendar className="w-4 h-4 md:w-5 md:h-5 text-foreground" />
              <span className="text-xs md:text-sm text-muted-foreground">
                Avg. Price
              </span>
            </div>
            <p className="text-xl md:text-2xl font-bold text-foreground">
              PKR {metrics.avgPrice.toFixed(0)}
            </p>
            <p className="text-[10px] md:text-xs text-muted-foreground mt-1">
              Actual average from dataset
            </p>
          </Card>
        </motion.div>
      </div>

      {/* Key Insights - derived from API data */}
      {categoryTrends?.insights && categoryTrends.insights.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
        >
          <Card className="p-4 md:p-6 border-2 border-border bg-muted/35">
            <h3 className="text-lg md:text-xl font-bold text-foreground mb-4">
              Key Insights
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {categoryTrends.insights.map((insight: string, index: number) => (
                <div key={index} className="flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-foreground mt-2" />
                  <span className="text-muted-foreground">{insight}</span>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      )}

      {/* Predict New Product */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
      >
        <Card className="border border-border p-4 md:p-6 bg-card/80">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-8 h-8 rounded-lg bg-foreground flex items-center justify-center text-background">
              <Lightbulb className="w-4 h-4" />
            </div>
            <h2 className="text-xl font-bold text-foreground">
              Predict a {category.name} Product
            </h2>
          </div>
          <p className="text-muted-foreground text-sm mb-5 ml-11">
            Select options below and run prediction.
          </p>

          <form onSubmit={handlePredictSubmit} className="space-y-6">
            {/* Product Name + Category */}
            <div className="flex flex-wrap items-end gap-4">
              <div className="space-y-1 flex-1 min-w-45">
                <label
                  htmlFor="cp-name"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Product Name
                </label>
                <Input
                  id="cp-name"
                  placeholder={`New ${category.name}`}
                  value={predictionForm.productName}
                  onChange={(e) =>
                    handlePredictionFieldChange("productName", e.target.value)
                  }
                />
              </div>
              <div className="text-sm text-muted-foreground">
                Category:{" "}
                <span className="font-medium text-foreground">
                  {modelCategory}
                </span>
              </div>
            </div>

            {/* Price & Discount - user input */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="cp-price"
                  className="text-xs font-medium text-muted-foreground block"
                >
                  Price (PKR)
                </label>
                <Input
                  id="cp-price"
                  type="number"
                  min="1"
                  placeholder="1000"
                  value={predictionForm.price}
                  onChange={(e) =>
                    handlePredictionFieldChange("price", e.target.value)
                  }
                  className="h-9"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="cp-discount"
                  className="text-xs font-medium text-muted-foreground block"
                >
                  Discount (%)
                </label>
                <Input
                  id="cp-discount"
                  type="number"
                  min="0"
                  max="100"
                  placeholder="30"
                  value={predictionForm.discountPct}
                  onChange={(e) =>
                    handlePredictionFieldChange("discountPct", e.target.value)
                  }
                  className="h-9"
                />
              </div>
            </div>

            {/* City, Gender, Color */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <OptionDropdown
                id="cp-city"
                label="City"
                options={OPTIONS.city}
                value={predictionForm.city || "Karachi"}
                onChange={(v) => handlePredictionFieldChange("city", v)}
              />
              <OptionDropdown
                id="cp-gender"
                label="Gender"
                options={OPTIONS.gender}
                value={predictionForm.gender || "Unisex"}
                onChange={(v) => handlePredictionFieldChange("gender", v)}
              />
              <OptionDropdown
                id="cp-color"
                label="Color"
                options={OPTIONS.color}
                value={predictionForm.color || "Black"}
                onChange={(v) => handlePredictionFieldChange("color", v)}
              />
            </div>

            {/* Sleeve (T-Shirt only) + Material */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {modelCategory === "T-Shirt" && (
                <OptionDropdown
                  id="cp-sleeve"
                  label="Sleeve Type"
                  options={OPTIONS.sleeveType}
                  value={predictionForm.sleeveType || "Half Sleeve"}
                  onChange={(v) => handlePredictionFieldChange("sleeveType", v)}
                />
              )}
              <OptionDropdown
                id="cp-material"
                label="Material"
                options={
                  (
                    OPTIONS.material[
                      modelCategory as keyof typeof OPTIONS.material
                    ] as readonly string[] | undefined
                  )?.map((m) => ({ label: m, value: m })) ?? [
                    { label: "Cotton", value: "Cotton" },
                  ]
                }
                value={predictionForm.material || "Cotton"}
                onChange={(v) => handlePredictionFieldChange("material", v)}
              />
            </div>

            {/* Toggles + Submit */}
            <div className="flex flex-wrap items-center gap-6 pt-2">
              <label className="text-sm text-muted-foreground flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={predictionForm.isCombo}
                  onChange={(e) =>
                    handlePredictionFieldChange("isCombo", e.target.checked)
                  }
                  className="rounded"
                />
                Combo Item
              </label>
              <Button type="submit" disabled={predicting}>
                {predicting ? "Predicting..." : "Run Prediction"}
              </Button>
            </div>

            {predictionError && (
              <p className="text-sm text-red-600 font-medium">
                {predictionError}
              </p>
            )}
          </form>

          {predictionResult && (
            <div className="mt-5 rounded-xl border border-border bg-muted/30 p-5">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="font-bold text-foreground text-base">
                    {predictionResult.productName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {predictionResult.category} &middot;{" "}
                    {predictionResult.priceCategory} &middot; Age:{" "}
                    {predictionResult.productAgeStage}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold px-3 py-1 rounded-full ${
                    predictionResult.salesPotentialCategory === "High Potential"
                      ? "bg-foreground text-background"
                      : predictionResult.salesPotentialCategory ===
                          "Medium Potential"
                        ? "bg-muted text-foreground"
                        : predictionResult.salesPotentialCategory ===
                            "Low-Medium Potential"
                          ? "bg-muted/70 text-muted-foreground"
                          : "bg-muted/70 text-muted-foreground"
                  }`}
                >
                  {predictionResult.salesPotentialCategory}
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <div className="rounded-lg border border-border bg-card/80 p-3 text-center">
                  <p className="text-2xl font-bold text-foreground">
                    {Math.round(
                      predictionResult.predictedSales,
                    ).toLocaleString()}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Predicted Sales
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-card/80 p-3 text-center">
                  <p className="text-2xl font-bold text-foreground">
                    {(Number.isFinite(predictionResult.salesPotentialScore)
                      ? predictionResult.salesPotentialScore
                      : 0
                    ).toFixed(1)}
                    %
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Potential Score
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-card/80 p-3 text-center">
                  <p className="text-2xl font-bold text-foreground">
                    PKR{" "}
                    {Math.round(
                      Number.isFinite(predictionResult.discountedPrice)
                        ? predictionResult.discountedPrice
                        : 0,
                    ).toLocaleString()}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Discounted Price
                  </p>
                </div>
              </div>

              {monthlyTrendData.length > 0 && (
                <div className="mt-6 pt-5 border-t border-border">
                  <h3 className="text-base font-bold text-foreground mb-4">
                    Predicted Sales Trend by Month
                  </h3>
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={monthlyTrendData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--border)"
                      />
                      <XAxis dataKey="label" stroke="var(--muted-foreground)" />
                      <YAxis stroke="var(--muted-foreground)" />
                      <Tooltip contentStyle={chartTooltipStyle} />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="predictedSales"
                        stroke="var(--foreground)"
                        strokeWidth={2}
                        dot={{ r: 4 }}
                        name="Predicted Sales"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.85 }}
        className="mt-6"
      >
        <Card className="border border-border p-4 md:p-6 bg-card/80">
          <h3 className="text-lg font-bold text-foreground mb-3">
            Past Predictions{" "}
            {user?.role === "admin" ? "(All Users)" : "(Your History)"}
          </h3>
          {historyItems.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No predictions found yet.
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {historyItems.map((item, index) => (
                <div
                  key={`${item.createdAt ?? "na"}-${index}`}
                  className="rounded-lg border border-border/70 bg-muted/30 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground">
                      {String(item?.input?.productName ?? "Product")} -{" "}
                      {String(item?.input?.category ?? "Category")}
                    </p>
                    <span className="text-xs text-muted-foreground">
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleString()
                        : "N/A"}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Predicted:{" "}
                    {Number(item?.output?.predictedSales ?? 0).toLocaleString()}{" "}
                    | Potential:{" "}
                    {String(item?.output?.salesPotentialCategory ?? "N/A")} |
                    Source: {String(item?.source ?? "N/A")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </motion.div>
    </div>
  );
}
