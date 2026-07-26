"""
Realistic Synthetic Dataset — Pakistani E-Commerce (500 k rows)
================================================================
500,000 rows | 100,000 per category: T-Shirt, Jeans, Shoes, Socks, Shorts

WHY THE OLD DATA WAS BAD (Reviews dominated everything)
--------------------------------------------------------
The old generator did:  reviews = f(sales) + noise
So Reviews approximates Sales / constant => the model trivially learns
"just use Reviews" and ignores every other feature (data leakage).

THIS GENERATOR FIXES THAT:
  * Sales  = f(price, discount, reviews, season, seller, combo, flash, city)
             Reviews here are PRIOR reviews (social proof) that causally
             drive future purchases, NOT derived from this period's sales.
  * Reviews = f(product_age, base_quality, rating, noise)
             independent of Sales in the same row.
  * Result : price elasticity, discounts, seasons, seller quality, flash sales
             all carry genuine signal => realistic feature importance spread.
"""

import numpy as np
import pandas as pd
from numpy.random import default_rng
import time

RNG  = default_rng(42)
ROWS = 100_000          # per category
CATS = ['T-Shirt', 'Jeans', 'Shoes', 'Socks', 'Shorts']

# ─── PER-CATEGORY CONFIG ────────────────────────────────────────────────────
CAT_CFG = {
    'T-Shirt': dict(
        price_mu=900,   price_sig=600,   price_min=250,   price_max=4500,
        base_demand=450,   price_elasticity=1.1,
        genders=['Male', 'Female', 'Unisex'],    gender_w=[0.50, 0.30, 0.20],
        colors=['White','Black','Grey','Blue','Red','Green','Navy','Yellow','Pink','Maroon','Brown','Olive'],
        color_w=[0.14,0.14,0.12,0.11,0.09,0.08,0.08,0.07,0.06,0.05,0.04,0.02],
        sleeve=['Half Sleeve','Full Sleeve','Sleeveless'], sleeve_w=[0.55,0.35,0.10],
        materials=['Cotton','Polyester','Cotton Blend','Jersey','Linen'],
        mat_w=[0.45,0.25,0.18,0.08,0.04],
        season_boost={'Summer':1.60,'Spring':1.15,'Fall':0.80,'Winter':0.55},
        combo_rate=0.18, flash_rate=0.04,
    ),
    'Jeans': dict(
        price_mu=2200,  price_sig=1100,  price_min=600,   price_max=9000,
        base_demand=220,   price_elasticity=0.9,
        genders=['Male','Female','Unisex'],       gender_w=[0.58,0.38,0.04],
        colors=['Blue','Black','Grey','Navy','Dark Blue','Brown','White'],
        color_w=[0.28,0.22,0.15,0.14,0.10,0.07,0.04],
        sleeve=['Not Specified'], sleeve_w=[1.0],
        materials=['Denim','Stretch Denim','Slim Denim','Cotton Denim'],
        mat_w=[0.42,0.28,0.20,0.10],
        season_boost={'Summer':0.75,'Spring':1.05,'Fall':1.25,'Winter':1.45},
        combo_rate=0.10, flash_rate=0.05,
    ),
    'Shoes': dict(
        price_mu=3500,  price_sig=2500,  price_min=400,   price_max=20000,
        base_demand=180,   price_elasticity=0.8,
        genders=['Male','Female','Unisex'],       gender_w=[0.52,0.40,0.08],
        colors=['Black','White','Brown','Navy','Grey','Blue','Red','Beige','Green'],
        color_w=[0.22,0.18,0.15,0.12,0.10,0.08,0.07,0.05,0.03],
        sleeve=['Not Specified'], sleeve_w=[1.0],
        materials=['Leather','Synthetic','Canvas','Mesh','Suede','Rubber'],
        mat_w=[0.28,0.30,0.18,0.12,0.08,0.04],
        season_boost={'Summer':1.10,'Spring':1.20,'Fall':1.10,'Winter':0.70},
        combo_rate=0.06, flash_rate=0.06,
    ),
    'Socks': dict(
        price_mu=280,   price_sig=180,   price_min=80,    price_max=1200,
        base_demand=900,   price_elasticity=1.3,
        genders=['Male','Female','Unisex'],       gender_w=[0.40,0.35,0.25],
        colors=['White','Black','Grey','Blue','Brown','Multicolor','Navy','Red','Pink'],
        color_w=[0.25,0.22,0.15,0.10,0.08,0.08,0.06,0.04,0.02],
        sleeve=['Not Specified'], sleeve_w=[1.0],
        materials=['Cotton','Wool','Polyester','Nylon','Spandex'],
        mat_w=[0.45,0.20,0.18,0.12,0.05],
        season_boost={'Summer':0.80,'Spring':0.90,'Fall':1.10,'Winter':1.60},
        combo_rate=0.40, flash_rate=0.08,
    ),
    'Shorts': dict(
        price_mu=950,   price_sig=550,   price_min=200,   price_max=4000,
        base_demand=320,   price_elasticity=1.1,
        genders=['Male','Female','Unisex'],       gender_w=[0.60,0.30,0.10],
        colors=['Blue','Black','Grey','White','Navy','Green','Brown','Red','Olive'],
        color_w=[0.18,0.18,0.14,0.12,0.10,0.10,0.08,0.06,0.04],
        sleeve=['Not Specified'], sleeve_w=[1.0],
        materials=['Cotton','Polyester','Nylon','Denim','Linen'],
        mat_w=[0.40,0.28,0.16,0.10,0.06],
        season_boost={'Summer':1.75,'Spring':1.30,'Fall':0.65,'Winter':0.30},
        combo_rate=0.12, flash_rate=0.04,
    ),
}

