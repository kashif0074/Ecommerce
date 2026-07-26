"""
Prediction Verification Tool
============================
This script helps you check if an input product profile exists in the
historical dataset, find similar items, run the model's prediction, and
directly compare the predicted sales against actual historical sales.
"""

import pandas as pd
import numpy as np
import xgboost as xgb
import pickle
import json
import os
import sys
from preprocessing_pipeline import get_active_dataset_path

DATASET_FILE  = get_active_dataset_path()
MODEL_FILE    = 'sales_trend_model.json'
ENCODERS_FILE = 'label_encoders.pkl'
FEATURES_FILE = 'feature_columns.json'

def load_artifacts():
    if not os.path.exists(DATASET_FILE):
        print(f"[ERROR] Dataset file '{DATASET_FILE}' not found in the current directory.")
        sys.exit(1)
        
    print("Loading dataset (this may take a few seconds)...")
    df = pd.read_csv(DATASET_FILE)
    
    print("Loading model and encoders...")
    model = xgb.XGBRegressor()
    model.load_model(MODEL_FILE)
    
    with open(ENCODERS_FILE, 'rb') as f:
        label_encoders = pickle.load(f)
        
    with open(FEATURES_FILE, 'r') as f:
        feature_columns = json.load(f)
        
    return df, model, label_encoders, feature_columns

def safe_encode(label_encoders, col, value):
    if col not in label_encoders:
        return 0
    le = label_encoders[col]
    val_str = str(value)
    if val_str not in le.classes_:
        return 0
    try:
        return int(le.transform([val_str])[0])
    except Exception:
        return 0

def predict_sales(model, label_encoders, feature_columns, product):
    price = product["Price"]
    discount_pct = product["Discount_Pct"]
    is_combo = product["Is_Combo"]

    # Numeric derived features
    log_price = np.log1p(price)
    discounted_price = price * (1 - discount_pct / 100)
    value_score = (discounted_price / (price + 1)) * (1 + discount_pct / 100)
    price_discount_interaction = price * (discount_pct / 100)
    combo_discount_interaction = is_combo * discount_pct

    # Categorical derived
    from preprocessing_pipeline import assign_price_category, assign_discount_category
    price_category = assign_price_category(price)
    discount_category = assign_discount_category(discount_pct)

    cat_map = {
        "Category": product["Category"],
        "Gender": product["Gender"],
        "Color": product["Color"],
        "Sleeve_Type": product["Sleeve_Type"],
        "Material": product["Material"],
        "City": product["City"],
        "Price_Category": price_category,
        "Discount_Category": discount_category,
    }
    enc = {k: safe_encode(label_encoders, k, v) for k, v in cat_map.items()}

    row = {
        "Price": price,
        "Log_Price": log_price,
        "Discount_Pct": discount_pct,
        "Discounted_Price": discounted_price,
        "Value_Score": value_score,
        "Price_Discount_Interaction": price_discount_interaction,
        "Is_Combo": is_combo,
        "Combo_Discount_Interaction": combo_discount_interaction,
        "Category_Encoded": enc["Category"],
        "City_Encoded": enc["City"],
        "Gender_Encoded": enc["Gender"],
        "Color_Encoded": enc["Color"],
        "Sleeve_Type_Encoded": enc["Sleeve_Type"],
        "Material_Encoded": enc["Material"],
        "Price_Category_Encoded": enc["Price_Category"],
        "Discount_Category_Encoded": enc["Discount_Category"],
    }

    # Format row to match feature matrix columns
    x_df = pd.DataFrame([{col: row.get(col, 0) for col in feature_columns}])
    raw_pred = model.predict(x_df)[0]
    
    # Inverse transform log1p -> expm1
    predicted_sales = max(0.0, np.expm1(raw_pred))
    return predicted_sales

