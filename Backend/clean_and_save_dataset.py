"""
Clean and Save Dataset
======================
Cleans an uploaded CSV using the preprocessing pipeline and saves it to a new location.
"""

import sys
import os
import json
import pandas as pd
from preprocessing_pipeline import clean_raw_dataset_for_append_with_report

def main():
    if len(sys.argv) < 3:
        print(json.dumps({"error": "Missing arguments. Usage: python clean_and_save_dataset.py <input_csv> <output_csv> [deduplicate(0|1)]"}))
        sys.exit(1)

    input_csv = sys.argv[1]
    output_csv = sys.argv[2]
    deduplicate = len(sys.argv) > 3 and sys.argv[3] in {"1", "true", "True"}

    if not os.path.exists(input_csv):
        print(json.dumps({"error": "Input CSV file not found"}))
        sys.exit(1)

    try:
        df = pd.read_csv(input_csv)
        cleaned_df, report = clean_raw_dataset_for_append_with_report(df, deduplicate=deduplicate)
        
        # Ensure directories exist
        os.makedirs(os.path.dirname(os.path.abspath(output_csv)), exist_ok=True)
        cleaned_df.to_csv(output_csv, index=False)
        
        print(json.dumps({
            "success": True,
            "rows": len(cleaned_df),
            "report": report
        }))
    except Exception as exc:
        print(json.dumps({"error": str(exc)}))
        sys.exit(1)

if __name__ == "__main__":
    main()