CITIES = ['Karachi','Lahore','Islamabad','Rawalpindi','Faisalabad',
          'Multan','Peshawar','Hyderabad','Quetta','Sialkot',
          'Gujranwala','Abbottabad','Sargodha','Bahawalpur','Sukkur']
CITY_W  = [0.22,0.20,0.09,0.08,0.07,0.06,0.05,0.04,0.03,0.03,0.04,0.02,0.02,0.02,0.03]

CITY_DEMAND = {
    'Karachi':1.30,'Lahore':1.25,'Islamabad':1.10,'Rawalpindi':1.05,
    'Faisalabad':1.00,'Multan':0.95,'Peshawar':0.90,'Hyderabad':0.88,
    'Quetta':0.80,'Sialkot':0.92,'Gujranwala':0.90,'Abbottabad':0.78,
    'Sargodha':0.82,'Bahawalpur':0.80,'Sukkur':0.75,
}

SEASONS  = ['Summer','Spring','Fall','Winter']
SEASON_W = [0.32,0.22,0.24,0.22]

SELLER_TIERS  = ['Poor','Average','Good','Excellent']
SELLER_W      = [0.10,0.45,0.35,0.10]
SELLER_RATING = {'Poor':(1.5,2.8),'Average':(2.8,3.8),'Good':(3.8,4.5),'Excellent':(4.5,5.0)}

BRANDS = ['Khaadi','Bonanza','J.','Gul Ahmed','Outfitters','Break Out',
          'Sapphire','Alkaram','Levis','Sana Safinaz','Ideas','Limelight',
          'Chen One','Diners','Cambridge','Junaid Jamshed']

NAME_TEMPLATES = {
    'T-Shirt': [
        '{color} Plain {material} T-Shirt for {gadj}',
        '{material} Round Neck T-Shirt - {color}',
        'Casual {color} {sleeve} T-Shirt',
        '{brand} {color} Graphic Tee',
        'Premium {material} V-Neck T-Shirt {color}',
        '{color} Polo T-Shirt - {gadj}',
        'Oversized {color} Drop Shoulder T-Shirt',
        '{material} Printed T-Shirt for {gadj}',
    ],
    'Jeans': [
        '{color} {material} Jeans for {gadj}',
        'Slim Fit {color} Jeans',
        'Regular Fit {material} Jeans - {gadj}',
        '{brand} {color} Skinny Jeans',
        'High-Waist {color} Jeans for {gadj}',
        '{color} Bootcut Denim Jeans',
        'Straight Leg {color} Jeans - {material}',
        'Ripped {color} Jeans for {gadj}',
    ],
    'Shoes': [
        '{color} {material} Casual Shoes for {gadj}',
        '{brand} Running Shoes - {color}',
        '{material} Loafers {color}',
        'Sports Sneakers {color} - {gadj}',
        '{color} Formal {material} Shoes',
        '{brand} {color} Trainers',
        'Comfortable {material} {color} Shoes',
        '{color} Ankle Boots - {material}',
    ],
    'Socks': [
        '{color} {material} Socks - Pack of 3',
        'Ankle {color} Socks {material}',
        '{brand} Sports Socks - {color}',
        'Premium {material} {color} Socks',
        '{color} Woolen Winter Socks',
        'No-Show {color} Socks - {material}',
        'Athletic {material} Socks {color} Pack',
        '{color} Thermal Socks for {gadj}',
    ],
    'Shorts': [
        '{color} {material} Shorts for {gadj}',
        'Casual {color} Cargo Shorts',
        '{brand} Athletic Shorts - {color}',
        '{color} Beach Shorts {material}',
        'Running {color} Shorts - {gadj}',
        'Denim {color} Shorts for {gadj}',
        '{material} Board Shorts - {color}',
        'Gym {color} Shorts - {material}',
    ],
}
GENDER_ADJ = {'Male':'Men','Female':'Women','Unisex':'Unisex'}

