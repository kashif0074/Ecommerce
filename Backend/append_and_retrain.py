"""
Append cleaned uploaded dataset rows and retrain model artifacts.

Usage:
  python append_and_retrain.py <uploaded_csv_path> [deduplicate(0|1)] [status_json_path]
"""

import json
import os
import shutil
import subprocess
import sys
import pandas as pd
from preprocessing_pipeline import clean_raw_dataset_for_append_with_report


DATASET_FILE = "daraz_multicategory_pakistan_500k.csv"
MODEL_FILE = "sales_trend_model.json"
ENCODERS_FILE = "label_encoders.pkl"
FEATURES_FILE = "feature_columns.json"


def write_status(status_path: str | None, payload: dict):
    if not status_path:
        return
    try:
        existing = {}
        if os.path.exists(status_path):
            with open(status_path, "r", encoding="utf-8") as read_status_file:
                existing = json.load(read_status_file)
        with open(status_path, "w", encoding="utf-8") as status_file:
            json.dump({**existing, **payload}, status_file, indent=2)
    except Exception:
        pass


def run_script(script_name: str):
    process = subprocess.run(
        [sys.executable, script_name],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    if process.returncode != 0:
        raise RuntimeError(f"{script_name} failed:\n{process.stderr.strip() or process.stdout.strip()}")


def backup_file(path: str) -> str:
    backup = f"{path}.backup_tmp"
    shutil.copy2(path, backup)
    return backup


def restore_file(backup: str, original: str):
    if os.path.exists(backup):
        shutil.copy2(backup, original)


def remove_file_if_exists(path: str):
    if os.path.exists(path):
        os.remove(path)


def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Missing uploaded CSV path argument"}))
        sys.exit(1)

    uploaded_csv = sys.argv[1]
    deduplicate = len(sys.argv) > 2 and str(sys.argv[2]).strip() in {"1", "true", "True"}
    status_path = sys.argv[3] if len(sys.argv) > 3 else None
    if not os.path.exists(uploaded_csv):
        write_status(
            status_path,
            {"status": "failed", "progress": 100, "message": "Uploaded CSV file not found"},
        )
        print(json.dumps({"error": "Uploaded CSV file not found"}))
        sys.exit(1)

    write_status(
        status_path,
        {"status": "running", "progress": 5, "message": "Preparing append and retrain job"},
    )

    dataset_backup = backup_file(DATASET_FILE)
    model_backup = backup_file(MODEL_FILE) if os.path.exists(MODEL_FILE) else None
    enc_backup = backup_file(ENCODERS_FILE) if os.path.exists(ENCODERS_FILE) else None
    feat_backup = backup_file(FEATURES_FILE) if os.path.exists(FEATURES_FILE) else None

    try:
        write_status(status_path, {"status": "running", "progress": 15, "message": "Reading base and uploaded datasets"})
        base_df = pd.read_csv(DATASET_FILE)
        upload_df = pd.read_csv(uploaded_csv)
        write_status(status_path, {"status": "running", "progress": 30, "message": "Cleaning uploaded dataset"})
        cleaned_upload, preprocessing_report = clean_raw_dataset_for_append_with_report(
            upload_df, deduplicate=deduplicate
        )

        write_status(status_path, {"status": "running", "progress": 45, "message": "Appending cleaned rows to base dataset"})
        combined_df = pd.concat([base_df, cleaned_upload], ignore_index=True)
        combined_df.to_csv(DATASET_FILE, index=False)

        write_status(status_path, {"status": "running", "progress": 70, "message": "Retraining model on cumulative dataset"})
        run_script("train_model.py")
        write_status(status_path, {"status": "running", "progress": 90, "message": "Refreshing prediction outputs"})
        run_script("predict_future_sales.py")

        result = {
            "rowsAppended": int(len(cleaned_upload)),
            "totalRows": int(len(combined_df)),
            "retrained": True,
            "predictionsRefreshed": True,
            "preprocessingReport": preprocessing_report,
        }
        write_status(
            status_path,
            {
                "status": "completed",
                "progress": 100,
                "message": "Dataset appended, model retrained, predictions refreshed",
                "result": result,
            },
        )
        print(json.dumps(result))
    except Exception as exc:
        restore_file(dataset_backup, DATASET_FILE)
        if model_backup:
            restore_file(model_backup, MODEL_FILE)
        if enc_backup:
            restore_file(enc_backup, ENCODERS_FILE)
        if feat_backup:
            restore_file(feat_backup, FEATURES_FILE)
        write_status(
            status_path,
            {"status": "failed", "progress": 100, "message": str(exc)},
        )
        print(json.dumps({"error": str(exc)}))
        sys.exit(1)
    finally:
        remove_file_if_exists(uploaded_csv)
        remove_file_if_exists(dataset_backup)
        if model_backup:
            remove_file_if_exists(model_backup)
        if enc_backup:
            remove_file_if_exists(enc_backup)
        if feat_backup:
            remove_file_if_exists(feat_backup)


if __name__ == "__main__":
    main()
