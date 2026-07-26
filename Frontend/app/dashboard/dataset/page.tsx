"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Upload, Download, Loader2, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";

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

export default function DatasetPage() {
  const [deduplicateOnUpload, setDeduplicateOnUpload] = useState(false);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<{
    status: string;
    progress: number;
    message?: string;
  } | null>(null);
  const [preprocessingReport, setPreprocessingReport] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [uploadError, setUploadError] = useState<{
    message: string;
    missingColumns?: string[];
    extraColumns?: string[];
    details?: string[];
    expectedColumns?: string[];
  } | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDownloadingSample, setIsDownloadingSample] = useState(false);
  const [uploadResult, setUploadResult] = useState<{
    rows: number;
    rowsAppended: number;
    totalRows?: number;
    fileName: string;
    retrained: boolean;
    refreshed: boolean;
  } | null>(null);

  const [datasets, setDatasets] = useState<any[]>([]);
  const [loadingDatasets, setLoadingDatasets] = useState(false);

  const fetchDatasets = async () => {
    try {
      setLoadingDatasets(true);
      const response = await fetch("/api/admin/dataset", { credentials: "include" });
      if (!response.ok) throw new Error("Failed to load datasets");
      const data = await response.json();
      setDatasets(Array.isArray(data.datasets) ? data.datasets : []);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load dataset list.");
    } finally {
      setLoadingDatasets(false);
    }
  };

  const onActivateDataset = async (datasetId: string) => {
    try {
      toast.loading("Initiating activation...", { id: "activate-job" });
      const response = await fetch("/api/admin/dataset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ datasetId }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Failed to activate dataset");
      
      const jobId = String(payload.jobId ?? "");
      if (!jobId) {
        throw new Error("Missing job id from activation response");
      }
      
      setActiveJobId(jobId);
      localStorage.setItem("datasetUploadJobId", jobId);
      setJobStatus({
        status: String(payload.status ?? "queued"),
        progress: Number(payload.progress ?? 0),
        message: payload.message,
      });
      
      toast.success("Activation job started in background.", { id: "activate-job" });
    } catch (error: any) {
      toast.error(error.message || "Failed to activate dataset", { id: "activate-job" });
    }
  };

  const columnsPreview = useMemo(() => REQUIRED_COLUMNS.join(", "), []);

  const pollJobStatus = async (jobId: string) => {
    const response = await fetch(
      `/api/admin/dataset/upload?jobId=${encodeURIComponent(jobId)}`,
      {
        method: "GET",
        credentials: "include",
      },
    );
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload?.error || "Failed to fetch upload status");
    }

    setJobStatus({
      status: String(payload.status ?? "queued"),
      progress: Number(payload.progress ?? 0),
      message: payload.message,
    });

    if (payload.status === "completed") {
      setUploadResult({
        rows: payload?.rows ?? 0,
        rowsAppended: payload?.result?.rowsAppended ?? 0,
        totalRows: payload?.result?.totalRows,
        fileName: payload?.fileName ?? "Uploaded CSV",
        retrained: Boolean(payload?.result?.retrained),
        refreshed: Boolean(payload?.result?.predictionsRefreshed),
      });
      setPreprocessingReport(
        (payload?.result?.preprocessingReport as Record<string, unknown>) ??
          null,
      );
      setActiveJobId(null);
      localStorage.removeItem("datasetUploadJobId");
      fetchDatasets();
      toast.success("Dataset job completed: retraining and refresh finished.");
      return true;
    }

    if (payload.status === "failed") {
      setUploadError({
        message: payload?.message || "Dataset append/retrain failed.",
      });
      setActiveJobId(null);
      localStorage.removeItem("datasetUploadJobId");
      toast.error(payload?.message || "Dataset job failed.");
      return true;
    }

    return false;
  };

  // On mount: load datasets and restore any in-progress job from localStorage
  useEffect(() => {
    fetchDatasets();
    const rememberedJob =
      typeof window !== "undefined"
        ? localStorage.getItem("datasetUploadJobId")
        : null;
    if (rememberedJob) {
      setActiveJobId(rememberedJob);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poll job status whenever activeJobId changes
  useEffect(() => {
    if (!activeJobId) return;
    let stopped = false;
    const tick = async () => {
      try {
        const done = await pollJobStatus(activeJobId);
        if (done) {
          stopped = true;
        }
      } catch (error) {
        setUploadError({ message: "Could not fetch background job status." });
      }
    };
    tick();
    const interval = setInterval(() => {
      if (!stopped) {
        void tick();
      }
    }, 2500);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeJobId]);

  const onUpload = async () => {
    if (!file) {
      toast.error("Please choose a CSV file first.");
      return;
    }

    setIsUploading(true);
    setUploadResult(null);
    setUploadError(null);
    setPreprocessingReport(null);
    try {
      const formData = new FormData();
      formData.append("dataset", file);
      formData.append("deduplicate", deduplicateOnUpload ? "true" : "false");

      const response = await fetch("/api/admin/dataset/upload", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const payload = await response.json();
      if (!response.ok) {
        setUploadError({
          message: payload?.error || "Upload failed",
          missingColumns: payload?.missingColumns,
          extraColumns: payload?.extraColumns,
          details: payload?.details,
          expectedColumns: payload?.expectedColumns,
        });
        toast.error(payload?.error || "Upload failed");
        return;
      }

      setUploadResult({
        rows: payload.dataset?.rows ?? 0,
        rowsAppended: 0,
        totalRows: undefined,
        fileName: payload.dataset?.name ?? "Uploaded CSV",
        retrained: false,
        refreshed: false,
      });
      setPreprocessingReport(payload.report || null);
      
      setFile(null);
      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      if (fileInput) fileInput.value = "";

      fetchDatasets();
      toast.success(payload.message || "Upload completed successfully.");
    } catch (error) {
      toast.error("Failed to upload dataset");
    } finally {
      setIsUploading(false);
    }
  };

  const onDownloadSample = async () => {
    setIsDownloadingSample(true);
    try {
      const response = await fetch("/api/admin/dataset/sample", {
        method: "GET",
        credentials: "include",
      });
      if (!response.ok) {
        const payload = await response.json();
        toast.error(payload?.error || "Failed to download sample");
        return;
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "dataset_sample.csv";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Sample CSV downloaded.");
    } catch (error) {
      toast.error("Failed to download sample CSV");
    } finally {
      setIsDownloadingSample(false);
    }
  };

  return (
    <div className="w-full space-y-10 pb-20">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="space-y-4"
      >
        <Badge className="border border-border bg-muted/40 px-4 py-1.5 text-[10px] font-black uppercase tracking-widest text-foreground">
          Admin
        </Badge>
        <h1
          className="text-5xl font-black tracking-tighter"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Dataset <span className="gradient-text">Manager.</span>
        </h1>
        <p className="text-lg text-muted-foreground font-medium leading-relaxed max-w-3xl">
          Upload a CSV with the exact training dataset columns. The system
          validates schema, cleans your upload, appends it to the existing
          training dataset, retrains the model, and regenerates trend outputs.
        </p>
      </motion.div>

      <Card className="glass-card border-border/70 shadow-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-2xl">
            <FileSpreadsheet className="w-6 h-6 text-foreground" />
            Upload User Dataset
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-foreground">
              Required columns (exact names and order):
            </p>
            <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground wrap-break-word">
              {columnsPreview}
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              className="block w-full text-sm text-muted-foreground file:mr-4 file:rounded-md file:border file:border-border file:bg-foreground file:px-4 file:py-2 file:text-background hover:file:bg-foreground/90"
            />
            <Button
              onClick={onUpload}
              disabled={!file || isUploading || Boolean(activeJobId)}
              className="sm:w-auto"
            >
              {isUploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Upload Dataset
                </>
              )}
            </Button>
          </div>

          {activeJobId && jobStatus && (
            <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2">
              <p className="text-sm font-semibold text-foreground">
                Background job running ({jobStatus.status})
              </p>
              <Progress
                value={Math.max(0, Math.min(100, jobStatus.progress))}
              />
              <p className="text-xs text-muted-foreground">
                {jobStatus.message ||
                  "Processing dataset and retraining model..."}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Job ID: {activeJobId}
              </p>
            </div>
          )}
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={deduplicateOnUpload}
              onChange={(event) => setDeduplicateOnUpload(event.target.checked)}
              className="h-4 w-4 rounded border-border bg-card"
            />
            Remove duplicate rows from uploaded CSV before appending
          </label>

          <div className="border-t border-border pt-4">
            <Button
              variant="outline"
              onClick={onDownloadSample}
              disabled={isDownloadingSample}
            >
              {isDownloadingSample ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Preparing...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Download Sample CSV
                </>
              )}
            </Button>
          </div>

          {uploadResult && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-foreground space-y-1">
              <p className="font-semibold text-emerald-500">✓ Upload Successful</p>
              <p>
                <strong>{uploadResult.fileName}</strong> stored with{" "}
                <strong>{uploadResult.rows.toLocaleString()}</strong> cleaned rows.
              </p>
              {uploadResult.retrained && (
                <p className="text-muted-foreground">Model was retrained and predictions refreshed.</p>
              )}
              <p className="text-muted-foreground text-xs mt-1">
                The dataset is now listed below. Click <strong>Activate</strong> to make it the active training source.
              </p>
            </div>
          )}

          {preprocessingReport && (
            <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm text-foreground space-y-3">
              <p className="font-semibold">Preprocessing report</p>
              <p>
                Input rows:{" "}
                <strong>{String(preprocessingReport.inputRows ?? 0)}</strong>,
                rows after cleaning:{" "}
                <strong>
                  {String(preprocessingReport.rowsAfterCleaning ?? 0)}
                </strong>
                , duplicates detected:{" "}
                <strong>
                  {String(preprocessingReport.duplicateRowsDetected ?? 0)}
                </strong>
                .
              </p>
              <p>
                Deduplication performed:{" "}
                <strong>
                  {String(preprocessingReport.deduplicated ?? false)}
                </strong>
                .
                {Number(preprocessingReport.duplicateRowsRemoved ?? 0) > 0 && (
                  <>
                    {" "}
                    Removed{" "}
                    <strong>
                      {String(preprocessingReport.duplicateRowsRemoved ?? 0)}
                    </strong>{" "}
                    duplicate rows.
                  </>
                )}
              </p>
            </div>
          )}

          {uploadError && (
            <div className="rounded-lg border border-border bg-destructive/10 p-4 text-sm text-destructive space-y-3">
              <p className="font-semibold">{uploadError.message}</p>

              {(uploadError.missingColumns?.length ?? 0) > 0 && (
                <div>
                  <p className="font-semibold">Missing columns</p>
                  <p className="text-destructive/80">
                    {uploadError.missingColumns?.join(", ")}
                  </p>
                </div>
              )}

              {(uploadError.extraColumns?.length ?? 0) > 0 && (
                <div>
                  <p className="font-semibold">Unexpected columns</p>
                  <p className="text-destructive/80">
                    {uploadError.extraColumns?.join(", ")}
                  </p>
                </div>
              )}

              {(uploadError.details?.length ?? 0) > 0 && (
                <div>
                  <p className="font-semibold">Row validation details</p>
                  <ul className="list-disc pl-5 space-y-1">
                    {uploadError.details?.map((detail, index) => (
                      <li key={`${detail}-${index}`}>{detail}</li>
                    ))}
                  </ul>
                </div>
              )}

              {(uploadError.expectedColumns?.length ?? 0) > 0 && (
                <div>
                  <p className="font-semibold">Expected schema</p>
                  <p className="text-destructive/80 text-xs wrap-break-word">
                    {uploadError.expectedColumns?.join(", ")}
                  </p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="glass-card border-border/70 shadow-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-2xl">
            <FileSpreadsheet className="w-6 h-6 text-foreground" />
            Dataset Repositories
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loadingDatasets ? (
            <div className="flex items-center justify-center py-6 text-muted-foreground text-sm">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading datasets...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-muted-foreground">
                <thead className="text-xs uppercase bg-muted/30 text-foreground border-b border-border">
                  <tr>
                    <th className="px-4 py-3">Dataset Name</th>
                    <th className="px-4 py-3">Rows</th>
                    <th className="px-4 py-3">Uploaded At</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {datasets.map((d) => (
                    <tr key={d.id} className="hover:bg-muted/10 transition-colors">
                      <td className="px-4 py-3 font-semibold text-foreground wrap-break-word max-w-xs">
                        {d.name}
                      </td>
                      <td className="px-4 py-3">{d.rows.toLocaleString()}</td>
                      <td className="px-4 py-3">
                        {new Date(d.uploadedAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        {d.isActive ? (
                          <Badge className="bg-emerald-500/20 text-emerald-500 border border-emerald-500/30">
                            Active
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-muted text-muted-foreground">
                            Inactive
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {!d.isActive && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => onActivateDataset(d.id)}
                            disabled={Boolean(activeJobId)}
                          >
                            Activate
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