def make_name(cat, color, material, sleeve, gender, rng):
    tmpl   = rng.choice(NAME_TEMPLATES[cat])
    brand  = rng.choice(BRANDS)
    gadj   = GENDER_ADJ.get(gender,'Unisex')
    slv    = sleeve.replace(' Sleeve','')
    return (tmpl.replace('{color}',color).replace('{material}',material)
                .replace('{sleeve}',slv).replace('{gadj}',gadj)
                .replace('{brand}',brand))

# ─── MAIN GENERATION PER CATEGORY ───────────────────────────────────────────
def generate_category(cat, n, rng):
    cfg = CAT_CFG[cat]
    print(f"  Generating {cat:10s} ({n:,} rows)...", flush=True)

    # --- Price (log-normal, clipped) ---
    log_mu  = np.log(cfg['price_mu'])
    log_sig = np.log(1 + cfg['price_sig'] / cfg['price_mu'])
    price   = np.clip(rng.lognormal(log_mu, log_sig, n),
                      cfg['price_min'], cfg['price_max']).round(2)

    # --- Discount: bimodal ---
    disc_low  = rng.uniform(0,  20, n)
    disc_high = rng.uniform(20, 65, n)
    discount  = np.where(rng.random(n) < 0.30, disc_high, disc_low).round(1)

    gender   = rng.choice(cfg['genders'],   n, p=cfg['gender_w'])
    color    = rng.choice(cfg['colors'],    n, p=cfg['color_w'])
    sleeve   = rng.choice(cfg['sleeve'],    n, p=cfg['sleeve_w'])
    material = rng.choice(cfg['materials'], n, p=cfg['mat_w'])
    city     = rng.choice(CITIES,           n, p=CITY_W)
    season   = rng.choice(SEASONS,          n, p=SEASON_W)
    combo    = rng.random(n) < cfg['combo_rate']
    flash    = rng.random(n) < cfg['flash_rate']

    # Seller rating
    seller_tier   = rng.choice(SELLER_TIERS, n, p=SELLER_W)
    seller_rating = np.array([rng.uniform(*SELLER_RATING[t]) for t in seller_tier]).round(1)

    # Product age (days) — exponential, many new products
    product_age = np.clip(rng.exponential(180, n) + rng.integers(0, 30, n), 1, 1825).astype(int)

    # Average customer rating (beta, skewed high)
    avg_rating = np.clip(rng.beta(7, 2, n) * 4 + 1, 1.0, 5.0).round(1)

    # --- Prior Reviews (INDEPENDENT of current-period Sales) ---
    # Accumulated from product history: age + quality + category velocity + noise
    review_velocity = {'T-Shirt':200,'Socks':300,'Shorts':140,'Jeans':110,'Shoes':90}[cat]
    age_factor     = np.log1p(product_age) / np.log1p(365)
    quality_factor = (avg_rating - 1) / 4
    seller_factor_ = (seller_rating - 1) / 4
    reviews_mean   = (review_velocity * age_factor
                      * (0.3 + 0.5*quality_factor + 0.2*seller_factor_)
                      * np.where(combo, 1.30, 1.0))
    # Higher noise → wider review spread → more signal for the model
    reviews = np.round(
        reviews_mean * rng.lognormal(0, 0.75, n)
    ).astype(int).clip(0, 80000)

    # --- Sales (caused by all features) ---
    base            = cfg['base_demand']
    avg_price       = cfg['price_mu']

    price_effect    = np.exp(-cfg['price_elasticity'] * (price - avg_price) / avg_price)
    # Discount: wider range 1.0→2.8 (was 1.0→1.9) so Discount_Pct carries real signal
    discount_effect = 1 + 1.80 * (discount / 100) ** 0.45
    # Reviews (social proof): 0.25→3.5 range — low-review products hurt badly
    review_norm     = np.clip(np.log1p(reviews) / np.log1p(review_velocity * 6), 0, 1)
    review_effect   = 0.25 + 3.25 * review_norm

    # Rating: 0.04→1.0 range (25x swing!) — concave so low stars are brutally penalised
    # At 1★: 0.04  |  2★: 0.28  |  3★: 0.53  |  4★: 0.78  |  5★: 1.0
    rating_norm   = (avg_rating - 1) / 4               # 0→1
    rating_effect = 0.04 + 0.96 * (rating_norm ** 0.45)

    # Product age — non-monotonic (Daraz promotes new arrivals & rewards mature listings)
    # New <14d: 1.45 boost ("New Arrival" badge)  |  14-60d: 1.18  |  60-180d: 1.0
    # Established 180-540d: 1.12 (proven sellers) |  Mature 540-1095d: 1.05  |  Old: 0.88
    age_d = product_age
    product_age_effect = np.where(age_d < 14,   1.45,
                         np.where(age_d < 60,   1.18,
                         np.where(age_d < 180,  1.00,
                         np.where(age_d < 540,  1.12,
                         np.where(age_d < 1095, 1.05, 0.88)))))

    # Seller quality: 0.18→1.0 range (5.5x swing)
    seller_effect   = 0.18 + 0.82 * ((seller_rating - 1) / 4) ** 0.75
    season_effect   = np.array([cfg['season_boost'][s] for s in season])
    combo_effect    = np.where(combo, 1.25, 1.0)
    flash_effect    = np.where(flash, rng.uniform(1.8, 3.2, n), 1.0)
    city_effect     = np.array([CITY_DEMAND[c] for c in city])

    demand = (base * price_effect * discount_effect * review_effect
              * rating_effect * product_age_effect * seller_effect
              * season_effect * combo_effect * flash_effect * city_effect)

    # Slightly less noise so real feature signals are cleaner
    noise = rng.lognormal(0, 0.32, n)
    sales = np.round(demand * noise).astype(int).clip(0, 200_000)

    # --- Product names ---
    product_names = [make_name(cat, color[i], material[i], sleeve[i], gender[i], rng)
                     for i in range(n)]

    return pd.DataFrame({
        'Product_Name':     product_names,
        'Category':         cat,
        'Gender':           gender,
        'Color':            color,
        'Sleeve_Type':      sleeve,
        'Material':         material,
        'Combo_Item':       np.where(combo, 'Combo', 'Single'),
        'Is_Flash_Sale':    flash.astype(int),
        'Price':            price,
        'Discount_Pct':     discount,
        'Avg_Rating':       avg_rating,
        'Reviews':          reviews,
        'Product_Age_Days': product_age,
        'Seller_Rating':    seller_rating,
        'Season':           season,
        'City':             city,
        'Sales':            sales,
    })

