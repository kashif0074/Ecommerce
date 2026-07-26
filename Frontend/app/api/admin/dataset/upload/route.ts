import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/auth";
import { promises as fs } from "fs";
import path from "path";
import { spawn } from "child_process";
import { randomUUID } from "crypto";

export const runtime = "nodejs";

const REQUIRED_COLUMNS = [
  "Product_Name",
  "Category",
  "Gender",
  "Color",
  "Sleeve_Type",
  "Material",
  "Combo_Item",
  "Price",
  "Discount_Pct",
  "City",
  "Sales",
];

function parseCsv(content: string): string[][] {
  const rows: string[][] = [];
  let current = "";
  let row: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < content.length; i += 1) {
    const char = content[i];
    const next = content[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        current += '"';
        i += 1;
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
        i += 1;
      }
      row.push(current);
      rows.push(row);
      row = [];
      current = "";
      continue;
    }

    current += char;
  }

  if (current.length > 0 || row.length > 0) {
    row.push(current);
    rows.push(row);
  }

  return rows.filter((r) => !(r.length === 1 && r[0].trim() === ""));
}

function validateHeader(header: string[]) {
  const normalized = header.map((h) => h.trim());
  const missing = REQUIRED_COLUMNS.filter((col) => !normalized.includes(col));
  const extra = normalized.filter((col) => !REQUIRED_COLUMNS.includes(col));
  const hasExactOrder =
    normalized.length === REQUIRED_COLUMNS.length &&
    normalized.every((col, index) => col === REQUIRED_COLUMNS[index]);

  return { missing, extra, hasExactOrder };
}

function validateRows(rows: string[][]): string[] {
  const errors: string[] = [];
  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    if (row.length !== REQUIRED_COLUMNS.length) {
      errors.push(
        `Row ${i + 1} has ${row.length} columns; expected ${REQUIRED_COLUMNS.length}.`,
      );
      if (errors.length >= 5) break;
      continue;
    }

    const numericChecks: Array<{ key: string; index: number }> = [
      { key: "Price", index: 7 },
      { key: "Discount_Pct", index: 8 },
      { key: "Sales", index: 10 },
    ];

    for (const check of numericChecks) {
      const value = (row[check.index] ?? "").toString().trim();
      const num = Number.parseFloat(value);
      if (!Number.isFinite(num)) {
        errors.push(
          `Row ${i + 1} column ${check.key} must be numeric; got "${value}".`,
        );
        break;
      }
    }

    if (errors.length >= 5) break;
  }

  return errors;
}

