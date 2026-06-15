"""
Flask Application — Sales Dashboard API Server
================================================
Serves the interactive dashboard and REST API endpoints
for filtered, aggregated sales data.
"""

import os
from flask import Flask, render_template, jsonify, request
import pandas as pd

from data_generator import generate_dataset

app = Flask(__name__)

# ---------------------------------------------------------------------------
# Data loading
# ---------------------------------------------------------------------------

DATA_FILE = "sales_data.csv"


def load_data() -> pd.DataFrame:
    """Load or generate the sales dataset."""
    if not os.path.exists(DATA_FILE):
        generate_dataset(output_csv=DATA_FILE)
    df = pd.read_csv(DATA_FILE)
    df["date"] = pd.to_datetime(df["date"])
    return df


DF = load_data()

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def apply_filters(df: pd.DataFrame) -> pd.DataFrame:
    """Apply query-string filters (?year=&region=&category=)."""
    year = request.args.get("year")
    region = request.args.get("region")
    category = request.args.get("category")

    if year and year != "All":
        df = df[df["year"] == int(year)]
    if region and region != "All":
        df = df[df["region"] == region]
    if category and category != "All":
        df = df[df["category"] == category]
    return df


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/filters")
def api_filters():
    """Return available filter options."""
    return jsonify(
        {
            "years": ["All"] + sorted(DF["year"].unique().tolist()),
            "regions": ["All"] + sorted(DF["region"].unique().tolist()),
            "categories": ["All"] + sorted(DF["category"].unique().tolist()),
        }
    )


@app.route("/api/summary")
def api_summary():
    """KPI summary metrics."""
    df = apply_filters(DF.copy())
    total_revenue = df["revenue"].sum()
    total_profit = df["profit"].sum()
    total_orders = len(df)
    avg_order = total_revenue / total_orders if total_orders else 0
    profit_margin = (total_profit / total_revenue * 100) if total_revenue else 0
    total_units = int(df["units_sold"].sum())

    return jsonify(
        {
            "total_revenue": round(total_revenue, 2),
            "total_profit": round(total_profit, 2),
            "total_orders": total_orders,
            "avg_order_value": round(avg_order, 2),
            "profit_margin": round(profit_margin, 1),
            "total_units": total_units,
        }
    )


@app.route("/api/monthly-revenue")
def api_monthly_revenue():
    """Monthly revenue & profit time series."""
    df = apply_filters(DF.copy())
    monthly = (
        df.groupby([df["date"].dt.to_period("M")])
        .agg({"revenue": "sum", "profit": "sum"})
        .reset_index()
    )
    monthly["date"] = monthly["date"].astype(str)
    return jsonify(
        {
            "labels": monthly["date"].tolist(),
            "revenue": monthly["revenue"].round(2).tolist(),
            "profit": monthly["profit"].round(2).tolist(),
        }
    )


@app.route("/api/by-category")
def api_by_category():
    """Revenue breakdown by product category."""
    df = apply_filters(DF.copy())
    cat = df.groupby("category").agg({"revenue": "sum", "profit": "sum"}).reset_index()
    cat = cat.sort_values("revenue", ascending=False)
    return jsonify(
        {
            "labels": cat["category"].tolist(),
            "revenue": cat["revenue"].round(2).tolist(),
            "profit": cat["profit"].round(2).tolist(),
        }
    )


@app.route("/api/by-region")
def api_by_region():
    """Revenue breakdown by region."""
    df = apply_filters(DF.copy())
    reg = df.groupby("region").agg({"revenue": "sum", "profit": "sum"}).reset_index()
    reg = reg.sort_values("revenue", ascending=False)
    return jsonify(
        {
            "labels": reg["region"].tolist(),
            "revenue": reg["revenue"].round(2).tolist(),
            "profit": reg["profit"].round(2).tolist(),
        }
    )


@app.route("/api/top-products")
def api_top_products():
    """Top 10 products by revenue."""
    df = apply_filters(DF.copy())
    prod = (
        df.groupby("product")
        .agg({"revenue": "sum", "units_sold": "sum"})
        .reset_index()
        .sort_values("revenue", ascending=False)
        .head(10)
    )
    return jsonify(
        {
            "labels": prod["product"].tolist(),
            "revenue": prod["revenue"].round(2).tolist(),
            "units": prod["units_sold"].tolist(),
        }
    )


@app.route("/api/salesperson")
def api_salesperson():
    """Performance by salesperson."""
    df = apply_filters(DF.copy())
    sp = (
        df.groupby("salesperson")
        .agg({"revenue": "sum", "profit": "sum", "units_sold": "sum"})
        .reset_index()
        .sort_values("revenue", ascending=False)
    )
    return jsonify(
        {
            "labels": sp["salesperson"].tolist(),
            "revenue": sp["revenue"].round(2).tolist(),
            "profit": sp["profit"].round(2).tolist(),
            "units": sp["units_sold"].tolist(),
        }
    )


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    print("=" * 55)
    print("  Sales Analytics Dashboard")
    print("  Open http://localhost:5000 in your browser")
    print("=" * 55)
    app.run(debug=True, port=5000)