def main():
    df, model, label_encoders, feature_columns = load_artifacts()
    
    print("\n" + "="*80)
    print("  VERIFY PREDICTIONS AGAINST DATASET")
    print("="*80)
    
    # Prompt for key inputs
    category = input("Enter Category (Jeans/Shoes/Shorts/Socks/T-Shirt) [T-Shirt]: ").strip() or "T-Shirt"
    category = category.title()
    
    gender = input("Enter Gender (Male/Female/Unisex) [Unisex]: ").strip() or "Unisex"
    gender = gender.title()
    
    city = input("Enter City [Karachi]: ").strip() or "Karachi"
    city = city.title()
    
    color = input("Enter Color [Black]: ").strip() or "Black"
    color = color.title()
    
    material = input("Enter Material [Cotton]: ").strip() or "Cotton"
    material = material.title()
    
    sleeve = "Not Specified"
    if category == "T-Shirt":
        sleeve = input("Enter Sleeve Type (Half Sleeve/Full Sleeve/Sleeveless) [Half Sleeve]: ").strip() or "Half Sleeve"
        sleeve = sleeve.title()
        
    try:
        price = float(input("Enter Price (PKR) [1000]: ") or "1000")
    except ValueError:
        price = 1000.0
        
    try:
        discount = float(input("Enter Discount % (0-100) [20]: ") or "20")
    except ValueError:
        discount = 20.0
        
    combo_str = input("Is Combo Item? (y/n) [n]: ").strip().lower()
    is_combo = 1 if combo_str in ['y', 'yes'] else 0
    combo_item = "Combo" if is_combo else "Single"
    
    product_profile = {
        "Category": category,
        "Gender": gender,
        "City": city,
        "Color": color,
        "Material": material,
        "Sleeve_Type": sleeve,
        "Price": price,
        "Discount_Pct": discount,
        "Is_Combo": is_combo
    }
    
    # ─── STEP 1: Search for Exact Matches in the Dataset ───
    print("\n" + "-"*80)
    print("  [1/3] Searching for Exact Matches in Historical Dataset...")
    print("-"*80)
    
    exact_matches = df[
        (df['Category'] == category) &
        (df['Gender'] == gender) &
        (df['City'] == city) &
        (df['Color'] == color) &
        (df['Material'] == material) &
        (df['Sleeve_Type'] == sleeve) &
        (df['Price'] == price) &
        (df['Discount_Pct'] == discount) &
        (df['Combo_Item'].astype(str).str.title() == combo_item)
    ]
    
    actual_sales_list = []
    
    if len(exact_matches) > 0:
        print(f"   [FOUND] {len(exact_matches)} exact matches in the dataset!")
        actual_sales_list = exact_matches['Sales'].tolist()
        print(f"   Actual Sales in Dataset:")
        print(f"     - Individual values: {actual_sales_list}")
        print(f"     - Mean:             {np.mean(actual_sales_list):.2f} units")
        print(f"     - Median:           {np.median(actual_sales_list):.2f} units")
        print(f"     - Min/Max:          {np.min(actual_sales_list)} / {np.max(actual_sales_list)} units")
    else:
        print("   [NO EXACT MATCH] No records in the dataset match all fields exactly.")
        print("   Searching for nearest similar records (same category, city, gender, and color, but similar price)...")
        
        # Similar records query
        similar = df[
            (df['Category'] == category) &
            (df['Gender'] == gender) &
            (df['City'] == city) &
            (df['Color'] == color)
        ]
        
        if len(similar) > 0:
            # Sort by price difference
            similar = similar.copy()
            similar['Price_Diff'] = (similar['Price'] - price).abs()
            similar = similar.sort_values('Price_Diff').head(5)
            print(f"\n   Top 5 most similar products found by price proximity:")
            for idx, row in similar.iterrows():
                print(f"     * Name: {row['Product_Name'][:30]:30s} | Price: PKR {row['Price']:5.0f} | Disc: {row['Discount_Pct']:2.0f}% | Sales: {row['Sales']:5.0f} units")
            actual_sales_list = similar['Sales'].tolist()
        else:
            print("   No similar items found in the same category/city/gender combination.")
            # Broaden search to category only
            cat_only = df[df['Category'] == category]
            print(f"   Category overall sales stats ({category}):")
            print(f"     - Average Sales: {cat_only['Sales'].mean():.2f} units")
            print(f"     - Median Sales:  {cat_only['Sales'].median():.2f} units")
            
    # ─── STEP 2: Run Model Prediction ───
    print("\n" + "-"*80)
    print("  [2/3] Generating Prediction from Trained XGBoost Model...")
    print("-"*80)
    
    predicted_sales = predict_sales(model, label_encoders, feature_columns, product_profile)
    print(f"   Model Prediction: {predicted_sales:.2f} units")
    
    # ─── STEP 3: Compare and Validate ───
    print("\n" + "-"*80)
    print("  [3/3] Comparison and Validation Report")
    print("-"*80)
    
    if len(actual_sales_list) > 0:
        mean_actual = np.mean(actual_sales_list)
        absolute_error = abs(predicted_sales - mean_actual)
        pct_error = (absolute_error / mean_actual) * 100 if mean_actual > 0 else 0
        
        print(f"   Mean Actual Sales:    {mean_actual:.2f} units")
        print(f"   Predicted Sales:      {predicted_sales:.2f} units")
        print(f"   Absolute Deviation:   {absolute_error:.2f} units")
        print(f"   Percentage Error:     {pct_error:.1f}%")
        
        # Check if error is within reasonable bounds (e.g. 1 RMSE)
        # RMSE for this model is ~2125 units on raw sales.
        if absolute_error < 2125:
            print("\n   [RESULT] Prediction is VALID and within 1 Standard RMSE deviation of historical data.")
        else:
            print("\n   [RESULT] Prediction is a statistical outlier compared to these matches.")
            print("            This is expected if the input profile differs significantly in other parameters (material, etc.)")
    else:
        print("   Cannot calculate deviation directly because no historical matches are available.")
        print(f"   The predicted sales of {predicted_sales:.2f} represents the model's generalized expectation.")
        
    print("\n" + "="*80 + "\n")

if __name__ == "__main__":
    main()
