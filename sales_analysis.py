"""
Monthly Store Sales Analysis
=============================
Generates a mock dataset of monthly store sales, identifies the
top-selling month, and saves a styled bar chart to disk.
"""

import random
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.ticker as ticker


def generate_sales_data(year: int = 2025, seed: int = 42) -> pd.DataFrame:
    """Create a DataFrame of random monthly sales figures for a given year."""
    random.seed(seed)
    months = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ]
    sales = [round(random.uniform(15_000, 120_000), 2) for _ in months]
    return pd.DataFrame({"Month": months, "Sales ($)": sales, "Year": year})


def analyze_top_month(df: pd.DataFrame) -> pd.Series:
    """Return the row corresponding to the highest-selling month."""
    idx = df["Sales ($)"].idxmax()
    return df.loc[idx]


def create_bar_chart(df: pd.DataFrame, output_path: str = "monthly_sales.png") -> str:
    """Render a polished bar chart of monthly sales and save it as a PNG."""
    fig, ax = plt.subplots(figsize=(12, 6))

    # --- colour gradient from teal to coral based on sales rank ---
    normed = (df["Sales ($)"] - df["Sales ($)"].min()) / (
        df["Sales ($)"].max() - df["Sales ($)"].min()
    )
    colours = plt.cm.cool(normed)  # cool colour-map: teal → magenta

    bars = ax.bar(df["Month"], df["Sales ($)"], color=colours, edgecolor="white", linewidth=0.8)

    # Highlight the top-selling month with a distinct colour
    top_idx = df["Sales ($)"].idxmax()
    bars[top_idx].set_color("#FF6B35")
    bars[top_idx].set_edgecolor("#C44D20")
    bars[top_idx].set_linewidth(1.5)

    # --- labels on each bar ---
    for bar in bars:
        height = bar.get_height()
        ax.text(
            bar.get_x() + bar.get_width() / 2,
            height + 1_200,
            f"${height:,.0f}",
            ha="center",
            va="bottom",
            fontsize=8,
            fontweight="bold",
            color="#333333",
        )

    # --- formatting ---
    ax.set_title("Monthly Store Sales — 2025", fontsize=16, fontweight="bold", pad=15)
    ax.set_xlabel("Month", fontsize=12, labelpad=10)
    ax.set_ylabel("Sales (USD)", fontsize=12, labelpad=10)
    ax.yaxis.set_major_formatter(ticker.FuncFormatter(lambda x, _: f"${x:,.0f}"))
    ax.set_ylim(0, df["Sales ($)"].max() * 1.15)
    ax.spines[["top", "right"]].set_visible(False)
    ax.grid(axis="y", linestyle="--", alpha=0.4)

    fig.tight_layout()
    fig.savefig(output_path, dpi=150)
    plt.close(fig)
    return output_path


def main() -> None:
    # 1. Generate data
    df = generate_sales_data()
    print("=" * 50)
    print("  MONTHLY SALES DATA")
    print("=" * 50)
    print(df.to_string(index=False))
    print()

    # 2. Analyse
    top = analyze_top_month(df)
    print(f"[*] Top-selling month: {top['Month']} with ${top['Sales ($)']:,.2f} in sales")
    print()

    # 3. Summary statistics
    print("-" * 50)
    print("  SUMMARY STATISTICS")
    print("-" * 50)
    print(f"  Total annual sales : ${df['Sales ($)'].sum():>12,.2f}")
    print(f"  Average monthly    : ${df['Sales ($)'].mean():>12,.2f}")
    print(f"  Std deviation      : ${df['Sales ($)'].std():>12,.2f}")
    print(f"  Min month sales    : ${df['Sales ($)'].min():>12,.2f}")
    print(f"  Max month sales    : ${df['Sales ($)'].max():>12,.2f}")
    print()

    # 4. Chart
    chart_path = create_bar_chart(df)
    print(f"[+] Bar chart saved to: {chart_path}")


if __name__ == "__main__":
    main()
