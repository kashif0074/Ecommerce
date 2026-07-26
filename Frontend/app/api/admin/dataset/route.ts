import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/auth";
import { promises as fs } from "fs";
import path from "path";
import { spawn } from "child_process";
import { randomUUID } from "crypto";

export const runtime = "nodejs";

const REGISTRY_FILE = path.resolve(process.cwd(), "../Backend/datasets_registry.json");
const CONFIG_FILE = path.resolve(process.cwd(), "../Backend/active_dataset.json");

interface DatasetEntry {
  id: string;
  name: string;
  fileName: string;
  filePath: string;
  rows: number;
  isActive: boolean;
  uploadedAt: string;
}

async function getRegistry(): Promise<DatasetEntry[]> {
  try {
    const raw = await fs.readFile(REGISTRY_FILE, "utf-8");
    return JSON.parse(raw) as DatasetEntry[];
  } catch {
    // If not exists, create default registry with baseline dataset
    const defaultRegistry: DatasetEntry[] = [
      {
        id: "baseline",
        name: "Daraz E-Commerce Baseline Dataset (500k)",
        fileName: "daraz_multicategory_pakistan_500k.csv",
        filePath: "daraz_multicategory_pakistan_500k.csv",
        rows: 500006,
        isActive: true,
        uploadedAt: new Date().toISOString(),
      },
    ];
    await fs.mkdir(path.dirname(REGISTRY_FILE), { recursive: true });
    await fs.writeFile(REGISTRY_FILE, JSON.stringify(defaultRegistry, null, 2), "utf-8");
    return defaultRegistry;
  }
}

async function ensureAdmin(request: NextRequest): Promise<NextResponse | null> {
  const authUser = authenticateRequest(request);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (authUser.role !== "admin") {
    return NextResponse.json(
      { error: "Forbidden: Admin access required" },
      { status: 403 },
    );
  }
  return null;
}

export async function GET(request: NextRequest) {
  try {
    const authError = await ensureAdmin(request);
    if (authError) return authError;

    const datasets = await getRegistry();
    return NextResponse.json({ datasets });
  } catch (error) {
    console.error("List datasets error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const authError = await ensureAdmin(request);
    if (authError) return authError;

    const { datasetId } = await request.json();
    if (!datasetId) {
      return NextResponse.json({ error: "Missing datasetId parameter" }, { status: 400 });
    }

    const registry = await getRegistry();
    const target = registry.find((d) => d.id === datasetId);
    if (!target) {
      return NextResponse.json({ error: "Dataset not found" }, { status: 404 });
    }

    // Set active in registry
    const updated = registry.map((d) => ({
      ...d,
      isActive: d.id === datasetId,
    }));
    await fs.writeFile(REGISTRY_FILE, JSON.stringify(updated, null, 2), "utf-8");

    // Set active in configuration file
    await fs.writeFile(
      CONFIG_FILE,
      JSON.stringify({ active: target.filePath }, null, 2),
      "utf-8",
    );

    // Trigger retraining background job
    const backendDir = path.resolve(process.cwd(), "../Backend");
    const jobsDir = path.join(backendDir, "upload_jobs");
    await fs.mkdir(jobsDir, { recursive: true });
    
    const jobId = randomUUID().replace(/-/g, "");
    const statusPath = path.join(jobsDir, `${jobId}.json`);

    await fs.writeFile(
      statusPath,
      JSON.stringify(
        {
          status: "queued",
          progress: 5,
          message: `Activating dataset ${target.name}`,
          fileName: target.fileName,
          createdAt: new Date().toISOString(),
        },
        null,
        2,
      ),
      "utf-8",
    );

    // Spawn background training job
    const processRun = spawn(
      "python",
      ["retrain_active.py", statusPath],
      {
        cwd: backendDir,
        stdio: "ignore",
        windowsHide: true,
        detached: true,
      },
    );
    processRun.unref();

    return NextResponse.json({
      message: "Dataset activated successfully. Retraining started.",
      jobId,
      status: "queued",
      progress: 5,
    });
  } catch (error) {
    console.error("Activate dataset error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