# ─── RUN ────────────────────────────────────────────────────────────────────
if __name__ == '__main__':
    t0 = time.time()
    print("=" * 70)
    print("  REALISTIC PAKISTANI E-COMMERCE DATASET GENERATOR")
    print(f"  Target: {len(CATS)*ROWS:,} rows | {ROWS:,} per category")
    print("=" * 70)

    frames = [generate_category(cat, ROWS, RNG) for cat in CATS]

    print("\nShuffling...", flush=True)
    df = pd.concat(frames, ignore_index=True).sample(frac=1, random_state=42).reset_index(drop=True)

    print("\n── Dataset Summary ─────────────────────────────────────────────")
    print(f"  Shape     : {df.shape}")
    print(f"  Columns   : {list(df.columns)}\n")
    print(df['Category'].value_counts().to_string())
    print("\n  Sales per category:")
    print(df.groupby('Category')['Sales'].describe()[['mean','std','min','50%','max']].round(0).to_string())
    print("\n  Reviews per category:")
    print(df.groupby('Category')['Reviews'].describe()[['mean','std','min','50%','max']].round(0).to_string())
    print(f"\n  Corr Reviews vs Sales  : {df['Reviews'].corr(df['Sales']):.3f}")
    print(f"  Corr Price vs Sales    : {df['Price'].corr(df['Sales']):.3f}")
    print(f"  Corr Discount vs Sales : {df['Discount_Pct'].corr(df['Sales']):.3f}")
    print(f"  Corr Seller vs Sales   : {df['Seller_Rating'].corr(df['Sales']):.3f}")
    print(f"  Corr Age vs Sales      : {df['Product_Age_Days'].corr(df['Sales']):.3f}")

    out = 'daraz_multicategory_pakistan_500k.csv'
    df.to_csv(out, index=False)
    print(f"\n  Saved -> {out}  ({df.shape[0]:,} rows x {df.shape[1]} cols)")
    print(f"  Time  : {time.time()-t0:.1f}s")
    print("=" * 70)
