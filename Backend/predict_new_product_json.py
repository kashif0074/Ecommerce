import sys
import os
import json
import pickle
import numpy as np
import pandas as pd
import xgboost as xgb
from preprocessing_pipeline import (
    assign_price_category,
    assign_discount_category,
)

MODEL_FILE = "sales_trend_model.json"
ENCODERS_FILE = "label_encoders.pkl"
FEATURES_FILE = "feature_columns.json"
META_FILE = "model_meta.json"

def to_float(val, fallback=0.0):
    try:
        return float(val)
    except (ValueError, TypeError):
        return fallback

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

def normalize_input(payload):
    product = {}
    product["Product_Name"] = str(payload.get("productName") or "New Product").strip()

    category = str(payload.get("category") or "T-Shirt").strip().title()
    valid_categories = ["T-Shirt", "Jeans", "Shoes", "Socks", "Shorts"]
    product["Category"] = category if category in valid_categories else "T-Shirt"

    gender = str(payload.get("gender") or "Unisex").strip().title()
    product["Gender"] = gender if gender in ["Male", "Female", "Unisex"] else "Unisex"

    product["Color"] = str(payload.get("color") or "Black").strip() or "Black"
    if product["Category"] == "T-Shirt":
        product["Sleeve_Type"] = str(payload.get("sleeveType") or "Half Sleeve").strip() or "Half Sleeve"
    else:
        product["Sleeve_Type"] = "Not Specified"
    product["Material"] = str(payload.get("material") or "Cotton").strip() or "Cotton"

    product["City"] = str(payload.get("city") or "Karachi").strip() or "Karachi"

    product["Price"] = max(0.0, to_float(payload.get("price"), 0))
    product["Discount_Pct"] = min(100.0, max(0.0, to_float(payload.get("discountPct"), 0)))

    is_combo = payload.get("isCombo", False)
    if isinstance(is_combo, str):
        is_combo = is_combo.lower() in ["yes", "true", "1", "y"]
    product["Is_Combo"] = 1 if is_combo else 0

    return product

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

    # Fill any features the model expects but weren't computed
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

def categorize_potential(score):
    if score >= 75: return "High Potential"
    if score >= 50: return "Medium Potential"
    if score >= 25: return "Low-Medium Potential"
    return "Low Potential"

def validate_category_match(product_name, category):
    name_lower = product_name.lower()
    category_keywords = {
        "T-Shirt": ["tshirt", "t-shirt", "tee", "polo", "shirt", "v-neck", "crewneck", "roundneck", "top", "jersey"],
        "Jeans": ["jean", "denim", "pant", "trouser"],
        "Shoes": ["shoe", "sneaker", "boot", "loafer", "sandal", "slipper", "jogger", "footwear", "heel", "chappal", "sole"],
        "Socks": ["sock", "stocking"],
        "Shorts": ["short"]
    }
    
    matched_categories = []
    for cat, keywords in category_keywords.items():
        for word in keywords:
            if word in name_lower:
                matched_categories.append(cat)
                break
                
    if len(matched_categories) > 0:
        if category not in matched_categories:
            return False, f"Product name matches category '{' or '.join(matched_categories)}', which does not match the selected category '{category}'."
    else:
        examples = ", ".join(category_keywords[category][:3])
        return False, f"Product name does not appear to be a '{category}'. Please include keywords like: {examples}."
        
    return True, None

def main():
    try:
        payload = json.load(sys.stdin)
    except Exception:
        print(json.dumps({"error": "Invalid input JSON"}))
        return

    try:
        model = xgb.XGBRegressor()
        model.load_model(MODEL_FILE)
    except Exception as exc:
        print(json.dumps({"error": f"Model load failed: {exc}"}))
        return

    try:
        with open(ENCODERS_FILE, "rb") as enc_file:
            label_encoders = pickle.load(enc_file)
    except Exception as exc:
        print(json.dumps({"error": f"Encoder load failed: {exc}"}))
        return

    try:
        with open(FEATURES_FILE, "r", encoding="utf-8") as feature_file:
            feature_columns = json.load(feature_file)
        if not isinstance(feature_columns, list) or not feature_columns:
            raise ValueError("feature schema is empty")
    except Exception as exc:
        print(json.dumps({"error": f"Feature schema load failed: {exc}"}))
        return

    sales_percentiles = None
    try:
        with open("sales_percentiles.json", "r") as f:
            sales_percentiles = json.load(f)
    except Exception:
        sales_percentiles = None

    def predict_single(single_payload):
        product = normalize_input(single_payload)
        
        # Category validation
        is_valid, err_msg = validate_category_match(product["Product_Name"], product["Category"])
        if not is_valid:
            return {"error": err_msg}

        if product["Price"] <= 0:
            return {"error": "Price must be greater than 0"}

        x_df, discounted_price, price_cat = prepare_features(
            product, label_encoders, feature_columns
        )
        raw = float(model.predict(x_df)[0])
        predicted_sales = _raw_to_predicted_sales_scalar(raw)

        try:
            if sales_percentiles is None or len(sales_percentiles) == 0:
                raise ValueError("missing sales distribution")
            idx = np.searchsorted(sales_percentiles, predicted_sales)
            percentile = (idx / len(sales_percentiles)) * 100
            potential_score = float(min(99.9, percentile))
        except Exception:
            max_sales = 40000
            potential_score = min(99.9, max(0.0, (predicted_sales / max_sales) * 100))

        return {
            "productName": product["Product_Name"],
            "category": product["Category"],
            "predictedSales": round(predicted_sales, 2),
            "salesPotentialScore": round(potential_score, 2),
            "salesPotentialCategory": categorize_potential(potential_score),
            "discountedPrice": round(discounted_price, 2),
            "priceCategory": price_cat,
        }

    months = payload.get("months")
    if isinstance(months, list) and len(months) > 0:
        monthly_predictions = []
        first_prediction = None
        for month in months:
            month_payload = dict(payload)
            month_payload["month"] = month
            prediction = predict_single(month_payload)
            if "error" in prediction:
                print(json.dumps(prediction))
                return
            monthly_predictions.append({"month": month, "prediction": prediction})
            if first_prediction is None:
                first_prediction = prediction
        print(json.dumps({"monthlyPredictions": monthly_predictions, **(first_prediction or {})}))
        return

    result = predict_single(payload)
    print(json.dumps(result))

if __name__ == "__main__":
    main()
