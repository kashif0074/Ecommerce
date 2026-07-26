import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

type CsvRow = Record<string, string>;
const CATEGORY_CACHE_TTL_MS = 20_000;
const categoryCache = new Map<string, { payload: any; expiresAt: number }>();

function parseNumber(value: string | undefined, fallback = 0): number {
  const parsed = Number.parseFloat((value ?? "").replace(/,/g, "").trim());
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseCsv(content: string): CsvRow[] {
  const rows: string[][] = [];
  let current = "";
  let row: string[] = [];
  let inQuotes = false;

  for (let index = 0; index < content.length; index += 1) {
    const char = content[index];
    const next = content[index + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        current += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === "," && !inQuotes) {
      row.push(current);
      current = "";
      continue;
    }

    if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") {
        index += 1;
      }

      if (current.length > 0 || row.length > 0) {
        row.push(current);
        rows.push(row);
        row = [];
        current = "";
      }
      continue;
    }

    current += char;
  }

  if (current.length > 0 || row.length > 0) {
    row.push(current);
    rows.push(row);
  }

  if (rows.length === 0) {
    return [];
  }

  const headers = rows[0].map((header) => header.trim());
  return rows.slice(1).map((values) => {
    const mapped: CsvRow = {};
    headers.forEach((header, index) => {
      mapped[header] = (values[index] ?? "").trim();
    });
    return mapped;
  });
}

const slugToCategory: Record<string, string> = {
  "t-shirts": "T-Shirt",
  jeans: "Jeans",
  shoes: "Shoes",
  socks: "Socks",
  shorts: "Shorts",
};

const monthOrder = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const seasonToMonths: Record<string, string[]> = {
  Winter: ["Dec", "Jan", "Feb"],
  Spring: ["Mar", "Apr", "May"],
  Summer: ["Jun", "Jul", "Aug"],
  Fall: ["Sep", "Oct", "Nov"],
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ categoryId: string }> },
) {
  try {
    const { categoryId } = await params;
    const category = slugToCategory[categoryId];

    if (!category) {
      return NextResponse.json({ error: "Unknown category" }, { status: 404 });
    }

    const backendDir = path.resolve(process.cwd(), "../Backend");
    const predictionsPath = path.join(
      backendDir,
      "future_sales_predictions.csv",
    );
    const stat = await fs.stat(predictionsPath);
    const cacheKey = `${category}:${stat.mtimeMs}`;
    const now = Date.now();
    const cached = categoryCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      return NextResponse.json(cached.payload, {
        headers: { "Cache-Control": "public, max-age=10, stale-while-revalidate=30" },
      });
    }

    const csvContent = await fs.readFile(predictionsPath, "utf-8");
    const rows = parseCsv(csvContent).filter(
      (row) => row.Category === category,
    );

    const seasonMap = new Map<
      string,
      {
        currentSales: number;
        predictedSales: number;
        products: number;
      }
    >();

    for (const row of rows) {
      const season = row.Season || "Unknown";
      if (!seasonMap.has(season)) {
        seasonMap.set(season, {
          currentSales: 0,
          predictedSales: 0,
          products: 0,
        });
      }

      const bucket = seasonMap.get(season)!;
      bucket.currentSales += parseNumber(row.Sales, 0);
      bucket.predictedSales += parseNumber(row.Predicted_Future_Sales, 0);
      bucket.products += 1;
    }

    const monthMap = new Map<
      string,
      { currentSales: number; predictedSales: number; products: number }
    >();
    for (const [season, values] of seasonMap.entries()) {
      const months = seasonToMonths[season];
      if (!months) {
        continue;
      }
      for (const month of months) {
        const bucket = monthMap.get(month) ?? {
          currentSales: 0,
          predictedSales: 0,
          products: 0,
        };
        bucket.currentSales += values.currentSales / 3;
        bucket.predictedSales += values.predictedSales / 3;
        bucket.products += values.products / 3;
        monthMap.set(month, bucket);
      }
    }

    const chartData = monthOrder
      .filter((month) => monthMap.has(month))
      .map((month) => {
        const values = monthMap.get(month)!;
        return {
          label: month,
          currentSales: Math.round(values.currentSales),
          predictedSales: Math.round(values.predictedSales),
          products: Math.round(values.products),
        };
      });

    const totalSales = rows.reduce(
      (sum, row) => sum + parseNumber(row.Sales, 0),
      0,
    );
    const totalPredictedSales = rows.reduce(
      (sum, row) => sum + parseNumber(row.Predicted_Future_Sales, 0),
      0,
    );
    const totalProducts = rows.length;
    const avgPrice =
      totalProducts > 0
        ? rows.reduce((sum, row) => sum + parseNumber(row.Price, 0), 0) /
          totalProducts
        : 0;
    const avgRating =
      totalProducts > 0
        ? rows.reduce((sum, row) => sum + parseNumber(row.Avg_Rating, 0), 0) /
          totalProducts
        : 0;
    const growthPct =
      totalSales > 0
        ? ((totalPredictedSales - totalSales) / totalSales) * 100
        : 0;

    // Derive insights from actual data
    const peakMonth =
      chartData.length > 0
        ? chartData.reduce((a, b) =>
            a.currentSales > b.currentSales ? a : b,
          ).label
        : null;

    const materialSales = new Map<string, number>();
    for (const row of rows) {
      const mat = row.Material || "Other";
      const sales = parseNumber(row.Sales, 0);
      materialSales.set(mat, (materialSales.get(mat) || 0) + sales);
    }
    const topMaterials = Array.from(materialSales.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([m]) => m);

    const insights: string[] = [];
    if (peakMonth) {
      insights.push(`Peak month: ${peakMonth}`);
    }
    if (topMaterials.length > 0) {
      insights.push(`Top materials by sales: ${topMaterials.join(", ")}`);
    }
    insights.push(`Average price: PKR ${Number(avgPrice.toFixed(0)).toLocaleString()}`);
    if (Math.abs(growthPct) >= 0.1) {
      insights.push(
        `Predicted growth: ${growthPct >= 0 ? "+" : ""}${growthPct.toFixed(1)}%`,
      );
    }
    insights.push(`${totalProducts.toLocaleString()} products in dataset`);

    const payload = {
      category,
      chartData,
      insights,
      summary: {
        totalSales: Math.round(totalSales),
        totalPredictedSales: Math.round(totalPredictedSales),
        totalProducts,
        avgPrice: Number(avgPrice.toFixed(0)),
        avgRating: Number(avgRating.toFixed(1)),
        growthPct: Number(growthPct.toFixed(1)),
      },
    };
    categoryCache.set(cacheKey, {
      payload,
      expiresAt: now + CATEGORY_CACHE_TTL_MS,
    });
    return NextResponse.json(payload, {
      headers: { "Cache-Control": "public, max-age=10, stale-while-revalidate=30" },
    });
  } catch (error) {
    console.error("Failed to load category trends", error);
    return NextResponse.json(
      { error: "Failed to load category trend data" },
      { status: 500 },
    );
  }
}
