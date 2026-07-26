"""
Retrain Active Model
====================
Runs train_model.py and predict_future_sales.py on the currently active dataset,
writing status updates to a job JSON file.
"""

import sys
import os
import json
import subprocess

def write_status(status_path, payload):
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

def run_script(script_name):
    process = subprocess.run(
        [sys.executable, script_name],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    if process.returncode != 0:
        raise RuntimeError(f"{script_name} failed:\n{process.stderr.strip() or process.stdout.strip()}")

def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Missing status JSON path"}))
        sys.exit(1)

    status_path = sys.argv[1]
    
    write_status(
        status_path,
        {"status": "running", "progress": 10, "message": "Initiating retraining on active dataset"}
    )

    try:
        write_status(status_path, {"status": "running", "progress": 30, "message": "Running training process"})
        run_script("train_model.py")
        
        write_status(status_path, {"status": "running", "progress": 70, "message": "Generating predictions and potential scores"})
        run_script("predict_future_sales.py")
        
        write_status(
            status_path,
            {
                "status": "completed",
                "progress": 100,
                "message": "Retraining completed successfully",
                "result": {
                    "retrained": True,
                    "predictionsRefreshed": True
                }
            }
        )
        print(json.dumps({"status": "success"}))
    except Exception as exc:
        write_status(
            status_path,
            {"status": "failed", "progress": 100, "message": str(exc)}
        )
        print(json.dumps({"error": str(exc)}))
        sys.exit(1)

if __name__ == "__main__":
    main()
