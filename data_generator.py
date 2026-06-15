"""
Data Generator — Multi-dimensional Business Sales Dataset
==========================================================
Generates ~2,400 realistic transaction records spanning 2023-2025
with products, regions, categories, salespeople, and financials.
"""

import random
from datetime import date, timedelta

import pandas as pd

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

REGIONS = ["North", "South", "East", "West"]

CATEGORIES = {
    "Electronics": {
        "products": [
            "Wireless Headphones", "Bluetooth Speaker", "Smart Watch",
            "Tablet", "Laptop Stand",
        ],
        "price_range": (29.99, 499.99),
        "cost_pct": (0.55, 0.65),
    },
    "Clothing": {
        "products": [
            "Running Shoes", "Winter Jacket", "Denim Jeans",
            "Polo Shirt",
        ],
        "price_range": (19.99, 149.99),
        "cost_pct": (0.40, 0.55),
    },
    "Home & Garden": {
        "products": [
            "Desk Lamp", "Indoor Plant Pot", "Throw Blanket",
            "Wall Clock",
        ],
        "price_range": (12.99, 89.99),
        "cost_pct": (0.45, 0.60),
    },
    "Sports": {
        "products": [
            "Yoga Mat", "Resistance Bands", "Dumbbell Set",
            "Water Bottle",
        ],
        "price_range": (9.99, 129.99),
        "cost_pct": (0.45, 0.55),
    },
    "Food & Beverage": {
        "products": [
            "Organic Coffee Beans", "Protein Bars (12-pack)",
            "Green Tea Set", "Trail Mix Bag",
        ],
        "price_range": (5.99, 39.99),
        "cost_pct": (0.50, 0.70),
    },
}

SALESPEOPLE = [
    "Alice Johnson", "Bob Martinez", "Carol Chen", "David Kim",
    "Emily Davis", "Frank Wilson", "Grace Lee", "Henry Patel",
]

# ---------------------------------------------------------------------------
# Generator
# ---------------------------------------------------------------------------


def generate_dataset(
    start_year: int = 2023,
    end_year: int = 2025,
    seed: int = 42,
    output_csv: str = "sales_data.csv",
) -> pd.DataFrame:
    """Generate a realistic multi-dimensional sales dataset."""
    random.seed(seed)

    start_date = date(start_year, 1, 1)
    end_date = date(end_year, 12, 31)
    total_days = (end_date - start_date).days + 1

    rows: list[dict] = []

    for day_offset in range(total_days):
        current_date = start_date + timedelta(days=day_offset)

        # 1-4 transactions per day, with slight seasonality
        month = current_date.month
        # More transactions in Nov-Dec (holiday) and Jun-Jul (summer)
        if month in (11, 12):
            tx_count = random.randint(2, 5)
        elif month in (6, 7):
            tx_count = random.randint(2, 4)
        elif month in (1, 2):
            tx_count = random.randint(1, 2)
        else:
            tx_count = random.randint(1, 3)

        for _ in range(tx_count):
            category = random.choice(list(CATEGORIES.keys()))
            cat_cfg = CATEGORIES[category]
            product = random.choice(cat_cfg["products"])
            unit_price = round(
                random.uniform(*cat_cfg["price_range"]), 2
            )
            units_sold = random.randint(1, 40)
            revenue = round(unit_price * units_sold, 2)
            cost_pct = random.uniform(*cat_cfg["cost_pct"])
            cost = round(revenue * cost_pct, 2)
            profit = round(revenue - cost, 2)

            rows.append(
                {
                    "date": current_date.isoformat(),
                    "year": current_date.year,
                    "month": current_date.month,
                    "month_name": current_date.strftime("%b"),
                    "region": random.choice(REGIONS),
                    "category": category,
                    "product": product,
                    "salesperson": random.choice(SALESPEOPLE),
                    "units_sold": units_sold,
                    "unit_price": unit_price,
                    "revenue": revenue,
                    "cost": cost,
                    "profit": profit,
                }
            )

    df = pd.DataFrame(rows)
    df.to_csv(output_csv, index=False)
    print(f"[+] Generated {len(df):,} transactions -> {output_csv}")
    print(f"    Date range : {start_date} to {end_date}")
    print(f"    Regions    : {', '.join(REGIONS)}")
    print(f"    Categories : {', '.join(CATEGORIES.keys())}")
    print(f"    Products   : {sum(len(c['products']) for c in CATEGORIES.values())}")
    print(f"    Salespeople: {len(SALESPEOPLE)}")
    return df


if __name__ == "__main__":
    generate_dataset()
