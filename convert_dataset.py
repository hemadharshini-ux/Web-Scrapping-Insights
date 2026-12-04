import pandas as pd

df = pd.read_csv("data/books_data.csv")

print("Dataset loaded successfully!")
print("Total Books:", len(df))

print("\nFirst 5 Records:")
print(df.head())

print("\nColumn Names:")
print(df.columns.tolist())