function startAppendAndRetrain(
  backendDir: string,
  uploadedCsvPath: string,
  jobStatusPath: string,
  deduplicate: boolean,
): void {
  const process = spawn(
    "python",
    ["append_and_retrain.py", uploadedCsvPath, deduplicate ? "1" : "0", jobStatusPath],
    {
      cwd: backendDir,
      stdio: "ignore",
      windowsHide: true,
      detached: true,
    },
  );
  process.unref();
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

    const jobId = request.nextUrl.searchParams.get("jobId") ?? "";
    if (!/^[a-zA-Z0-9_-]+$/.test(jobId)) {
      return NextResponse.json({ error: "Invalid jobId" }, { status: 400 });
    }

    const backendDir = path.resolve(process.cwd(), "../Backend");
    const jobsDir = path.join(backendDir, "upload_jobs");
    const statusPath = path.join(jobsDir, `${jobId}.json`);

    const content = await fs.readFile(statusPath, "utf-8");
    const parsed = JSON.parse(content);
    return NextResponse.json({ jobId, ...parsed });
  } catch (error) {
    return NextResponse.json({ error: "Job status not found" }, { status: 404 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const authError = await ensureAdmin(request);
    if (authError) return authError;

    const formData = await request.formData();
    const dataset = formData.get("dataset");
    const deduplicate =
      String(formData.get("deduplicate") ?? "false").toLowerCase() === "true";
    if (!(dataset instanceof File)) {
      return NextResponse.json(
        { error: "Missing CSV file in field 'dataset'." },
        { status: 400 },
      );
    }

    if (!dataset.name.toLowerCase().endsWith(".csv")) {
      return NextResponse.json({ error: "Only CSV files are allowed." }, { status: 400 });
    }

    const content = await dataset.text();
    if (!content.trim()) {
      return NextResponse.json({ error: "Uploaded file is empty." }, { status: 400 });
    }

    const rows = parseCsv(content);
    if (rows.length < 2) {
      return NextResponse.json(
        { error: "CSV must contain a header and at least one data row." },
        { status: 400 },
      );
    }

    const headerValidation = validateHeader(rows[0]);
    if (
      headerValidation.missing.length > 0 ||
      headerValidation.extra.length > 0 ||
      !headerValidation.hasExactOrder
    ) {
      return NextResponse.json(
        {
          error: "CSV columns must exactly match training dataset columns and order.",
          missingColumns: headerValidation.missing,
          extraColumns: headerValidation.extra,
          expectedColumns: REQUIRED_COLUMNS,
        },
        { status: 400 },
      );
    }

    const rowErrors = validateRows(rows);
    if (rowErrors.length > 0) {
      return NextResponse.json(
        { error: "CSV row validation failed.", details: rowErrors },
        { status: 400 },
      );
    }

    const backendDir = path.resolve(process.cwd(), "../Backend");
    const jobsDir = path.join(backendDir, "upload_jobs");
    await fs.mkdir(jobsDir, { recursive: true });
    
    const jobId = randomUUID().replace(/-/g, "");
    const uploadedTmpPath = path.join(jobsDir, `upload_tmp_${jobId}.csv`);
    await fs.writeFile(uploadedTmpPath, content, "utf-8");

    const datasetsDir = path.join(backendDir, "datasets");
    const targetFileName = `upload_${jobId}.csv`;
    const targetFilePath = path.join(datasetsDir, targetFileName);
    const relativeFilePath = `datasets/${targetFileName}`;

    // Clean and save the dataset using python script
    const cleaningResult = await new Promise<string>((resolve, reject) => {
      const processRun = spawn(
        "python",
        ["clean_and_save_dataset.py", uploadedTmpPath, targetFilePath, deduplicate ? "1" : "0"],
        {
          cwd: backendDir,
          stdio: ["pipe", "pipe", "pipe"],
          windowsHide: true,
        }
      );

      let stdout = "";
      let stderr = "";
      processRun.stdout.on("data", (chunk) => { stdout += chunk.toString(); });
      processRun.stderr.on("data", (chunk) => { stderr += chunk.toString(); });
      processRun.on("close", (code) => {
        if (code !== 0) {
          reject(new Error(stderr || `Dataset cleaning process exited with code ${code}`));
        } else {
          resolve(stdout.trim());
        }
      });
    });

    // Cleanup temp file
    await fs.unlink(uploadedTmpPath).catch(() => {});

    const parsedClean = JSON.parse(cleaningResult);
    if (parsedClean.error) {
      return NextResponse.json({ error: parsedClean.error }, { status: 400 });
    }

    // Append to registry
    const registryPath = path.join(backendDir, "datasets_registry.json");
    let registry: any[] = [];
    try {
      const rawReg = await fs.readFile(registryPath, "utf-8");
      registry = JSON.parse(rawReg);
    } catch {
      registry = [
        {
          id: "baseline",
          name: "Daraz E-Commerce Baseline Dataset (500k)",
          fileName: "daraz_multicategory_pakistan_500k.csv",
          filePath: "daraz_multicategory_pakistan_500k.csv",
          rows: 500006,
          isActive: true,
          uploadedAt: new Date().toISOString(),
        }
      ];
    }

    const newEntry = {
      id: jobId,
      name: dataset.name,
      fileName: dataset.name,
      filePath: relativeFilePath,
      rows: parsedClean.rows,
      isActive: false,
      uploadedAt: new Date().toISOString()
    };
    registry.push(newEntry);
    await fs.writeFile(registryPath, JSON.stringify(registry, null, 2), "utf-8");

    return NextResponse.json({
      message: "Dataset uploaded and cleaned successfully. You can activate it below.",
      dataset: newEntry,
      report: parsedClean.report
    });
  } catch (error) {
    console.error("Admin dataset upload error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
