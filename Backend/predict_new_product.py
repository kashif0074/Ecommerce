"""
Predict Sales for New Products - Interactive CLI Version
=========================================================
This script allows you to input details about a new product
and get a prediction of how well it will sell using the
simplified multi-category XGBoost model.
"""

import pandas as pd
import numpy as np
import xgboost as xgb
import pickle
import json
import warnings
import os
from preprocessing_pipeline import (
    assign_price_category,
    assign_discount_category,
)
warnings.filterwarnings('ignore')

MODEL_FILE    = 'sales_trend_model.json'
ENCODERS_FILE = 'label_encoders.pkl'
FEATURES_FILE = 'feature_columns.json'
META_FILE     = 'model_meta.json'

def print_header(title):
    print("\n" + "="*80)
    print(f"  {title}")
    print("="*80)

def print_section(title):
    print(f"\n{'-'*80}")
    print(f"  {title}")
    print(f"{'-'*80}")

def format_number(num):
    if num >= 1000:
        return f"{num/1000:.1f}K"
    return f"{int(num)}"

def format_currency(amount):
    return f"PKR {int(amount):,}"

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

def get_user_input():
    print_header("NEW PRODUCT SALES PREDICTION (CLI)")
    print("\nPlease enter the details about your product:\n")
    
    product_data = {}
    
    # Product Name
    product_data['Product_Name'] = input("1. Product Name: ").strip() or "New Product"
    
    # Category
    print("\n2. Category:")
    print("   Options: T-Shirt, Jeans, Shoes, Socks, Shorts")
    valid_categories = ["T-Shirt", "Jeans", "Shoes", "Socks", "Shorts"]
    while True:
        cat = input("   Enter category (press Enter for 'T-Shirt'): ").strip().title()
        if not cat:
            product_data['Category'] = 'T-Shirt'
            break
        elif cat in valid_categories:
            product_data['Category'] = cat
            break
        else:
            print("   [ERROR] Invalid category. Choose from: T-Shirt, Jeans, Shoes, Socks, Shorts")
            
    # Price
    while True:
        try:
            price = float(input("\n3. Price (PKR): "))
            if price > 0:
                product_data['Price'] = price
                break
            else:
                print("   [ERROR] Price must be greater than 0")
        except ValueError:
            print("   [ERROR] Please enter a valid number")
    
    # Discount
    while True:
        try:
            discount = float(input("4. Discount Percentage (0-100): "))
            if 0 <= discount <= 100:
                product_data['Discount_Pct'] = discount
                break
            else:
                print("   [ERROR] Discount must be between 0 and 100")
        except ValueError:
            print("   [ERROR] Please enter a valid number")

    # City
    print("\n5. City:")
    print("   Common options: Karachi, Lahore, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar")
    city = input("   Enter city (press Enter for 'Karachi'): ").strip().title()
    product_data['City'] = city if city else 'Karachi'
    
    # Gender
    print("\n6. Gender:")
    print("   Options: Male, Female, Unisex")
    gender = input("   Enter gender (press Enter for 'Unisex'): ").strip().title()
    product_data['Gender'] = gender if gender in ['Male', 'Female', 'Unisex'] else 'Unisex'
    
    # Color
    color = input("\n7. Color (press Enter for 'Black'): ").strip().title()
    product_data['Color'] = color if color else 'Black'
    
    # Sleeve Type (T-Shirt only)
    if product_data['Category'] == 'T-Shirt':
        print("\n8. Sleeve Type:")
        print("    Options: Half Sleeve, Full Sleeve, Sleeveless")
        sleeve = input("    Enter sleeve type (press Enter for 'Half Sleeve'): ").strip().title()
        product_data['Sleeve_Type'] = sleeve if sleeve in ['Half Sleeve', 'Full Sleeve', 'Sleeveless'] else 'Half Sleeve'
    else:
        product_data['Sleeve_Type'] = 'Not Specified'
        
    # Material
    material = input("\n9. Material (press Enter for 'Cotton'): ").strip().title()
    product_data['Material'] = material if material else 'Cotton'
    
    # Combo Item
    combo = input("\n10. Is this a Combo Item? (y/n, press Enter for 'n'): ").strip().lower()
    product_data['Is_Combo'] = 1 if combo in ['yes', 'y'] else 0
    
    return product_data

def prepare_features(product, label_encoders, feature_columns):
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
    price_category = assign_price_category(price)
    discount_category = assign_discount_category(discount_pct)

    # Label-encode all categoricals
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

    for col in feature_columns:
        if col not in row:
            row[col] = 0

    x_df = pd.DataFrame([{col: row[col] for col in feature_columns}])
    return x_df, discounted_price, price_category

def _raw_to_predicted_sales_scalar(raw: float) -> float:
    try:
        with open(META_FILE, encoding="utf-8") as f:
            meta = json.load(f)
        if meta.get("target_transform") == "log1p":
            return float(max(0.0, np.expm1(np.clip(float(raw), -50.0, 50.0))))
    except Exception:
        pass
    return float(max(0.0, raw))

def main():
    # Load model
    print_section("[1] Loading AI Model")
    try:
        model = xgb.XGBRegressor()
        model.load_model(MODEL_FILE)
        print("   [OK] Model loaded successfully")
    except FileNotFoundError:
        print(f"   [ERROR] Model file '{MODEL_FILE}' not found!")
        print("   -> Please run 'python train_model.py' first")
        return
    
    # Load encoders
    try:
        with open(ENCODERS_FILE, 'rb') as f:
            label_encoders = pickle.load(f)
        print("   [OK] Encoders loaded")
    except FileNotFoundError:
        print(f"   [ERROR] Encoders '{ENCODERS_FILE}' not found!")
        return
    
    try:
        with open(FEATURES_FILE, 'r', encoding='utf-8') as f:
            trained_feature_columns = json.load(f)
        print(f"   [OK] Feature schema loaded ({len(trained_feature_columns)} features)")
    except FileNotFoundError:
        print(f"   [ERROR] Feature schema '{FEATURES_FILE}' not found!")
        return

    # Load sales percentiles for scoring
    sales_percentiles = None
    try:
        with open("sales_percentiles.json", "r") as f:
            sales_percentiles = json.load(f)
        print("   [OK] Sales percentiles loaded for potential scoring")
    except Exception:
        print("   [WARNING] sales_percentiles.json not found, falling back to estimated potential scoring")

    # Get user input
    product_data = get_user_input()
    
    # Prepare features
    print_section("[2] Processing Product Data")
    X, discounted_price, price_cat = prepare_features(product_data, label_encoders, trained_feature_columns)
    print("   [OK] Features prepared")
    
    # Make prediction
    print_section("[3] Making Prediction")
    raw_pred = model.predict(X)[0]
    predicted_sales = _raw_to_predicted_sales_scalar(raw_pred)
    
    # Calculate potential score
    try:
        if sales_percentiles is None or len(sales_percentiles) == 0:
            raise ValueError()
        idx = np.searchsorted(sales_percentiles, predicted_sales)
        potential_score = float(min(99.9, (idx / len(sales_percentiles)) * 100))
    except Exception:
        max_sales = 40000
        potential_score = min(99.9, max(0.0, (predicted_sales / max_sales) * 100))
        
    def categorize_potential(score):
        if score >= 75: return 'High Potential'
        if score >= 50: return 'Medium Potential'
        if score >= 25: return 'Low-Medium Potential'
        return 'Low Potential'
        
    potential_cat = categorize_potential(potential_score)
    
    # Display results
    print_header("PREDICTION RESULTS")
    
    print(f"\n   Product Name:         {product_data['Product_Name']}")
    print(f"   Category:             {product_data['Category']}")
    print(f"   {'='*70}")
    print(f"\n   [SALES PREDICTION]")
    print(f"   Predicted Sales:      {format_number(predicted_sales)} units")
    print(f"   Sales Potential Score: {potential_score:.1f}/100")
    print(f"   Category Assessment:  {potential_cat}")
    
    if potential_cat == 'High Potential':
        print(f"\n   [RECOMMENDATION] This product has HIGH sales potential!")
        print(f"                    Consider prioritizing this for marketing and inventory.")
    elif potential_cat == 'Medium Potential':
        print(f"\n   [RECOMMENDATION] This product has MEDIUM sales potential.")
        print(f"                    Good candidate for standard marketing.")
    else:
        print(f"\n   [RECOMMENDATION] This product may need optimization.")
        print(f"                    Consider adjusting price, discount, or features.")
    
    print(f"\n   [PRODUCT PROFILE]")
    print(f"   Price:                {format_currency(product_data['Price'])}")
    print(f"   Discount:             {product_data['Discount_Pct']:.0f}%")
    print(f"   Discounted Price:     {format_currency(discounted_price)}")
    print(f"   Price Category:       {price_cat}")
    print(f"   Gender Target:        {product_data['Gender']}")
    print(f"   Color / Sleeve:       {product_data['Color']} / {product_data['Sleeve_Type']}")
    print(f"   Material:             {product_data['Material']}")
    print(f"   Combo Item:           {'Yes' if product_data['Is_Combo'] else 'No'}")
    print(f"\n   {'='*70}\n")

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n[INFO] Prediction cancelled by user.")
    except Exception as e:
        print(f"\n[ERROR] An error occurred: {e}")
        import traceback
        traceback.print_exc()
